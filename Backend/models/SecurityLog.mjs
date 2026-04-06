import mongoose from 'mongoose';

const securityLogSchema = new mongoose.Schema(
  {
    type: { type: String, required: true, trim: true, index: true },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info',
      index: true,
    },
    action: { type: String, required: true, trim: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    userName: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    ip: { type: String, trim: true },
    location: { type: String, trim: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

securityLogSchema.index({ createdAt: -1 });

export default mongoose.models.SecurityLog || mongoose.model('SecurityLog', securityLogSchema);
