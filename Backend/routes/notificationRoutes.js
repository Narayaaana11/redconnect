import express from 'express';
import { param } from 'express-validator';
import { authenticate } from '../middleware/authMiddleware.js';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../controllers/notificationController.mjs';

const router = express.Router();

router.use(authenticate);

router.get('/', asyncHandler(listNotifications));
router.patch('/read-all', asyncHandler(markAllNotificationsRead));
router.patch(
  '/:id/read',
  [param('id').isMongoId().withMessage('Valid notification id required')],
  asyncHandler(markNotificationRead),
);

export default router;
