import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const ROLE_ALIASES = {
  admin: ['admin', 'camp_admin', 'super_admin'],
  receiver: ['receiver', 'patient'],
};

const expandRoles = (roles) => {
  const expanded = new Set();
  roles.forEach((role) => {
    expanded.add(role);
    (ROLE_ALIASES[role] || []).forEach((alias) => expanded.add(alias));
  });
  return expanded;
};

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.userId).select('-password');
    if (!user) return res.status(401).json({ message: 'Invalid token' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  const user = req.user;
  if (!user) return res.status(401).json({ message: 'Authentication required' });

  const allowed = expandRoles(allowedRoles);
  if (!allowed.has(user.role)) {
    return res.status(403).json({ message: 'Forbidden: insufficient privileges' });
  }

  next();
};
