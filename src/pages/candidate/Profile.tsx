import { useEffect, useRef, useState } from "react";
import { CandidateLayout } from "@/components/CandidateLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { extractResumeText } from "@/lib/resumeParser";
import { toast } from "sonner";
import { FileText, Loader2, Upload } from "lucide-react";

export default function CandidateProfile() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cand, setCand] = useState<any>(null);
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", experience_years: "", skills: "" });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("candidates").select("*").eq("created_by", user.id).maybeSingle();
      setCand(data);
      if (data) {
        setForm({
          full_name: data.full_name ?? "", email: data.email ?? "", phone: data.phone ?? "",
          experience_years: data.experience_years?.toString() ?? "",
          skills: (data.skills ?? []).join(", "),
        });
      } else {
        const { data: prof } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
        setForm((f) => ({ ...f, full_name: prof?.full_name ?? "", email: user.email ?? "" }));
      }
      setLoading(false);
    })();
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const file = fileRef.current?.files?.[0];
      let resume_path = cand?.resume_path ?? null;
      let resume_text = cand?.resume_text ?? null;
      if (file) {
        const ext = file.name.split(".").pop();
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("resumes").upload(path, file, { upsert: true });
        if (upErr) throw upErr;
        resume_path = path;
        try { resume_text = await extractResumeText(file); } catch { /* ignore */ }
      }
      const payload = {
        full_name: form.full_name, email: form.email, phone: form.phone || null,
        experience_years: form.experience_years ? Number(form.experience_years) : null,
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        resume_path, resume_text, created_by: user.id,
      };
      if (cand) {
        const { error } = await supabase.from("candidates").update(payload).eq("id", cand.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("candidates").insert(payload).select().single();
        if (error) throw error;
        setCand(data);
      }
      toast.success("Profile saved");
      if (fileRef.current) fileRef.current.value = "";
    } catch (e: any) {
      toast.error(e.message ?? "Failed to save");
    } finally { setSaving(false); }
  };

  if (loading) return <CandidateLayout><div className="glass-card h-40 animate-pulse" /></CandidateLayout>;

  return (
    <CandidateLayout title="My Profile & CV" subtitle="Recruiters use this when running AI screening">
      <form onSubmit={save} className="glass-card max-w-2xl space-y-4 p-6">
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label>Full name *</Label><Input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          <div><Label>Email *</Label><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><Label>Years of experience</Label><Input type="number" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} /></div>
        </div>
        <div><Label>Skills (comma separated)</Label><Input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, TypeScript, GraphQL" /></div>

        <div>
          <Label>CV / Resume (PDF / DOCX)</Label>
          {cand?.resume_path && (
            <div className="mb-2 flex items-center gap-2 rounded-lg bg-primary/10 p-2 text-sm text-primary">
              <FileText className="h-4 w-4" /> Current CV uploaded
            </div>
          )}
          <input ref={fileRef} type="file" accept=".pdf,.docx,.txt"
            className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary/15 file:px-4 file:py-2 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/25" />
          <p className="mt-1 text-xs text-muted-foreground">{cand?.resume_path ? "Upload a new file to replace your CV." : "Required to apply for jobs."}</p>
        </div>

        <Button type="submit" disabled={saving} className="bg-gradient-primary text-primary-foreground glow">
          {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving…</> : <><Upload className="mr-2 h-4 w-4" />Save profile</>}
        </Button>
      </form>
    </CandidateLayout>
  );
}
