import mongoose from 'mongoose';

const { Schema } = mongoose;

const sourceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    person_id: { type: String, required: true, index: true },
    genealogy_id: { type: String, default: '' },
    vol: { type: String, trim: true, default: '' },
    page: { type: String, trim: true, default: '' },
    quote: { type: String, default: '' },
    scan: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'sources' }
);

export const Source = mongoose.model('Source', sourceSchema);
