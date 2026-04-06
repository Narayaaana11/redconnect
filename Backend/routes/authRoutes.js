import express from 'express';
import { body } from 'express-validator';
import {
  changePassword,
  getCurrentUser,
  login,
  register,
  updateCurrentUser,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import asyncHandler from '../middleware/asyncHandler.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('name').optional().trim(),
    body('fullName').optional().trim(),
    body().custom((value) => {
      const hasName = Boolean(value?.name && value.name.trim());
      const hasFullName = Boolean(value?.fullName && value.fullName.trim());
      if (!hasName && !hasFullName) {
        throw new Error('Name is required');
      }
      return true;
    }),
    body('email').isEmail().withMessage('Valid email is required'),
    body('city').optional().trim(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('bloodGroup')
      .optional()
      .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
      .withMessage('Invalid blood group'),
    body('location').optional().custom((value) => {
      if (!value || !Array.isArray(value.coordinates) || value.coordinates.length !== 2) {
        throw new Error('Location must be a GeoJSON Point');
      }
      return true;
    }),
  ],
  asyncHandler(register),
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  asyncHandler(login),
);

router.get('/me', authenticate, asyncHandler(getCurrentUser));
router.patch('/me', authenticate, asyncHandler(updateCurrentUser));
router.patch(
  '/password',
  authenticate,
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
    body('newPassword').isString().isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  asyncHandler(changePassword),
);

export default router;
