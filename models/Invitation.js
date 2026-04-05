import mongoose from 'mongoose';

const InvitationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, index: true },
    role: { type: String, required: true, enum: ['admin', 'verifier', 'operator'] },
    token: { type: String, required: true, unique: true, index: true },
    expires_at: { type: String, required: true, index: true },
    used: { type: Boolean, default: false, index: true }
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at'
    }
  }
);

export default mongoose.models.Invitation || mongoose.model('Invitation', InvitationSchema);
