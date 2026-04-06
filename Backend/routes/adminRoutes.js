import express from 'express';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  listUsers,
  deactivateUser,
  listAllRequests,
  listAllDonations,
  getAnalytics,
  listSecurityLogs,
  sendDonorReminders,
} from '../controllers/adminController.js';

const router = express.Router();

// Admin-only endpoints
router.use(authenticate, authorizeRoles('admin'));

router.get('/users', asyncHandler(listUsers));
router.patch('/users/:id/deactivate', asyncHandler(deactivateUser));
router.get('/requests', asyncHandler(listAllRequests));
router.get('/donations', asyncHandler(listAllDonations));
router.get('/analytics/overview', asyncHandler(getAnalytics));
router.get('/security/logs', asyncHandler(listSecurityLogs));
router.post('/donors/reminders', asyncHandler(sendDonorReminders));

export default router;
