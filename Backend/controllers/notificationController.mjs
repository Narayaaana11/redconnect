import { validationResult } from 'express-validator';
import Notification from '../models/Notification.js';
import { parsePagination } from '../utils/pagination.js';

export const listNotifications = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const unreadOnly = String(req.query.unreadOnly || '').toLowerCase() === 'true';

  const filter = { userId: req.user._id };
  if (unreadOnly) {
    filter.read = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: req.user._id, read: false }),
  ]);

  res.json({
    meta: { total, page, limit, unreadCount },
    notifications,
  });
};

export const markNotificationRead = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { read: true, readAt: new Date() } },
    { new: true },
  );

  if (!notification) {
    return res.status(404).json({ message: 'Notification not found' });
  }

  return res.json({ notification });
};

export const markAllNotificationsRead = async (req, res) => {
  const result = await Notification.updateMany(
    { userId: req.user._id, read: false },
    { $set: { read: true, readAt: new Date() } },
  );

  return res.json({
    message: 'Notifications updated',
    updated: result.modifiedCount,
  });
};
