import mongoose from 'mongoose';

const { Schema } = mongoose;

const meritLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    user_id: { type: String, required: true, index: true },
    action: { type: String, required: true },
    points: { type: Number, required: true },
    ref_id: { type: String, required: true },
    note: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false }, collection: 'merit_logs' }
);

meritLogSchema.index({ user_id: 1, action: 1, ref_id: 1 }, { unique: true });

export const MeritLog = mongoose.model('MeritLog', meritLogSchema);
