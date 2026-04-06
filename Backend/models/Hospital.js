import mongoose from 'mongoose';

const hospitalSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

hospitalSchema.index({ location: '2dsphere' });

export default mongoose.models.Hospital || mongoose.model('Hospital', hospitalSchema);
