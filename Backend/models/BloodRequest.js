import mongoose from 'mongoose';

const bloodRequestSchema = new mongoose.Schema(
  {
    patientName: { type: String, required: true },
    bloodGroup: {
      type: String,
      required: true,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    hospital: { type: String, required: true },
    city: { type: String, trim: true },
    hospitalAddress: { type: String, trim: true },
    contactName: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    additionalNotes: { type: String, trim: true },
    patientAge: { type: Number, min: 0, max: 120 },
    patientGender: {
      type: String,
      enum: ['male', 'female', 'other'],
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
    unitsRequired: { type: Number, required: true, min: 1 },
    urgencyLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['pending', 'matching', 'fulfilled', 'cancelled'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

bloodRequestSchema.index({ location: '2dsphere' });

export default mongoose.models.BloodRequest || mongoose.model('BloodRequest', bloodRequestSchema);
