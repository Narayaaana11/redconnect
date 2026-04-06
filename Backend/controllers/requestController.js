import { validationResult } from 'express-validator';
import BloodRequest from '../models/BloodRequest.js';
import { findMatchingDonors } from '../utils/donorMatcher.js';
import {
  notifyDonorsForRequest,
  emitAnalyticsUpdate,
  emitRequestCreated,
} from '../socket/notificationSocket.js';
import { getAnalyticsOverview } from '../utils/analyticsService.js';
import { sendMail } from '../utils/mailer.js';
import { parsePagination } from '../utils/pagination.js';
import { createNotifications } from '../utils/notificationService.mjs';
import { logSecurityEvent } from '../utils/securityLogService.mjs';

const VALID_STATUS_TRANSITIONS = {
  pending: new Set(['matching', 'fulfilled', 'cancelled']),
  matching: new Set(['fulfilled', 'cancelled']),
  fulfilled: new Set(),
  cancelled: new Set(),
};

export const createRequest = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    patientName,
    bloodGroup,
    hospital,
    hospitalName,
    city,
    location,
    unitsRequired,
    unitsNeeded,
    urgencyLevel,
    urgency,
    patientAge,
    patientGender,
    hospitalAddress,
    contactName,
    contactPhone,
    additionalNotes,
  } = req.body;

  const normalizedHospital = hospital || hospitalName;
  const normalizedUnits = Number(unitsRequired ?? unitsNeeded);
  const normalizedUrgency = urgencyLevel || (urgency === 'normal' ? 'medium' : urgency) || 'medium';
  const hasValidLocation =
    Boolean(location) && Array.isArray(location.coordinates) && location.coordinates.length === 2;
  const normalizedLocation = hasValidLocation
    ? location
    : { type: 'Point', coordinates: [0, 0] };

  const request = await BloodRequest.create({
    patientName: patientName || 'Unknown',
    bloodGroup,
    hospital: normalizedHospital,
    city,
    location: normalizedLocation,
    unitsRequired: normalizedUnits,
    urgencyLevel: normalizedUrgency,
    patientAge,
    patientGender,
    hospitalAddress,
    contactName,
    contactPhone,
    additionalNotes,
    requestedBy: req.user._id,
  });

  logSecurityEvent({
    type: 'request_created',
    severity: normalizedUrgency === 'critical' ? 'critical' : normalizedUrgency === 'high' ? 'warning' : 'info',
    action: `Blood request created for ${bloodGroup} at ${normalizedHospital}`,
    user: req.user,
    req,
    metadata: {
      requestId: request._id,
      bloodGroup,
      hospital: normalizedHospital,
      city,
      unitsRequired: normalizedUnits,
      urgencyLevel: normalizedUrgency,
    },
  }).catch((error) => {
    console.error('Failed to persist request security log:', error.message);
  });

  emitRequestCreated({
    requestId: request._id,
    bloodGroup,
    hospital: normalizedHospital,
    city,
    unitsRequired: normalizedUnits,
    urgencyLevel: normalizedUrgency,
    status: request.status,
    requestedBy: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
    createdAt: request.createdAt,
  });

  // find eligible donors and notify
  const donors = hasValidLocation
    ? await findMatchingDonors({
        bloodGroup,
        location: location.coordinates,
        radiusKm: 50,
        limit: 50,
      })
    : [];

  const notificationByUserId = new Map();
  if (donors.length > 0) {
    try {
      const notifications = await createNotifications(
        donors.map((donor) => ({
          userId: donor._id,
          type: 'new_request',
          title: 'New blood request nearby',
          message: `${normalizedUnits} units of ${bloodGroup} needed at ${normalizedHospital}.`,
          data: {
            requestId: request._id,
            bloodGroup,
            hospital: normalizedHospital,
            city,
            unitsRequired: normalizedUnits,
            urgencyLevel: normalizedUrgency,
            location: normalizedLocation,
          },
        })),
      );

      notifications.forEach((notification) => {
        notificationByUserId.set(String(notification.userId), notification);
      });
    } catch (error) {
      console.error('Failed to persist donor notifications:', error.message);
    }
  }

  notifyDonorsForRequest(donors, request, notificationByUserId);

  if (contactPhone || req.user?.email) {
    sendMail({
      to: req.user?.email,
      subject: 'RedConnect request created',
      text: `Your request for ${normalizedUnits} units of ${bloodGroup} at ${normalizedHospital} was created.`,
    }).catch((error) => {
      console.error('Request confirmation email failed:', error.message);
    });
  }

  getAnalyticsOverview({ months: 6 })
    .then((analytics) => {
      emitAnalyticsUpdate(analytics);
    })
    .catch((error) => {
      console.error('Analytics update emit failed:', error.message);
    });

  res.status(201).json(request);
};

export const listRequests = async (req, res) => {
  const { status, urgencyLevel } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (urgencyLevel) filter.urgencyLevel = urgencyLevel;

  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 25, maxLimit: 100 });

  const requests = await BloodRequest.find(filter)
    .populate('requestedBy', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await BloodRequest.countDocuments(filter);

  res.json({ meta: { total, page, limit }, requests });
};

export const listPublicUrgentRequests = async (req, res) => {
  const parsedLimit = Number(req.query.limit) || 3;
  const limit = Math.min(Math.max(parsedLimit, 1), 12);

  const activeFilter = { status: { $in: ['pending', 'matching'] } };

  const [requests, totalActive] = await Promise.all([
    BloodRequest.find(activeFilter)
      .select('bloodGroup hospital city unitsRequired urgencyLevel status createdAt')
      .sort({
        urgencyLevel: -1,
        createdAt: -1,
      })
      .limit(limit),
    BloodRequest.countDocuments(activeFilter),
  ]);

  res.json({
    meta: {
      totalActive,
      limit,
    },
    requests,
  });
};

export const getRequest = async (req, res) => {
  const request = await BloodRequest.findById(req.params.id).populate('requestedBy', 'name email role');
  if (!request) return res.status(404).json({ message: 'Request not found' });
  res.json(request);
};

export const updateRequestStatus = async (req, res) => {
  const status = String(req.body.status || '').trim().toLowerCase();
  if (!['pending', 'matching', 'fulfilled', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  const request = await BloodRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });

  if (request.status === status) {
    return res.json(request);
  }

  const nextStatuses = VALID_STATUS_TRANSITIONS[request.status] || new Set();
  if (!nextStatuses.has(status)) {
    return res.status(409).json({
      message: `Invalid status transition from ${request.status} to ${status}`,
    });
  }

  const previousStatus = request.status;
  request.status = status;
  await request.save();

  logSecurityEvent({
    type: 'request_status_change',
    severity: status === 'cancelled' ? 'warning' : 'info',
    action: `Request status changed from ${previousStatus} to ${status}`,
    user: req.user,
    req,
    metadata: {
      requestId: request._id,
      fromStatus: previousStatus,
      toStatus: status,
      bloodGroup: request.bloodGroup,
      hospital: request.hospital,
    },
  }).catch((error) => {
    console.error('Failed to persist request status security log:', error.message);
  });

  getAnalyticsOverview({ months: 6 })
    .then((analytics) => {
      emitAnalyticsUpdate(analytics);
    })
    .catch((error) => {
      console.error('Analytics update emit failed:', error.message);
    });

  res.json(request);
};
