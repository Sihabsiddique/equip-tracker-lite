import { z } from 'zod';

// Authentication validation schemas
export const loginSchema = z.object({
  email: z.string()
    .trim()
    .min(1, 'Email is required')
    .email('Invalid email address')
    .max(255, 'Email must be less than 255 characters'),
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password must be less than 100 characters'),
});

export const signUpSchema = z.object({
  fullName: z.string()
    .trim()
    .min(1, 'Full name is required')
    .max(100, 'Full name must be less than 100 characters'),
  email: z.string()
    .trim()
    .min(1, 'Email is required')
    .email('Invalid email address')
    .max(255, 'Email must be less than 255 characters'),
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password must be less than 100 characters'),
});

// Asset validation schema
export const assetSchema = z.object({
  division: z.string()
    .trim()
    .min(1, 'Division is required')
    .max(100, 'Division must be less than 100 characters'),
  district: z.string()
    .trim()
    .min(1, 'District is required')
    .max(100, 'District must be less than 100 characters'),
  upazila: z.string()
    .trim()
    .min(1, 'Upazila is required')
    .max(100, 'Upazila must be less than 100 characters'),
  union_name: z.string()
    .trim()
    .min(1, 'Union is required')
    .max(100, 'Union must be less than 100 characters'),
  pop_location: z.string()
    .trim()
    .min(1, 'POP Location is required')
    .max(200, 'POP Location must be less than 200 characters'),
  name: z.string()
    .trim()
    .min(1, 'Equipment name is required')
    .max(200, 'Equipment name must be less than 200 characters'),
  brand: z.string()
    .trim()
    .min(1, 'Brand is required')
    .max(100, 'Brand must be less than 100 characters'),
  model: z.string()
    .trim()
    .min(1, 'Model is required')
    .max(100, 'Model must be less than 100 characters'),
  description: z.string()
    .trim()
    .max(500, 'Description must be less than 500 characters')
    .optional()
    .nullable(),
  core_input: z.string()
    .trim()
    .max(100, 'Core Input must be less than 100 characters')
    .optional()
    .nullable(),
  qty: z.number()
    .int('Quantity must be a whole number')
    .positive('Quantity must be positive')
    .max(10000, 'Quantity must be less than 10,000'),
  date_of_installation: z.string()
    .min(1, 'Installation date is required'),
  end_of_life: z.string()
    .min(1, 'End of life date is required'),
  type: z.enum(['Replacement', 'New Installation'], {
    errorMap: () => ({ message: 'Type must be either "Replacement" or "New Installation"' }),
  }),
  status: z.string()
    .min(1, 'Status is required'),
  remarks: z.string()
    .trim()
    .max(500, 'Remarks must be less than 500 characters')
    .optional()
    .nullable(),
  replacement_brand: z.string()
    .trim()
    .max(100, 'Replacement brand must be less than 100 characters')
    .optional()
    .nullable(),
  replacement_model: z.string()
    .trim()
    .max(100, 'Replacement model must be less than 100 characters')
    .optional()
    .nullable(),
  replacement_description: z.string()
    .trim()
    .max(500, 'Replacement description must be less than 500 characters')
    .optional()
    .nullable(),
  replacement_qty: z.number()
    .int('Replacement quantity must be a whole number')
    .nonnegative('Replacement quantity cannot be negative')
    .max(10000, 'Replacement quantity must be less than 10,000')
    .optional()
    .nullable(),
  replacement_date: z.string()
    .optional()
    .nullable(),
  reasons_of_replacement: z.string()
    .trim()
    .max(500, 'Reasons must be less than 500 characters')
    .optional()
    .nullable(),
  verified_by: z.string()
    .trim()
    .max(100, 'Verified by must be less than 100 characters')
    .optional()
    .nullable(),
  replacement_times: z.number()
    .int('Replacement times must be a whole number')
    .nonnegative('Replacement times cannot be negative')
    .optional()
    .nullable(),
  union_nttn_person_name: z.string()
    .trim()
    .max(100, 'Union NTTN Person Name must be less than 100 characters')
    .optional()
    .nullable(),
  union_nttn_contact_number: z.string()
    .trim()
    .max(20, 'Union NTTN Contact Number must be less than 20 characters')
    .optional()
    .nullable(),
}).refine((data) => {
  // Validate that end_of_life is after date_of_installation
  if (data.date_of_installation && data.end_of_life) {
    const installDate = new Date(data.date_of_installation);
    const eolDate = new Date(data.end_of_life);
    return eolDate > installDate;
  }
  return true;
}, {
  message: 'End of life date must be after installation date',
  path: ['end_of_life'],
});

// User role validation
export const roleSchema = z.enum(['admin', 'verifier', 'operator'], {
  errorMap: () => ({ message: 'Invalid role selected' }),
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type SignUpFormData = z.infer<typeof signUpSchema>;
export type AssetFormData = z.infer<typeof assetSchema>;
