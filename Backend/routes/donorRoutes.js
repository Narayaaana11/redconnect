import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import { listDonors, getDonor, createDonation, listDonations } from '../controllers/donorController.js';
import asyncHandler from '../middleware/asyncHandler.js';

const router = express.Router();

router.get('/', authenticate, asyncHandler(listDonors));
router.post('/donations', authenticate, asyncHandler(createDonation));
router.get('/donations', authenticate, asyncHandler(listDonations));
router.get('/:id', authenticate, asyncHandler(getDonor));

export default router;
