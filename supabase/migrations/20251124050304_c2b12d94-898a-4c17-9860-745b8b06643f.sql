-- Create invitations table
CREATE TABLE public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role app_role NOT NULL,
  invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  token text NOT NULL UNIQUE,
  expires_at timestamp with time zone NOT NULL,
  used boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Admins can view all invitations
CREATE POLICY "Admins can view all invitations"
ON public.invitations
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Admins can insert invitations
CREATE POLICY "Admins can insert invitations"
ON public.invitations
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Admins can update invitations (e.g., mark as used)
CREATE POLICY "Admins can update invitations"
ON public.invitations
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

-- Admins can delete invitations
CREATE POLICY "Admins can delete invitations"
ON public.invitations
FOR DELETE
USING (has_role(auth.uid(), 'admin'));

-- Anyone can check if an invitation token is valid (for registration)
CREATE POLICY "Anyone can check valid invitations"
ON public.invitations
FOR SELECT
USING (used = false AND expires_at > now());

-- Create index for faster token lookups
CREATE INDEX idx_invitations_token ON public.invitations(token);
CREATE INDEX idx_invitations_email ON public.invitations(email);