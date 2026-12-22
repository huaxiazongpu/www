import mongoose from 'mongoose';

const { Schema } = mongoose;

const commentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    person_id: { type: String, required: true, index: true },
    author_id: { type: String, required: true, index: true },
    author_name: { type: String, trim: true, default: '' },
    relation: { type: String, trim: true, default: '' },
    text: { type: String, required: true, trim: true },
    source: { type: String, trim: true, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'comments' }
);

commentSchema.index({ person_id: 1, created_at: -1 });

export const Comment = mongoose.model('Comment', commentSchema);
