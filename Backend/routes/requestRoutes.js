import express from 'express';
import { body, param } from 'express-validator';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  createRequest,
  listRequests,
  listPublicUrgentRequests,
  getRequest,
  updateRequestStatus,
} from '../controllers/requestController.js';

const router = express.Router();

router.post(
  '/',
  authenticate,
  [
    body('patientName').optional().trim(),
    body('bloodGroup')
      .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
      .withMessage('Valid blood group is required'),
    body('hospital').optional().trim(),
    body('hospitalName').optional().trim(),
    body().custom((value) => {
      const hospital = value?.hospital || value?.hospitalName;
      if (!hospital || !String(hospital).trim()) {
        throw new Error('Hospital is required');
      }
      return true;
    }),
    body('location').optional().custom((value) => {
      if (!value || !Array.isArray(value.coordinates) || value.coordinates.length !== 2) {
        throw new Error('Location must be a GeoJSON Point with coordinates');
      }
      return true;
    }),
    body().custom((value) => {
      const unitsRaw = value?.unitsRequired ?? value?.unitsNeeded;
      if (!Number.isInteger(Number(unitsRaw)) || Number(unitsRaw) < 1) {
        throw new Error('Units required must be a positive number');
      }
      return true;
    }),
    body('urgencyLevel')
      .optional()
      .isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid urgency level'),
    body('urgency')
      .optional()
      .isIn(['normal', 'medium', 'high', 'critical'])
      .withMessage('Invalid urgency level'),
  ],
  asyncHandler(createRequest),
);

router.get('/public/urgent', asyncHandler(listPublicUrgentRequests));
router.get('/', authenticate, asyncHandler(listRequests));
router.get(
  '/:id',
  authenticate,
  [param('id').isMongoId().withMessage('Valid request id required')],
  asyncHandler(getRequest),
);
router.put(
  '/:id/status',
  authenticate,
  authorizeRoles('receiver', 'hospital', 'admin'),
  [param('id').isMongoId().withMessage('Valid request id required')],
  asyncHandler(updateRequestStatus),
);
router.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('receiver', 'hospital', 'admin'),
  [param('id').isMongoId().withMessage('Valid request id required')],
  asyncHandler(updateRequestStatus),
);

export default router;
