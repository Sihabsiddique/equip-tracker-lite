-- Add NTTN person name and contact number fields to assets table
ALTER TABLE public.assets 
ADD COLUMN union_nttn_person_name text,
ADD COLUMN union_nttn_contact_number text;