import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Upload, FileText, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { extractResumeText } from "@/lib/resumeParser";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const statusColor: Record<string, string> = {
  new: "bg-info/15 text-info",
  screening: "bg-warning/15 text-warning",
  interview: "bg-primary/15 text-primary",
  offer: "bg-accent/20 text-accent",
  hired: "bg-success/15 text-success",
  rejected: "bg-destructive/15 text-destructive",
};

export default function Candidates() {
  const [list, setList] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", experience_years: "", skills: "" });
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const { data } = await supabase.from("candidates").select("*").order("created_at", { ascending: false });
    setList(data ?? []);
  };
  useEffect(() => { load(); }, []);

  const onUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const file = fileRef.current?.files?.[0];
      const { data: { user } } = await supabase.auth.getUser();
      let resume_path: string | null = null;
      let resume_text: string | null = null;
      if (file) {
        const ext = file.name.split(".").pop();
        const path = `${user!.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("resumes").upload(path, file);
        if (upErr) throw upErr;
        resume_path = path;
        try { resume_text = await extractResumeText(file); } catch { resume_text = null; }
      }
      const { error } = await supabase.from("candidates").insert({
        full_name: form.full_name, email: form.email, phone: form.phone || null,
        experience_years: form.experience_years ? Number(form.experience_years) : null,
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        resume_path, resume_text, created_by: user!.id,
      });
      if (error) throw error;
      toast.success("Candidate added");
      setOpen(false);
      setForm({ full_name: "", email: "", phone: "", experience_years: "", skills: "" });
      if (fileRef.current) fileRef.current.value = "";
      load();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to add candidate");
    } finally { setUploading(false); }
  };

  const filtered = list.filter((c) =>
    [c.full_name, c.email, ...(c.skills ?? [])].join(" ").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout
      title="Candidates"
      subtitle={`${list.length} candidate${list.length === 1 ? "" : "s"} in your talent pool`}
      action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary text-primary-foreground glow"><Plus className="mr-2 h-4 w-4" /> Add candidate</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Add candidate</DialogTitle></DialogHeader>
            <form onSubmit={onUpload} className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div><Label>Full name *</Label><Input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                <div><Label>Email *</Label><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><Label>Years of experience</Label><Input type="number" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} /></div>
              </div>
              <div><Label>Skills (comma separated)</Label><Input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, TypeScript, GraphQL" /></div>
              <div>
                <Label>Resume (PDF / DOCX)</Label>
                <input ref={fileRef} type="file" accept=".pdf,.docx,.txt"
                  className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary/15 file:px-4 file:py-2 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/25" />
                <p className="mt-1 text-xs text-muted-foreground">Resume text is extracted automatically for AI screening.</p>
              </div>
              <Button type="submit" disabled={uploading} className="w-full bg-gradient-primary text-primary-foreground glow">
                {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {uploading ? "Uploading..." : "Add candidate"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="mb-4 relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email or skill" className="pl-9" />
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Upload className="mx-auto h-10 w-10 text-muted-foreground" />
          <h3 className="mt-4 font-display text-lg">No candidates yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">Add your first applicant to start AI screening.</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3 text-left">Candidate</th>
                <th className="p-3 text-left">Skills</th>
                <th className="p-3 text-left">Experience</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Resume</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                  className="border-t border-border/60 transition hover:bg-secondary/30">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-primary text-xs font-bold text-primary-foreground">
                        {c.full_name?.[0] ?? "?"}
                      </div>
                      <div>
                        <Link to={`/candidates/${c.id}`} className="font-medium hover:text-primary">{c.full_name}</Link>
                        <div className="text-xs text-muted-foreground">{c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3"><div className="flex flex-wrap gap-1">
                    {(c.skills ?? []).slice(0, 3).map((s: string) => <span key={s} className="rounded-md bg-secondary px-1.5 py-0.5 text-xs">{s}</span>)}
                    {(c.skills?.length ?? 0) > 3 && <span className="text-xs text-muted-foreground">+{c.skills.length - 3}</span>}
                  </div></td>
                  <td className="p-3 text-muted-foreground">{c.experience_years ? `${c.experience_years}y` : "—"}</td>
                  <td className="p-3"><span className={`rounded-md px-2 py-0.5 text-xs capitalize ${statusColor[c.status] ?? "bg-secondary"}`}>{c.status}</span></td>
                  <td className="p-3">{c.resume_path ? <FileText className="h-4 w-4 text-primary" /> : <span className="text-xs text-muted-foreground">—</span>}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppLayout>
  );
}
