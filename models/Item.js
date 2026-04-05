import mongoose from 'mongoose';

const ItemSchema = new mongoose.Schema(
  {
    division: { type: String, required: true, index: true },
    district: { type: String, required: true, index: true },
    upazila: { type: String, required: true },
    union_name: { type: String, required: true, index: true },
    pop_location: { type: String, required: true, index: true },
    union_nttn_person_name: { type: String, default: null },
    union_nttn_contact_number: { type: String, default: null },
    name: { type: String, required: true, index: true },
    brand: { type: String, required: true },
    model: { type: String, required: true },
    description: { type: String, default: null },
    core_input: { type: String, default: null },
    qty: { type: Number, required: true, default: 1 },
    date_of_installation: { type: String, required: true },
    end_of_life: { type: String, required: true },
    type: { type: String, required: true, enum: ['Replacement', 'New Installation'] },
    status: { type: String, required: true, default: 'Active' },
    remarks: { type: String, default: null },
    replacement_brand: { type: String, default: null },
    replacement_model: { type: String, default: null },
    replacement_description: { type: String, default: null },
    replacement_qty: { type: Number, default: null },
    replacement_date: { type: String, default: null },
    reasons_of_replacement: { type: String, default: null },
    verified_by: { type: String, default: null },
    replacement_times: { type: Number, default: 0 },
    created_by: { type: String, default: null }
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at'
    }
  }
);

ItemSchema.index({ name: 1, division: 1, district: 1, upazila: 1, union_name: 1 });

export default mongoose.models.Item || mongoose.model('Item', ItemSchema);
