import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import User from '../models/User.js';

let io;

const ADMIN_ROLES = ['admin', 'camp_admin', 'super_admin'];

const emitToRoleRooms = (roles, event, payload) => {
  if (!io) return;
  roles.forEach((role) => {
    io.to(`role:${role}`).emit(event, payload);
  });
};

const emitToAdminRooms = (event, payload) => {
  emitToRoleRooms(ADMIN_ROLES, event, payload);
};

export const initSocket = (server) => {
  io = server;
  io.on('connection', async (socket) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return socket.disconnect(true);
    }

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.userId).select('_id role');
      if (!user) return socket.disconnect(true);

      const room = user._id.toString();
      socket.join(room);
      socket.join(`role:${user.role}`);
      socket.on('join', (r) => {
        if (r) socket.join(r);
      });

      socket.on('leave', (r) => {
        if (r) socket.leave(r);
      });
    } catch (error) {
      socket.disconnect(true);
    }
  });
};

export const notifyDonorsForRequest = (donors, request, notificationByUserId = new Map()) => {
  if (!io) return;

  donors.forEach((donor) => {
    const donorId = donor._id.toString();
    const notification = notificationByUserId.get(donorId);

    // Each donor joins a room with their user id when connected.
    io.to(donorId).emit('newRequest', {
      eventId: notification?.eventId || randomUUID(),
      notificationId: notification?._id?.toString(),
      timestamp: notification?.createdAt
        ? new Date(notification.createdAt).toISOString()
        : new Date().toISOString(),
      type: 'new_request',
      requestId: request._id,
      patientName: request.patientName,
      bloodGroup: request.bloodGroup,
      hospital: request.hospital,
      location: request.location,
      unitsRequired: request.unitsRequired,
      urgencyLevel: request.urgencyLevel,
    });
  });
};

export const emitAnalyticsUpdate = (payload) => {
  if (!io) return;
  const analyticsPayload = Object.assign(
    {
      eventId: randomUUID(),
      timestamp: new Date().toISOString(),
      type: 'analytics_update',
    },
    payload || {},
  );

  emitToAdminRooms('analyticsUpdated', analyticsPayload);
};

export const emitDonationCreated = (payload) => {
  if (!io) return;
  const donationPayload = Object.assign(
    {
      eventId: randomUUID(),
      timestamp: new Date().toISOString(),
      type: 'donation_created',
    },
    payload || {},
  );

  emitToAdminRooms('donationCreated', donationPayload);
};

export const emitRequestCreated = (payload) => {
  if (!io) return;
  const requestPayload = Object.assign(
    {
      eventId: randomUUID(),
      timestamp: new Date().toISOString(),
      type: 'request_created',
    },
    payload || {},
  );

  emitToRoleRooms(
    ['admin', 'camp_admin', 'super_admin', 'receiver', 'patient', 'hospital'],
    'requestCreated',
    requestPayload,
  );
};

export const emitSecurityLogCreated = (payload) => {
  if (!io) return;
  const securityPayload = Object.assign(
    {
      eventId: randomUUID(),
      timestamp: new Date().toISOString(),
      type: 'security_log_created',
    },
    payload || {},
  );

  emitToAdminRooms('securityLogCreated', securityPayload);
};
