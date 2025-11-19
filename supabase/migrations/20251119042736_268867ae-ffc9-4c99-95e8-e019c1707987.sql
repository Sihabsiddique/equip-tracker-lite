-- Relax RLS on assets so any authenticated user can insert and update records
ALTER POLICY "Operators can insert assets"
ON public.assets
WITH CHECK (auth.uid() IS NOT NULL);

ALTER POLICY "Verifiers can update assets"
ON public.assets
USING (auth.uid() IS NOT NULL);