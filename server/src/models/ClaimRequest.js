import mongoose from 'mongoose';

const { Schema } = mongoose;

// 认领 / 加入申请：承载「双向确认」的审批单
// type=bind  认领某个人物条目；type=join  申请加入某部谱
// direction=invite 谱方（主事人/管理员/分支管理员）发起，待被绑定用户本人确认
// direction=apply  用户发起，待谱管理员确认
const claimRequestSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    genealogy_id: { type: String, required: true, index: true },
    type: { type: String, enum: ['bind', 'join'], required: true },
    person_id: { type: String, default: '' }, // type=bind 时必填
    applicant_id: { type: String, required: true }, // 发起人
    applicant_name: { type: String, default: '' },
    target_user_id: { type: String, required: true, index: true }, // 被绑定 / 被审批的用户
    target_user_name: { type: String, default: '' },
    direction: { type: String, enum: ['invite', 'apply'], required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    note: { type: String, default: '' },
    handled_by: { type: String, default: '' },
    handle_note: { type: String, default: '' },
    handled_at: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'claim_requests' }
);

claimRequestSchema.index({ genealogy_id: 1, status: 1 });
claimRequestSchema.index({ target_user_id: 1, status: 1 });

export const ClaimRequest = mongoose.model('ClaimRequest', claimRequestSchema);
