import mongoose from 'mongoose';

const { Schema } = mongoose;

const genealogySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    surname_id: { type: String, required: true, index: true },
    surname_name: { type: String, trim: true, default: '' },
    name: { type: String, required: true, trim: true },
    branch: { type: String, trim: true, default: '' },
    place: { type: String, trim: true, default: '' },
    version: { type: String, trim: true, default: '' },
    editor: { type: String, trim: true, default: '' },
    era: { type: String, trim: true, default: '' },
    source_type: { type: String, trim: true, default: '' },
    preface: { type: String, default: '' },
    catalog: { type: String, default: '' },
    description: { type: String, default: '' },
    hall_id: { type: String, trim: true, default: '' },
    volumes: { type: [Schema.Types.Mixed], default: [] },
    visibility: {
      type: String,
      enum: ['public', 'registered', 'contacts', 'private'],
      default: 'private',
    },
    status: { type: String, enum: ['draft', 'review', 'published'], default: 'draft', index: true },
    version_no: { type: Number, default: 1 },
    owner_id: { type: String, default: '' },
    contributors: { type: [String], default: [] },
    reviewers: { type: [String], default: [] },
    // 谱管理员：可管理整部谱（与 owner 同级，除所有权外），由主事人添加
    admins: { type: [String], default: [] },
    // 分支管理员：绑定到某个人物（根节点），对其本人及所有后代有增删改查权
    branch_admins: {
      type: [
        {
          user_id: { type: String, required: true },
          root_person_id: { type: String, required: true },
          note: { type: String, default: '' },
        },
      ],
      default: [],
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'genealogies' }
);

genealogySchema.index({ surname_id: 1, status: 1 });

export const Genealogy = mongoose.model('Genealogy', genealogySchema);
