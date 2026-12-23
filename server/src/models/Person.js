import mongoose from 'mongoose';

const { Schema } = mongoose;

const personSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    genealogy_id: { type: String, default: '', index: true },
    owner_id: { type: String, default: '', index: true },
    // self=本人，ancestor=祖先，relative=其他族人。资料可由创建者代写，不必本人来建。
    kind: { type: String, enum: ['self', 'ancestor', 'relative'], default: 'relative' },
    branch: { type: String, trim: true, default: '' },
    surname: { type: String, trim: true, default: '', index: true },
    given_name: { type: String, trim: true, default: '' },
    name: { type: String, required: true, trim: true },
    alias: { type: [String], default: [] },
    gender: { type: String, enum: ['male', 'female', 'unknown'], default: 'unknown' },
    birth_year: { type: Number, default: null },
    death_year: { type: Number, default: null },
    native_place: { type: String, trim: true, default: '' },
    rank: { type: String, trim: true, default: '' },
    spouse: { type: String, trim: true, default: '' },
    bio: { type: String, default: '' },
    memoir: { type: String, default: '' },
    media: {
      type: [
        {
          type: { type: String, enum: ['photo', 'video'], required: true },
          src: { type: String, required: true, trim: true },
          title: { type: String, trim: true, default: '' },
          note: { type: String, trim: true, default: '' },
          poster: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
    visibility: {
      type: String,
      enum: ['public', 'registered', 'contacts', 'private'],
      default: 'private',
      index: true,
    },
    status: { type: String, enum: ['draft', 'review', 'published'], default: 'draft', index: true },
    version: { type: Number, default: 1 },
    contributors: { type: [String], default: [] },
    reviewers: { type: [String], default: [] },
    // 认领本条目的用户账号（可为外族散户），经双向确认后写入
    claimed_by: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'persons' }
);

personSchema.index({ genealogy_id: 1, status: 1, visibility: 1 });
personSchema.index({ death_year: 1 });
personSchema.index({ name: 'text', alias: 'text' });

export const Person = mongoose.model('Person', personSchema);
