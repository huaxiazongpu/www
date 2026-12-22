import mongoose from 'mongoose';

const { Schema } = mongoose;

const relationSchema = new Schema(
  {
    from: { type: String, required: true, index: true },
    to: { type: String, required: true, index: true },
    type: {
      type: String,
      required: true,
      enum: ['father', 'mother', 'son', 'daughter', 'spouse', 'adopted', 'heir'],
    },
    genealogy_id: { type: String, default: '', index: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'relations' }
);

relationSchema.index({ from: 1, type: 1 });
relationSchema.index({ to: 1, type: 1 });

export const Relation = mongoose.model('Relation', relationSchema);
