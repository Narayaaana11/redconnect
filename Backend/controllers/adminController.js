import mongoose from 'mongoose';
import User from '../models/User.js';
import BloodRequest from '../models/BloodRequest.js';
import Donation from '../models/Donation.js';
import SecurityLog from '../models/SecurityLog.mjs';
import { getAnalyticsOverview } from '../utils/analyticsService.js';
import { sendMail } from '../utils/mailer.js';
import { createNotifications } from '../utils/notificationService.mjs';
import { parsePagination } from '../utils/pagination.js';
import { logSecurityEvent } from '../utils/securityLogService.mjs';

const DONATION_GAP_DAYS = 90;
const DAY_IN_MS = 1000 * 60 * 60 * 24;

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listUsers = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 50, maxLimit: 100 });
  const users = await User.find().select('-password').skip(skip).limit(limit);
  const total = await User.countDocuments();
  res.json({ meta: { total, page, limit }, users });
};

export const deactivateUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });

  user.availabilityStatus = 'unavailable';
  await user.save();

  res.json({ message: 'User deactivated' });
};

export const listAllRequests = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 50, maxLimit: 100 });
  const requests = await BloodRequest.find().populate('requestedBy', 'name email role').skip(skip).limit(limit);
  const total = await BloodRequest.countDocuments();
  res.json({ meta: { total, page, limit }, requests });
};

export const listAllDonations = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 50, maxLimit: 100 });
  const donations = await Donation.find()
    .populate('donorId', 'name email bloodGroup')
    .populate('requestId', 'patientName bloodGroup hospital')
    .skip(skip)
    .limit(limit);
  const total = await Donation.countDocuments();
  res.json({ meta: { total, page, limit }, donations });
};

export const getAnalytics = async (req, res) => {
  const parsedMonths = Math.trunc(Number(req.query.months) || 6);
  const months = Math.min(Math.max(parsedMonths, 1), 24);
  const analytics = await getAnalyticsOverview({ months });
  res.json(analytics);
};

export const listSecurityLogs = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const severity = typeof req.query.severity === 'string' ? req.query.severity.trim().toLowerCase() : '';
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';

  const filter = {};

  if (severity && ['info', 'warning', 'critical'].includes(severity)) {
    filter.severity = severity;
  }

  if (type && type !== 'all') {
    filter.type = type;
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { action: pattern },
      { userName: pattern },
      { email: pattern },
      { ip: pattern },
      { location: pattern },
    ];
  }

  const [logs, total] = await Promise.all([
    SecurityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    SecurityLog.countDocuments(filter),
  ]);

  res.json({
    meta: { total, page, limit },
    logs,
  });
};

