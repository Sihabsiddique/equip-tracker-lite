export interface ReplacementRecord {
  id: string;
  item_id: string;
  name: string;
  division: string;
  district: string;
  pop_location: string;
  original_brand: string;
  original_model: string;
  replacement_brand: string;
  replacement_model: string;
  replacement_description?: string | null;
  replacement_qty: number;
  replacement_date: string;
  reasons_of_replacement: string;
  verified_by?: string | null;
  remarks?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface UserRecord {
  id: string;
  full_name: string;
  email: string;
  division?: string | null;
  role: 'admin' | 'verifier' | 'operator';
  created_at: string;
  updated_at?: string;
}

export interface InvitationRecord {
  id: string;
  email: string;
  role: 'admin' | 'verifier' | 'operator';
  token: string;
  expires_at: string;
  used: boolean;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  user_id?: string | null;
  user_name?: string | null;
  action_type: string;
  table_name: string;
  record_id?: string | null;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}
