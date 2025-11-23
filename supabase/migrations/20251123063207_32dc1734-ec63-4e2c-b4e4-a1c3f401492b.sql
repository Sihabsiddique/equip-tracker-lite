-- Create audit logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  metadata JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_action_type ON public.audit_logs(action_type);
CREATE INDEX idx_audit_logs_table_name ON public.audit_logs(table_name);

-- Enable RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Admins can view all audit logs"
  ON public.audit_logs
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

-- System can insert audit logs (via triggers)
CREATE POLICY "System can insert audit logs"
  ON public.audit_logs
  FOR INSERT
  WITH CHECK (true);

-- Function to log user role changes
CREATE OR REPLACE FUNCTION public.log_user_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  action_type TEXT;
  old_role_value TEXT;
  new_role_value TEXT;
BEGIN
  -- Determine action type
  IF TG_OP = 'INSERT' THEN
    action_type := 'role_assigned';
    new_role_value := NEW.role::text;
    
    INSERT INTO public.audit_logs (
      user_id,
      action_type,
      table_name,
      record_id,
      new_values,
      metadata
    ) VALUES (
      auth.uid(),
      action_type,
      'user_roles',
      NEW.id,
      jsonb_build_object('role', new_role_value, 'target_user_id', NEW.user_id),
      jsonb_build_object('operation', 'INSERT')
    );
    
  ELSIF TG_OP = 'DELETE' THEN
    action_type := 'role_removed';
    old_role_value := OLD.role::text;
    
    INSERT INTO public.audit_logs (
      user_id,
      action_type,
      table_name,
      record_id,
      old_values,
      metadata
    ) VALUES (
      auth.uid(),
      action_type,
      'user_roles',
      OLD.id,
      jsonb_build_object('role', old_role_value, 'target_user_id', OLD.user_id),
      jsonb_build_object('operation', 'DELETE')
    );
    
  END IF;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$;

-- Trigger for user role changes
CREATE TRIGGER audit_user_role_changes
  AFTER INSERT OR DELETE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_user_role_change();

-- Function to log asset deletions
CREATE OR REPLACE FUNCTION public.log_asset_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_logs (
    user_id,
    action_type,
    table_name,
    record_id,
    old_values,
    metadata
  ) VALUES (
    auth.uid(),
    'asset_deleted',
    'assets',
    OLD.id,
    jsonb_build_object(
      'name', OLD.name,
      'brand', OLD.brand,
      'model', OLD.model,
      'division', OLD.division,
      'district', OLD.district,
      'pop_location', OLD.pop_location,
      'status', OLD.status,
      'qty', OLD.qty
    ),
    jsonb_build_object('operation', 'DELETE')
  );
  
  RETURN OLD;
END;
$$;

-- Trigger for asset deletions
CREATE TRIGGER audit_asset_deletions
  BEFORE DELETE ON public.assets
  FOR EACH ROW
  EXECUTE FUNCTION public.log_asset_deletion();

-- Function to log bulk operations (called from application)
CREATE OR REPLACE FUNCTION public.log_bulk_operation(
  p_action_type TEXT,
  p_table_name TEXT,
  p_count INTEGER,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  log_id UUID;
BEGIN
  INSERT INTO public.audit_logs (
    user_id,
    action_type,
    table_name,
    metadata
  ) VALUES (
    auth.uid(),
    p_action_type,
    p_table_name,
    jsonb_build_object(
      'record_count', p_count,
      'operation', 'BULK'
    ) || COALESCE(p_metadata, '{}'::jsonb)
  )
  RETURNING id INTO log_id;
  
  RETURN log_id;
END;
$$;