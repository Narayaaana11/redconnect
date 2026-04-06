import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { logSecurityEvent } from '../utils/securityLogService.mjs';

const createToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const normalizeRole = (inputRole) => {
  const role = String(inputRole || '').trim().toLowerCase();

  if (!role) return 'receiver';
  if (role === 'patient') return 'receiver';
  if (role === 'camp_admin' || role === 'super_admin') return 'admin';
  if (['donor', 'receiver', 'hospital', 'admin'].includes(role)) return role;

  return 'receiver';
};

const sanitizeUser = (user) => {
  const userObject = user.toObject();
  userObject.password = undefined;
  userObject.fullName = userObject.name;
  return userObject;
};

const captureSecurityLog = (payload) => {
  logSecurityEvent(payload).catch((error) => {
    console.error('Failed to persist security log:', error.message);
  });
};

export const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, fullName, email, phone, city, password, bloodGroup, location, role } = req.body;
  const resolvedName = (name || fullName || '').trim();
  const normalizedLocation =
    location && Array.isArray(location.coordinates) && location.coordinates.length === 2
      ? location
      : { type: 'Point', coordinates: [0, 0] };

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    name: resolvedName,
    email: email.toLowerCase().trim(),
    phone,
    city,
    password: hashedPassword,
    bloodGroup,
    location: normalizedLocation,
    role: normalizeRole(role),
  });

  captureSecurityLog({
    type: 'account_registration',
    severity: 'info',
    action: `New ${normalizeRole(role)} account registered`,
    user,
    req,
    metadata: {
      role: normalizeRole(role),
    },
  });

  const token = createToken(user._id);
  res.status(201).json({ user: sanitizeUser(user), token });
};

export const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    captureSecurityLog({
      type: 'failed_login',
      severity: 'warning',
      action: 'Failed login attempt: account not found',
      req,
      metadata: {
        email: email.toLowerCase().trim(),
      },
    });
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    captureSecurityLog({
      type: 'failed_login',
      severity: 'warning',
      action: 'Failed login attempt: invalid password',
      user,
      req,
    });
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const token = createToken(user._id);
  captureSecurityLog({
    type: 'login',
    severity: 'info',
    action: 'Successful login',
    user,
    req,
  });
  res.json({ user: sanitizeUser(user), token });
};

export const getCurrentUser = async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
};

export const updateCurrentUser = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const changedFields = [];

  const allowedFields = {
    name: 'string',
    fullName: 'string',
    phone: 'string',
    city: 'string',
    bloodGroup: 'string',
    gender: 'string',
    availabilityStatus: 'string',
    unavailableReason: 'string',
  };

  Object.entries(allowedFields).forEach(([field, fieldType]) => {
    const rawValue = req.body[field];
    if (typeof rawValue !== fieldType) return;
    if (field === 'fullName') {
      const nextName = rawValue.trim();
      if (nextName !== user.name) {
        user.name = nextName;
        changedFields.push('name');
      }
      return;
    }
    const nextValue = rawValue.trim();
    if (nextValue !== user[field]) {
      user[field] = nextValue;
      changedFields.push(field);
    }
  });

  if (typeof req.body.maxDistanceKm === 'number' && Number.isFinite(req.body.maxDistanceKm)) {
    const nextDistance = Math.max(1, Math.min(500, Math.round(req.body.maxDistanceKm)));
    if (nextDistance !== user.maxDistanceKm) {
      user.maxDistanceKm = nextDistance;
      changedFields.push('maxDistanceKm');
    }
  }

  if (req.body.dateOfBirth) {
    const dateOfBirth = new Date(req.body.dateOfBirth);
    if (!Number.isNaN(dateOfBirth.getTime())) {
      const current = user.dateOfBirth ? user.dateOfBirth.getTime() : null;
      if (current !== dateOfBirth.getTime()) {
        user.dateOfBirth = dateOfBirth;
        changedFields.push('dateOfBirth');
      }
    }
  }

  if (req.body.unavailableUntil) {
    const unavailableUntil = new Date(req.body.unavailableUntil);
    if (!Number.isNaN(unavailableUntil.getTime())) {
      const current = user.unavailableUntil ? user.unavailableUntil.getTime() : null;
      if (current !== unavailableUntil.getTime()) {
        user.unavailableUntil = unavailableUntil;
        changedFields.push('unavailableUntil');
      }
    }
  } else if (req.body.unavailableUntil === null || req.body.unavailableUntil === '') {
    if (user.unavailableUntil) {
      user.unavailableUntil = undefined;
      changedFields.push('unavailableUntil');
    }
  }

  if (req.body.notificationPreferences && typeof req.body.notificationPreferences === 'object') {
    const current = user.notificationPreferences || {};
    const updates = req.body.notificationPreferences;
    const merged = Object.assign(
      {},
      current,
      typeof updates.emailNotifications === 'boolean'
        ? { emailNotifications: updates.emailNotifications }
        : {},
      typeof updates.smsNotifications === 'boolean'
        ? { smsNotifications: updates.smsNotifications }
        : {},
      typeof updates.urgentAlerts === 'boolean'
        ? { urgentAlerts: updates.urgentAlerts }
        : {},
      typeof updates.weeklyDigest === 'boolean'
        ? { weeklyDigest: updates.weeklyDigest }
        : {},
    );

    if (JSON.stringify(merged) !== JSON.stringify(current)) {
      user.notificationPreferences = merged;
      changedFields.push('notificationPreferences');
    }
  }

  if (req.body.location && Array.isArray(req.body.location.coordinates) && req.body.location.coordinates.length === 2) {
    const currentCoordinates = Array.isArray(user.location?.coordinates) ? user.location.coordinates : [];
    const nextCoordinates = req.body.location.coordinates;

    if (
      currentCoordinates[0] !== nextCoordinates[0] ||
      currentCoordinates[1] !== nextCoordinates[1]
    ) {
      user.location = req.body.location;
      changedFields.push('location');
    }
  }

  await user.save();

  if (changedFields.length > 0) {
    captureSecurityLog({
      type: 'profile_update',
      severity: 'info',
      action: 'Profile settings updated',
      user,
      req,
      metadata: {
        changedFields,
      },
    });
  }

  res.json({ user: sanitizeUser(user) });
};

export const changePassword = async (req, res) => {
  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current password and new password are required' });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const matchesCurrent = await bcrypt.compare(currentPassword, user.password);
  if (!matchesCurrent) {
    captureSecurityLog({
      type: 'password_change',
      severity: 'warning',
      action: 'Password change failed: current password mismatch',
      user,
      req,
    });
    return res.status(401).json({ message: 'Current password is incorrect' });
  }

  const matchesExisting = await bcrypt.compare(newPassword, user.password);
  if (matchesExisting) {
    return res.status(400).json({ message: 'New password must be different from current password' });
  }

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  captureSecurityLog({
    type: 'password_change',
    severity: 'warning',
    action: 'Password updated successfully',
    user,
    req,
  });

  return res.json({ message: 'Password updated successfully' });
};
