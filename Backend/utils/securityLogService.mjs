import SecurityLog from '../models/SecurityLog.mjs';
import { emitSecurityLogCreated } from '../socket/notificationSocket.js';

const VALID_SEVERITIES = new Set(['info', 'warning', 'critical']);

const sanitizeString = (value) => {
  if (typeof value !== 'string') return '';
  return value.trim();
};

const normalizeSeverity = (value) => {
  const normalized = sanitizeString(value).toLowerCase();
  return VALID_SEVERITIES.has(normalized) ? normalized : 'info';
};

const resolveIp = (req) => {
  const forwarded = req?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }

  const realIp = req?.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }

  const socketIp = req?.socket?.remoteAddress;
  if (typeof socketIp === 'string' && socketIp.trim()) {
    return socketIp.trim();
  }

  return sanitizeString(req?.ip) || 'unknown';
};

const toPayload = (log) => {
  const logObject = typeof log?.toObject === 'function' ? log.toObject() : log;

  return {
    _id: logObject?._id,
    type: logObject?.type,
    severity: logObject?.severity,
    action: logObject?.action,
    userId: logObject?.userId,
    userName: logObject?.userName,
    email: logObject?.email,
    ip: logObject?.ip,
    location: logObject?.location,
    metadata: logObject?.metadata,
    createdAt: logObject?.createdAt,
    updatedAt: logObject?.updatedAt,
  };
};

export const logSecurityEvent = async ({
  type,
  severity = 'info',
  action,
  user,
  req,
  metadata = {},
}) => {
  const normalizedType = sanitizeString(type) || 'system';
  const normalizedAction = sanitizeString(action);

  if (!normalizedAction) {
    return null;
  }

  const userId = user?._id || user?.id;
  const userName = sanitizeString(user?.name || user?.fullName) || undefined;
  const email = sanitizeString(user?.email).toLowerCase() || undefined;

  const log = await SecurityLog.create({
    type: normalizedType,
    severity: normalizeSeverity(severity),
    action: normalizedAction,
    userId,
    userName,
    email,
    ip: resolveIp(req),
    location:
      sanitizeString(req?.headers?.['x-client-location']) ||
      sanitizeString(metadata?.location) ||
      'Unknown',
    metadata,
  });

  emitSecurityLogCreated(toPayload(log));

  return log;
};

export default {
  logSecurityEvent,
};
