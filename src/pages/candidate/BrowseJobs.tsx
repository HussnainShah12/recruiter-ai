import { useEffect, useState } from "react";
import { CandidateLayout } from "@/components/CandidateLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Clock, Briefcase, Send, Check } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export default function CandidateBrowseJobs() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<any>(null);
  const [coverNote, setCoverNote] = useState("");
  const [applying, setApplying] = useState(false);

  const load = async () => {
    const [{ data: j }, { data: apps }] = await Promise.all([
      supabase.from("jobs").select("*").eq("status", "open").order("created_at", { ascending: false }),
      supabase.from("applications").select("job_id").eq("applicant_user_id", user!.id),
    ]);
    setJobs(j ?? []);
    setAppliedIds(new Set((apps ?? []).map((a) => a.job_id)));
  };
  useEffect(() => { if (user) load(); }, [user]);

  const apply = async () => {
    if (!user || !selected) return;
    setApplying(true);
    try {
      // Ensure candidate row exists for this user
      let { data: cand } = await supabase.from("candidates").select("*").eq("created_by", user.id).maybeSingle();
      if (!cand) {
        const { data: prof } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
        const { data: created, error } = await supabase.from("candidates").insert({
          full_name: prof?.full_name ?? user.email!.split("@")[0],
          email: user.email!,
          created_by: user.id,
        }).select().single();
        if (error) throw error;
        cand = created;
      }
      if (!cand.resume_path) {
        toast.error("Please upload your CV in your profile before applying.");
        return;
      }

      const { error: appErr } = await supabase.from("applications").insert({
        job_id: selected.id, candidate_id: cand.id, applicant_user_id: user.id, cover_note: coverNote || null,
      });
      if (appErr) throw appErr;
      toast.success(`Applied to ${selected.title}`);
      setSelected(null); setCoverNote("");
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Failed to apply");
    } finally { setApplying(false); }
  };

  const filtered = jobs.filter((j) =>
    [j.title, j.department, j.location, ...(j.required_skills ?? [])].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <CandidateLayout title="Browse Jobs" subtitle={`${jobs.length} open role${jobs.length === 1 ? "" : "s"}`}>
      <div className="mb-4 relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, skill, location" className="pl-9" />
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-muted-foreground" />
          <h3 className="mt-4 font-display text-lg">No open jobs match</h3>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((j, i) => {
            const applied = appliedIds.has(j.id);
            return (
              <motion.div key={j.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="glass-card flex flex-col p-5">
                <Badge variant="outline" className="self-start">{j.employment_type?.replace("_", " ")}</Badge>
                <h3 className="mt-3 font-display text-lg font-semibold">{j.title}</h3>
                <p className="text-xs text-muted-foreground">{j.department || "—"}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {j.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{j.location}</span>}
                  {(j.salary_min || j.salary_max) && (
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />
                      {j.salary_min ? `$${j.salary_min/1000}k` : "?"}–{j.salary_max ? `$${j.salary_max/1000}k` : "?"}
                    </span>
                  )}
                </div>
                {j.required_skills?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {j.required_skills.slice(0, 4).map((s: string) => (
                      <span key={s} className="rounded-md bg-secondary px-2 py-0.5 text-xs">{s}</span>
                    ))}
                  </div>
                )}
                {j.description && <p className="mt-3 line-clamp-3 text-xs text-muted-foreground">{j.description}</p>}
                <div className="mt-4 flex-1" />
                <Button disabled={applied} onClick={() => { setSelected(j); setCoverNote(""); }}
                  className={applied ? "" : "bg-gradient-primary text-primary-foreground glow"}>
                  {applied ? <><Check className="mr-2 h-4 w-4" /> Applied</> : <><Send className="mr-2 h-4 w-4" /> Apply now</>}
                </Button>
              </motion.div>
            );
          })}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Apply to {selected?.title}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Your CV and profile will be shared with the recruiter for AI screening.</p>
          <Textarea value={coverNote} onChange={(e) => setCoverNote(e.target.value)} placeholder="Optional: add a short cover note…" rows={5} />
          <Button onClick={apply} disabled={applying} className="bg-gradient-primary text-primary-foreground glow">
            {applying ? "Submitting…" : "Submit application"}
          </Button>
        </DialogContent>
      </Dialog>
    </CandidateLayout>
  );
}
