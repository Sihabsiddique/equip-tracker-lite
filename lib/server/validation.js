import { z } from 'zod';

export const assetPayloadSchema = z.object({
  division: z.string().trim().min(1),
  district: z.string().trim().min(1),
  upazila: z.string().trim().min(1),
  union_name: z.string().trim().min(1),
  pop_location: z.string().trim().min(1),
  union_nttn_person_name: z.string().trim().max(100).nullable().optional(),
  union_nttn_contact_number: z.string().trim().max(20).nullable().optional(),
  name: z.string().trim().min(1),
  brand: z.string().trim().min(1),
  model: z.string().trim().min(1),
  description: z.string().trim().max(500).nullable().optional(),
  core_input: z.string().trim().max(100).nullable().optional(),
  qty: z.coerce.number().int().positive(),
  date_of_installation: z.string().min(1),
  end_of_life: z.string().min(1),
  type: z.enum(['Replacement', 'New Installation']),
  status: z.string().min(1),
  remarks: z.string().trim().max(500).nullable().optional(),
  replacement_brand: z.string().trim().max(100).nullable().optional(),
  replacement_model: z.string().trim().max(100).nullable().optional(),
  replacement_description: z.string().trim().max(500).nullable().optional(),
  replacement_qty: z.coerce.number().int().nonnegative().nullable().optional(),
  replacement_date: z.string().nullable().optional(),
  reasons_of_replacement: z.string().trim().max(500).nullable().optional(),
  verified_by: z.string().trim().max(100).nullable().optional(),
  replacement_times: z.coerce.number().int().nonnegative().nullable().optional(),
  created_by: z.string().nullable().optional(),
}).refine((data) => new Date(data.end_of_life) > new Date(data.date_of_installation), {
  message: 'End of life date must be after installation date',
  path: ['end_of_life'],
});

export const replacementPayloadSchema = z.object({
  itemId: z.string().min(1),
  replacement_brand: z.string().trim().min(1),
  replacement_model: z.string().trim().min(1),
  replacement_description: z.string().trim().max(500).optional().nullable(),
  replacement_qty: z.coerce.number().int().positive(),
  replacement_date: z.string().min(1),
  reasons_of_replacement: z.string().trim().min(1),
  verified_by: z.string().trim().max(100).optional().nullable(),
  remarks: z.string().trim().max(500).optional().nullable(),
});

export const invitationSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(['admin', 'verifier', 'operator']),
});

export const userUpdateSchema = z.object({
  full_name: z.string().trim().min(1).optional(),
  division: z.string().trim().nullable().optional(),
  role: z.enum(['admin', 'verifier', 'operator']).optional(),
});
