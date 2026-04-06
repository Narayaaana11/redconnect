import User from '../models/User.js';
import Donation from '../models/Donation.js';
import BloodRequest from '../models/BloodRequest.js';

const MONTH_COLORS = {
  'A+': '#ef4444',
  'A-': '#f87171',
  'B+': '#3b82f6',
  'B-': '#60a5fa',
  'AB+': '#a855f7',
  'AB-': '#c084fc',
  'O+': '#22c55e',
  'O-': '#4ade80',
};

const monthLabel = (date) =>
  date.toLocaleString('en-US', {
    month: 'short',
  });

export const getAnalyticsOverview = async ({ months = 6 } = {}) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalDonors,
    donationsThisMonth,
    totalRequests,
    fulfilledRequests,
    donorBloodGroups,
    pendingByBloodGroup,
    usersByCity,
    requestsByCity,
    monthlyDonationsRaw,
    monthlyRequestsRaw,
  ] = await Promise.all([
    User.countDocuments({ role: 'donor' }),
    Donation.countDocuments({ createdAt: { $gte: monthStart } }),
    BloodRequest.countDocuments(),
    BloodRequest.countDocuments({ status: 'fulfilled' }),
    User.aggregate([
      { $match: { role: 'donor', bloodGroup: { $exists: true, $ne: null } } },
      { $group: { _id: '$bloodGroup', value: { $sum: 1 } } },
    ]),
    BloodRequest.aggregate([
      { $match: { status: 'pending' } },
      { $group: { _id: '$bloodGroup', needed: { $sum: '$unitsRequired' } } },
    ]),
    User.aggregate([
      { $match: { role: 'donor', city: { $exists: true, $ne: '' } } },
      { $group: { _id: '$city', donors: { $sum: 1 } } },
    ]),
    BloodRequest.aggregate([
      {
        $group: {
          _id: { $ifNull: ['$city', 'Unknown'] },
          requests: { $sum: 1 },
          fulfilled: {
            $sum: {
              $cond: [{ $eq: ['$status', 'fulfilled'] }, 1, 0],
            },
          },
        },
      },
    ]),
    Donation.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(now.getFullYear(), now.getMonth() - (months - 1), 1),
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          donations: { $sum: 1 },
        },
      },
    ]),
    BloodRequest.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(now.getFullYear(), now.getMonth() - (months - 1), 1),
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          requests: { $sum: 1 },
          fulfilled: {
            $sum: {
              $cond: [{ $eq: ['$status', 'fulfilled'] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const fulfillmentRate = totalRequests > 0 ? Math.round((fulfilledRequests / totalRequests) * 100) : 0;
  const avgResponseTime = totalRequests > 0 ? Number((24 / Math.max(fulfillmentRate, 1)).toFixed(1)) : 0;

  const bloodGroupData = donorBloodGroups
    .map((entry) => ({
      name: entry._id,
      value: entry.value,
      color: MONTH_COLORS[entry._id] || '#94a3b8',
    }))
    .sort((a, b) => b.value - a.value);

  const monthBuckets = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthBuckets.push({ year: d.getFullYear(), month: d.getMonth() + 1, label: monthLabel(d) });
  }

  const donationMap = new Map(monthlyDonationsRaw.map((x) => [`${x._id.year}-${x._id.month}`, x.donations]));
  const requestMap = new Map(monthlyRequestsRaw.map((x) => [`${x._id.year}-${x._id.month}`, x.requests]));
  const fulfilledMap = new Map(monthlyRequestsRaw.map((x) => [`${x._id.year}-${x._id.month}`, x.fulfilled]));

  const monthlyDonations = monthBuckets.map((bucket) => {
    const key = `${bucket.year}-${bucket.month}`;
    return {
      month: bucket.label,
      donations: donationMap.get(key) || 0,
      requests: requestMap.get(key) || 0,
    };
  });

  const responseRates = monthBuckets.map((bucket) => {
    const key = `${bucket.year}-${bucket.month}`;
    const requests = requestMap.get(key) || 0;
    const fulfilled = fulfilledMap.get(key) || 0;
    return {
      month: bucket.label,
      rate: requests > 0 ? Math.round((fulfilled / requests) * 100) : 0,
    };
  });

  const donorByCityMap = new Map(usersByCity.map((x) => [x._id, x.donors]));
  const cityStats = requestsByCity
    .map((city) => ({
      city: city._id,
      donors: donorByCityMap.get(city._id) || 0,
      requests: city.requests,
      fulfillment: city.requests > 0 ? Math.round((city.fulfilled / city.requests) * 100) : 0,
    }))
    .sort((a, b) => b.requests - a.requests)
    .slice(0, 8);

  const donorsPerBloodGroup = new Map(bloodGroupData.map((x) => [x.name, x.value]));
  const shortageAlerts = pendingByBloodGroup
    .map((entry) => {
      const current = donorsPerBloodGroup.get(entry._id) || 0;
      const needed = entry.needed;
      const ratio = needed > 0 ? current / needed : 1;
      const severity = ratio < 0.5 ? 'critical' : ratio < 0.8 ? 'high' : 'medium';
      return {
        bloodGroup: entry._id,
        current,
        needed,
        severity,
      };
    })
    .sort((a, b) => b.needed - a.needed)
    .slice(0, 4);

  return {
    metrics: {
      totalDonors,
      donationsThisMonth,
      fulfillmentRate,
      avgResponseTime,
    },
    bloodGroupData,
    monthlyDonations,
    responseRates,
    cityStats,
    shortageAlerts,
    generatedAt: new Date().toISOString(),
  };
};
