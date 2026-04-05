import mongoose from 'mongoose';

const ReplacementSchema = new mongoose.Schema(
  {
    item_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    name: { type: String, required: true },
    division: { type: String, required: true, index: true },
    district: { type: String, required: true, index: true },
    pop_location: { type: String, required: true },
    original_brand: { type: String, required: true },
    original_model: { type: String, required: true },
    replacement_brand: { type: String, required: true },
    replacement_model: { type: String, required: true },
    replacement_description: { type: String, default: null },
    replacement_qty: { type: Number, required: true },
    replacement_date: { type: String, required: true },
    reasons_of_replacement: { type: String, required: true },
    verified_by: { type: String, default: null },
    remarks: { type: String, default: null }
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at'
    }
  }
);

export default mongoose.models.Replacement || mongoose.model('Replacement', ReplacementSchema);
