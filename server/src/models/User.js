import mongoose from 'mongoose';

const { Schema } = mongoose;

// 角色对齐 README「修谱的角色与权限」：member=登录族人，往上依次为采录员/支系维护人/主事人/管理员
const userSchema = new Schema(
  {
    // 账号的业务 ID（u- 开头），与谱上人物（p-）分属两套命名空间；_id 仅作 Mongo 内部主键
    id: { type: String, unique: true, sparse: true, index: true },
    username: { type: String, required: true, unique: true, trim: true, minlength: 2, maxlength: 30 },
    email: { type: String, unique: true, sparse: true, trim: true, lowercase: true },
    password_hash: { type: String, required: true, select: false },
    display_name: { type: String, trim: true, default: '' },
    role: {
      type: String,
      enum: ['member', 'collector', 'branch_owner', 'chief_editor', 'admin'],
      default: 'member',
    },
    claimed_branch: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
    merit_points: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'users' }
);

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.password_hash;
    delete ret.__v;
    ret.id = doc.id || doc._id.toString();
    delete ret._id;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
