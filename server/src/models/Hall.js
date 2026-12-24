import mongoose from 'mongoose';

const { Schema } = mongoose;

const mediaItem = {
  type: { type: String, enum: ['photo', 'video'], required: true },
  src: { type: String, required: true, trim: true },
  title: { type: String, trim: true, default: '' },
  note: { type: String, trim: true, default: '' },
  poster: { type: String, trim: true, default: '' },
};

const hallSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    hall_name: { type: String, trim: true, default: '' },
    place: { type: String, trim: true, default: '' },
    founded: { type: String, trim: true, default: '' },
    intro: { type: String, default: '' },
    genealogy_id: { type: String, trim: true, default: '', index: true },
    photos: { type: [mediaItem], default: [] },
    videos: { type: [mediaItem], default: [] },
    events: {
      type: [{ year: String, title: String, detail: String }],
      default: [],
    },
    news: {
      type: [{ date: String, tag: String, title: String, summary: String }],
      default: [],
    },
    // 历次修谱记录：几修、年份、主修人、说明；一修可存多册 PDF
    revisions: {
      type: [{
        edition: { type: String, trim: true, default: '' },
        year: { type: String, trim: true, default: '' },
        editor: { type: String, trim: true, default: '' },
        note: { type: String, trim: true, default: '' },
        files: {
          type: [{
            title: { type: String, trim: true, default: '' },
            pdf: { type: String, trim: true, default: '' },
            filename: { type: String, trim: true, default: '' },
          }],
          default: [],
        },
        pdf: { type: String, trim: true, default: '' },
        filename: { type: String, trim: true, default: '' },
      }],
      default: [],
    },
    visibility: {
      type: String,
      enum: ['public', 'registered', 'contacts', 'private'],
      default: 'private',
    },
    status: { type: String, enum: ['draft', 'review', 'published'], default: 'draft', index: true },
    version_no: { type: Number, default: 1 },
    owner_id: { type: String, default: '', index: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'halls' }
);

hallSchema.index({ status: 1, visibility: 1 });

export const Hall = mongoose.model('Hall', hallSchema);
