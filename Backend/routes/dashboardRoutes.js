import express from 'express';
import User from '../models/User.js';
import BloodRequest from '../models/BloodRequest.js';
import { authenticate } from '../middleware/authMiddleware.js';
import asyncHandler from '../middleware/asyncHandler.js';

const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const [totalDonors, totalRequests, activeRequests, fulfilledRequests, bloodGroupAggregation] =
    await Promise.all([
      User.countDocuments({ role: 'donor' }),
      BloodRequest.countDocuments(),
      BloodRequest.countDocuments({ status: { $in: ['pending', 'matching'] } }),
      BloodRequest.countDocuments({ status: 'fulfilled' }),
      User.aggregate([
        { $match: { role: 'donor', bloodGroup: { $exists: true, $ne: null } } },
        { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
      ]),
    ]);

  const bloodGroupData = bloodGroupAggregation.map((row) => ({
    name: row._id,
    value: row.count,
  }));

  res.json({
    stats: {
      totalDonors,
      totalRequests,
      activeRequests,
      fulfilledRequests,
    },
    bloodGroupData,
  });
}));

export default router;