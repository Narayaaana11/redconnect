import User from '../models/User.js';

const toRadians = (deg) => (deg * Math.PI) / 180;

const haversineDistance = (coords1, coords2) => {
  const [lng1, lat1] = coords1;
  const [lng2, lat2] = coords2;
  const R = 6371; // km
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Find matching donors based on bloodGroup, availability, and location radius.
 *
 * @param {Object} options
 * @param {string} options.bloodGroup
 * @param {[number, number]} options.location [lng, lat]
 * @param {number} options.radiusKm
 * @param {number} options.limit
 * @returns {Promise<Array>}
 */
export const findMatchingDonors = async ({ bloodGroup, location, radiusKm = 50, limit = 50 }) => {
  if (!bloodGroup || !location) return [];

  const center = { type: 'Point', coordinates: location };

  try {
    // First, do a geospatial query to get donors within radius.
    const donors = await User.find({
      role: 'donor',
      bloodGroup,
      availabilityStatus: 'available',
      location: {
        $near: {
          $geometry: center,
          $maxDistance: radiusKm * 1000,
        },
      },
    })
      .limit(limit)
      .select('-password');

    if (donors && donors.length > 0) {
      return donors;
    }
  } catch (error) {
    console.error('Geospatial donor lookup failed, falling back to manual distance matching:', error.message);
  }

  // In case the geospatial query could not be used, fallback to manual filtering.
  try {
    const allDonors = await User.find({ role: 'donor', bloodGroup, availabilityStatus: 'available' }).select('-password');
    return allDonors
      .map((donor) => ({
        donor,
        distanceKm: haversineDistance(location, donor.location.coordinates || [0, 0]),
      }))
      .filter((entry) => entry.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit)
      .map((entry) => entry.donor);
  } catch (error) {
    console.error('Manual donor distance matching failed:', error.message);
    return [];
  }
};
