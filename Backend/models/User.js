import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    city: { type: String, trim: true },
    password: { type: String, required: true },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },
    role: {
      type: String,
      // Keep legacy values temporarily for data compatibility during migration.
      enum: ['donor', 'receiver', 'hospital', 'admin', 'patient', 'camp_admin', 'super_admin'],
      default: 'receiver',
    },
    availabilityStatus: {
      type: String,
      enum: ['available', 'temporarily_unavailable', 'emergency_only', 'unavailable'],
      default: 'available',
    },
    unavailableUntil: { type: Date },
    unavailableReason: { type: String, trim: true },
    notificationPreferences: {
      emailNotifications: { type: Boolean, default: true },
      smsNotifications: { type: Boolean, default: false },
      urgentAlerts: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: true },
    },
    maxDistanceKm: { type: Number, default: 25, min: 1, max: 500 },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
    },
    dateOfBirth: { type: Date },
  },
  { timestamps: true }
);

userSchema.index({ location: '2dsphere' });

export default mongoose.models.User || mongoose.model('User', userSchema);
