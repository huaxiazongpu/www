import mongoose from 'mongoose';

const { Schema } = mongoose;

const followSchema = new Schema(
  {
    follower_id: { type: String, required: true, index: true },
    followee_id: { type: String, required: true, index: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false }, collection: 'follows' }
);

followSchema.index({ follower_id: 1, followee_id: 1 }, { unique: true });

export const Follow = mongoose.model('Follow', followSchema);
