-- Drop and recreate the handle_new_user function to include role assignment
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
BEGIN
  -- Insert profile
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  
  -- Count existing users to determine if this is the first user
  SELECT COUNT(*) INTO user_count FROM auth.users;
  
  -- Assign role: first user gets admin, others get operator
  IF user_count = 1 THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'operator');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Assign roles to existing users if they don't have one
DO $$
DECLARE
  first_user_id UUID;
  user_record RECORD;
BEGIN
  -- Get the first user (oldest created_at)
  SELECT id INTO first_user_id
  FROM auth.users
  ORDER BY created_at ASC
  LIMIT 1;
  
  -- Assign roles to all users without roles
  FOR user_record IN 
    SELECT au.id 
    FROM auth.users au
    LEFT JOIN user_roles ur ON au.id = ur.user_id
    WHERE ur.user_id IS NULL
  LOOP
    IF user_record.id = first_user_id THEN
      -- First user gets admin
      INSERT INTO user_roles (user_id, role) 
      VALUES (user_record.id, 'admin');
    ELSE
      -- Others get operator
      INSERT INTO user_roles (user_id, role) 
      VALUES (user_record.id, 'operator');
    END IF;
  END LOOP;
END $$;

-- Update RLS policies to properly enforce role-based access
DROP POLICY IF EXISTS "Operators can insert assets" ON public.assets;
DROP POLICY IF EXISTS "Verifiers can update assets" ON public.assets;

-- Operators, verifiers, and admins can insert assets
CREATE POLICY "Operators can insert assets"
ON public.assets
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'operator'::app_role) OR 
  has_role(auth.uid(), 'verifier'::app_role) OR 
  has_role(auth.uid(), 'admin'::app_role)
);

-- Verifiers and admins can update assets
CREATE POLICY "Verifiers can update assets"
ON public.assets
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'verifier'::app_role) OR 
  has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  has_role(auth.uid(), 'verifier'::app_role) OR 
  has_role(auth.uid(), 'admin'::app_role)
);