-- Tighten match RLS to require authenticated session
DROP POLICY "Authenticated insert matches" ON public.candidate_job_matches;
DROP POLICY "Authenticated update matches" ON public.candidate_job_matches;
DROP POLICY "Authenticated delete matches" ON public.candidate_job_matches;

CREATE POLICY "Authenticated insert matches" ON public.candidate_job_matches FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated update matches" ON public.candidate_job_matches FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete matches" ON public.candidate_job_matches FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- Lock down SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;

-- Ensure search_path on touch_updated_at
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;