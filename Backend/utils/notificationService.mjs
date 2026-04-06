import { randomUUID } from 'node:crypto';
import Notification from '../models/Notification.js';

const normalizeNotificationInput = (input) => {
  if (!input?.userId || !input?.title || !input?.message) {
    return null;
  }

  return {
    userId: input.userId,
    type: input.type || 'system',
    title: String(input.title),
    message: String(input.message),
    data: input.data || {},
    eventId: String(input.eventId || randomUUID()),
    read: false,
  };
};

export const createNotification = async (input) => {
  const normalized = normalizeNotificationInput(input);
  if (!normalized) {
    return null;
  }

  return Notification.create(normalized);
};

export const createNotifications = async (inputs = []) => {
  const docs = inputs
    .map((input) => normalizeNotificationInput(input))
    .filter(Boolean);

  if (docs.length === 0) {
    return [];
  }

  return Notification.insertMany(docs, { ordered: false });
};

export default {
  createNotification,
  createNotifications,
};
