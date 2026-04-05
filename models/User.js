import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    full_name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    division: { type: String, default: null },
    role: { type: String, required: true, enum: ['admin', 'verifier', 'operator'], default: 'operator' }
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at'
    }
  }
);

export default mongoose.models.User || mongoose.model('User', UserSchema);
