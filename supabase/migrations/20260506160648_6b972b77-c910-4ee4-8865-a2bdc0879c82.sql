-- Applications table
CREATE TABLE public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL,
  candidate_id uuid NOT NULL,
  applicant_user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'submitted',
  cover_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, applicant_user_id)
);

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidates view own applications"
ON public.applications FOR SELECT TO authenticated
USING (auth.uid() = applicant_user_id OR has_role(auth.uid(),'admin') OR has_role(auth.uid(),'recruiter'));

CREATE POLICY "Candidates insert own applications"
ON public.applications FOR INSERT TO authenticated
WITH CHECK (auth.uid() = applicant_user_id);

CREATE POLICY "Recruiters update applications"
ON public.applications FOR UPDATE TO authenticated
USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'recruiter') OR auth.uid() = applicant_user_id);

CREATE POLICY "Owners delete applications"
ON public.applications FOR DELETE TO authenticated
USING (auth.uid() = applicant_user_id OR has_role(auth.uid(),'admin'));

-- Allow candidates to manage their own candidate record (link via created_by = their user id)
CREATE POLICY "Candidates update own candidate row"
ON public.candidates FOR UPDATE TO authenticated
USING (auth.uid() = created_by);

-- Update handle_new_user to honor selected role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  selected_role app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), NEW.email);

  selected_role := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'role','')::app_role,
    'recruiter'::app_role
  );

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, selected_role);
  RETURN NEW;
END;
$$;

-- Ensure trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
