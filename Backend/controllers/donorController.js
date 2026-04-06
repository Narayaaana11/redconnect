import Donation from '../models/Donation.js';
import User from '../models/User.js';
import BloodRequest from '../models/BloodRequest.js';
import { emitAnalyticsUpdate, emitDonationCreated } from '../socket/notificationSocket.js';
import { getAnalyticsOverview } from '../utils/analyticsService.js';
import { sendMail } from '../utils/mailer.js';
import { parsePagination } from '../utils/pagination.js';
import { createNotifications } from '../utils/notificationService.mjs';
import { logSecurityEvent } from '../utils/securityLogService.mjs';

export const listDonors = async (req, res) => {
  const { bloodGroup, availabilityStatus, city } = req.query;
  const filter = { role: 'donor' };
  if (bloodGroup) filter.bloodGroup = bloodGroup;
  if (availabilityStatus) filter.availabilityStatus = availabilityStatus;
  if (city) filter.city = new RegExp(`^${String(city).trim()}`, 'i');

  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 25, maxLimit: 100 });
  const donors = await User.find(filter)
    .select('-password')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  const total = await User.countDocuments(filter);

  res.json({ meta: { total, page, limit }, donors });
};

export const getDonor = async (req, res) => {
  const donor = await User.findById(req.params.id).select('-password');
  if (!donor) return res.status(404).json({ message: 'Donor not found' });
  const donations = await Donation.find({ donorId: donor._id })
    .populate('requestId', 'patientName bloodGroup hospital city')
    .sort({ donationDate: -1, createdAt: -1 })
    .limit(10);
  res.json(Object.assign({}, donor.toObject(), { donations }));
};

export const createDonation = async (req, res) => {
  const { requestId, donorId, donationDate } = req.body;
  if (!requestId) {
    return res.status(400).json({ message: 'requestId is required' });
  }

  const resolvedDonorId = donorId || req.user?._id;

  const existingDonation = await Donation.findOne({
    donorId: resolvedDonorId,
    requestId,
    status: { $ne: 'cancelled' },
  });

  if (existingDonation) {
    return res.status(409).json({ message: 'Donation already recorded for this request' });
  }

  const donation = await Donation.create({ donorId: resolvedDonorId, requestId, donationDate });

  const request = await BloodRequest.findById(requestId).select('hospital bloodGroup city requestedBy');
  const donor = await User.findById(resolvedDonorId).select('email name');

  if (donor?.email && request) {
    sendMail({
      to: donor.email,
      subject: 'Donation confirmed',
      text: `Thanks ${donor.name}. Your donation for ${request.bloodGroup} at ${request.hospital} has been recorded.`,
    }).catch((error) => {
      console.error('Donation email failed:', error.message);
    });
  }

  emitDonationCreated({
    donationId: donation._id,
    requestId,
    donorId: resolvedDonorId,
    bloodGroup: request?.bloodGroup,
    city: request?.city,
    createdAt: donation.createdAt,
  });

  logSecurityEvent({
    type: 'donation_recorded',
    severity: 'info',
    action: `Donation recorded for ${request?.bloodGroup || 'blood'} at ${request?.hospital || 'partner hospital'}`,
    user: req.user,
    req,
    metadata: {
      donationId: donation._id,
      requestId,
      donorId: resolvedDonorId,
      bloodGroup: request?.bloodGroup,
      hospital: request?.hospital,
      city: request?.city,
    },
  }).catch((error) => {
    console.error('Failed to persist donation security log:', error.message);
  });

  try {
    await createNotifications([
      {
        userId: resolvedDonorId,
        type: 'donation_update',
        title: 'Donation recorded',
        message: `Your donation for ${request?.bloodGroup || 'blood'} at ${request?.hospital || 'the selected hospital'} has been recorded.`,
        data: {
          donationId: donation._id,
          requestId,
          status: donation.status,
          bloodGroup: request?.bloodGroup,
          hospital: request?.hospital,
        },
      },
      ...(request?.requestedBy
        ? [
            {
              userId: request.requestedBy,
              type: 'donation_update',
              title: 'A donor was recorded for your request',
              message: `A donation for ${request?.bloodGroup || 'the requested blood group'} has been recorded at ${request?.hospital || 'the selected hospital'}.`,
              data: {
                donationId: donation._id,
                requestId,
                donorId: resolvedDonorId,
                bloodGroup: request?.bloodGroup,
                hospital: request?.hospital,
              },
            },
          ]
        : []),
    ]);
  } catch (error) {
    console.error('Failed to persist donation notifications:', error.message);
  }

  getAnalyticsOverview({ months: 6 })
    .then((analytics) => {
      emitAnalyticsUpdate(analytics);
    })
    .catch((error) => {
      console.error('Analytics update emit failed:', error.message);
    });

  res.status(201).json(donation);
};

export const listDonations = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 25, maxLimit: 100 });
  const donationFilter = req.user?.role === 'donor' ? { donorId: req.user._id } : {};
  const donations = await Donation.find(donationFilter)
    .populate('donorId', 'name email bloodGroup')
    .populate('requestId', 'patientName bloodGroup hospital')
    .sort({ donationDate: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit);
  const total = await Donation.countDocuments(donationFilter);
  res.json({ meta: { total, page, limit }, donations });
};