export const sendDonorReminders = async (req, res) => {
  const donorIds = Array.isArray(req.body?.donorIds)
    ? req.body.donorIds
      .filter((id) => typeof id === 'string' && mongoose.isValidObjectId(id.trim()))
      .map((id) => id.trim())
    : [];
  const bloodGroup = typeof req.body?.bloodGroup === 'string' ? req.body.bloodGroup.trim() : '';
  const availabilityStatus =
    typeof req.body?.availabilityStatus === 'string' ? req.body.availabilityStatus.trim() : '';
  const search = typeof req.body?.search === 'string' ? req.body.search.trim() : '';
  const onlyEligible = req.body?.onlyEligible !== false;
  const customSubject =
    typeof req.body?.subject === 'string' && req.body.subject.trim()
      ? req.body.subject.trim()
      : 'RedConnect donor reminder';
  const customMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  const filter = { role: 'donor' };

  if (donorIds.length > 0) {
    filter._id = { $in: donorIds };
  }

  if (bloodGroup) {
    filter.bloodGroup = bloodGroup;
  }

  if (availabilityStatus && availabilityStatus !== 'all') {
    filter.availabilityStatus = availabilityStatus;
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { name: pattern },
      { email: pattern },
      { city: pattern },
      { bloodGroup: pattern },
    ];
  }

  const donors = await User.find(filter).select('name email bloodGroup city availabilityStatus');

  if (donors.length === 0) {
    return res.json({
      message: 'No donors matched the selected filters.',
      matchedDonors: 0,
      processedDonors: 0,
      skippedCooldown: 0,
      skippedNoEmail: 0,
      emailSent: 0,
      emailFailed: 0,
      emailSkipped: 0,
      notificationsCreated: 0,
    });
  }

  const donorObjectIds = donors.map((donor) => donor._id);
  const donationStats = await Donation.aggregate([
    {
      $match: {
        donorId: { $in: donorObjectIds },
        status: { $ne: 'cancelled' },
      },
    },
    {
      $group: {
        _id: '$donorId',
        totalDonations: { $sum: 1 },
        latestDonationDate: { $max: { $ifNull: ['$donationDate', '$createdAt'] } },
      },
    },
  ]);

  const statsByDonor = new Map(
    donationStats.map((item) => [
      String(item._id),
      {
        totalDonations: Number(item.totalDonations || 0),
        latestDonationDate: item.latestDonationDate,
      },
    ]),
  );

  const now = Date.now();
  let skippedCooldown = 0;
  let skippedNoEmail = 0;
  const reminderTargets = [];
  const notifications = [];

  for (const donor of donors) {
    const stats = statsByDonor.get(String(donor._id));
    const latestDonationMs = stats?.latestDonationDate
      ? new Date(stats.latestDonationDate).getTime()
      : null;
    const daysSinceLastDonation =
      latestDonationMs && Number.isFinite(latestDonationMs)
        ? Math.max(0, Math.floor((now - latestDonationMs) / DAY_IN_MS))
        : DONATION_GAP_DAYS;
    const eligible = daysSinceLastDonation >= DONATION_GAP_DAYS;

    if (onlyEligible && !eligible) {
      skippedCooldown += 1;
      continue;
    }

    const reminderText =
      customMessage ||
      `Hi ${donor.name || 'donor'}, you are currently eligible to donate ${donor.bloodGroup || ''} blood. Please update your availability in RedConnect.`.trim();

    notifications.push({
      userId: donor._id,
      type: 'system',
      title: 'Donation reminder',
      message: reminderText,
      data: {
        source: 'admin_donor_reminder',
        bloodGroup: donor.bloodGroup,
        daysSinceLastDonation,
        totalDonations: stats?.totalDonations || 0,
      },
    });

    if (!donor.email) {
      skippedNoEmail += 1;
      continue;
    }

    reminderTargets.push({
      donor,
      reminderText,
      daysSinceLastDonation,
      totalDonations: stats?.totalDonations || 0,
    });
  }

  let notificationsCreated = 0;
  if (notifications.length > 0) {
    try {
      const created = await createNotifications(notifications);
      notificationsCreated = created.length;
    } catch (error) {
      console.error('Failed to persist reminder notifications:', error.message);
    }
  }

  let emailSent = 0;
  let emailSkipped = 0;
  let emailFailed = 0;

  await Promise.all(
    reminderTargets.map(async (target) => {
      const { donor, reminderText, daysSinceLastDonation, totalDonations } = target;

      try {
        const emailResult = await sendMail({
          to: donor.email,
          subject: customSubject,
          text: reminderText,
          html: `<p>${reminderText}</p><p><strong>Days since last donation:</strong> ${daysSinceLastDonation}</p><p><strong>Total donations recorded:</strong> ${totalDonations}</p>`,
        });

        if (emailResult?.sent) {
          emailSent += 1;
        } else {
          emailSkipped += 1;
        }
      } catch (error) {
        emailFailed += 1;
        console.error(`Reminder email failed for donor ${donor._id}:`, error.message);
      }
    }),
  );

  const processedDonors = reminderTargets.length + skippedNoEmail;
  const message =
    emailSent > 0
      ? 'Reminder dispatch completed.'
      : notificationsCreated > 0
        ? 'In-app reminders created. Email delivery is unavailable.'
        : 'No reminders were dispatched.';

  logSecurityEvent({
    type: 'admin_action',
    severity: emailFailed > 0 ? 'warning' : 'info',
    action: 'Donor reminders dispatched from admin dashboard',
    user: req.user,
    req,
    metadata: {
      matchedDonors: donors.length,
      processedDonors,
      skippedCooldown,
      skippedNoEmail,
      emailSent,
      emailFailed,
      emailSkipped,
      notificationsCreated,
      bloodGroup,
      availabilityStatus,
      search,
      onlyEligible,
    },
  }).catch((error) => {
    console.error('Failed to persist admin reminder security log:', error.message);
  });

  return res.json({
    message,
    matchedDonors: donors.length,
    processedDonors,
    skippedCooldown,
    skippedNoEmail,
    emailSent,
    emailFailed,
    emailSkipped,
    notificationsCreated,
  });
};
