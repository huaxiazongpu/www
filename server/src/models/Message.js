import mongoose from 'mongoose';

const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    from_id: { type: String, required: true, index: true },
    to_id: { type: String, required: true, index: true },
    text: { type: String, required: true, trim: true },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false }, collection: 'messages' }
);

messageSchema.index({ from_id: 1, to_id: 1, created_at: 1 });
messageSchema.index({ to_id: 1, read: 1 });

export const Message = mongoose.model('Message', messageSchema);
