import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Loader2, CheckCircle2, AlertTriangle, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

const levelColor: Record<string, string> = {
  strong: "text-success",
  good: "text-primary",
  average: "text-warning",
  weak: "text-destructive",
};

export default function Screening() {
  const [params, setParams] = useSearchParams();
  const [jobs, setJobs] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [jobId, setJobId] = useState<string>(params.get("job") ?? "");
  const [scope, setScope] = useState<"all" | "applicants">("applicants");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: j } = await supabase.from("jobs").select("*").eq("status", "open").order("created_at", { ascending: false });
      setJobs(j ?? []);
      if (!jobId && j?.[0]) setJobId(j[0].id);
    })();
  }, []);

  // Load candidate pool whenever job or scope changes
  useEffect(() => {
    if (!jobId) return;
    (async () => {
      if (scope === "applicants") {
        const { data: apps } = await supabase.from("applications").select("candidate_id").eq("job_id", jobId);
        const ids = (apps ?? []).map((a) => a.candidate_id);
        if (ids.length === 0) { setCandidates([]); }
        else {
          const { data: c } = await supabase.from("candidates").select("*").in("id", ids).not("resume_text", "is", null);
          setCandidates(c ?? []);
        }
      } else {
        const { data: c } = await supabase.from("candidates").select("*").not("resume_text", "is", null).order("created_at", { ascending: false });
        setCandidates(c ?? []);
      }
      const { data } = await supabase.from("candidate_job_matches").select("*, candidates(full_name, email, skills)").eq("job_id", jobId).order("score", { ascending: false });
      setMatches(data ?? []);
    })();
  }, [jobId, scope]);

  const job = useMemo(() => jobs.find((j) => j.id === jobId), [jobs, jobId]);

  const runScreening = async () => {
    if (!job) return toast.error("Select a job first");
    if (candidates.length === 0) return toast.error(scope === "applicants" ? "No applicants for this job yet" : "No candidates with CVs uploaded");

    setRunning(true);
    setProgress({ done: 0, total: candidates.length });
    let completed = 0;

    // Run up to 3 in parallel for speed
    const queue = [...candidates];
    const worker = async () => {
      while (queue.length) {
        const c = queue.shift();
        if (!c) break;
        try {
          const { data, error } = await supabase.functions.invoke("screen-candidate", {
            body: {
              resumeText: c.resume_text, jobTitle: job.title,
              jobDescription: job.description ?? "",
              requiredSkills: job.required_skills ?? [],
              experienceRequired: job.experience_required,
            },
          });
          if (error) throw error;
          if (data?.error) throw new Error(data.error);
          await supabase.from("candidate_job_matches").upsert({
            candidate_id: c.id, job_id: job.id,
            score: data.score, match_level: data.match_level,
            matching_skills: data.matching_skills ?? [], missing_skills: data.missing_skills ?? [],
            strengths: data.strengths, weaknesses: data.weaknesses,
            ai_reason: data.ai_reason, final_recommendation: data.final_recommendation,
            interview_questions: data.interview_questions ?? [],
          }, { onConflict: "candidate_id,job_id" });
        } catch (e: any) {
          console.error("Screening failed for", c.full_name, e);
          toast.error(`${c.full_name}: ${e.message ?? "AI error"}`);
        }
        completed++;
        setProgress({ done: completed, total: candidates.length });
      }
    };
    await Promise.all([worker(), worker(), worker()]);

    const { data } = await supabase.from("candidate_job_matches").select("*, candidates(full_name, email, skills)").eq("job_id", job.id).order("score", { ascending: false });
    setMatches(data ?? []);
    setRunning(false);
    toast.success(`Ranked ${completed} CV${completed === 1 ? "" : "s"} from highest to lowest match`);
  };

  return (
    <AppLayout title="AI Screening" subtitle="Rank every CV against a job — top match to lowest, in one click">
      <div className="glass-card mb-6 flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">Job:</span>
          <Select value={jobId} onValueChange={(v) => { setJobId(v); setParams({ job: v }); }}>
            <SelectTrigger className="md:w-72"><SelectValue placeholder="Select a job..." /></SelectTrigger>
            <SelectContent>
              {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={scope} onValueChange={(v: "all" | "applicants") => setScope(v)}>
            <SelectTrigger className="md:w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="applicants">Applicants for this job</SelectItem>
              <SelectItem value="all">All candidates in DB</SelectItem>
            </SelectContent>
          </Select>
          {job && <Badge variant="outline">{candidates.length} CV{candidates.length === 1 ? "" : "s"} ready</Badge>}
        </div>
        <Button onClick={runScreening} disabled={running || !jobId} className="bg-gradient-primary text-primary-foreground glow">
          {running ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Screening {progress.done}/{progress.total}…</> : <><Sparkles className="mr-2 h-4 w-4" /> Compare all CVs</>}
        </Button>
      </div>

      {matches.length === 0 ? (
        <div className="glass-card flex flex-col items-center p-12 text-center">
          <Sparkles className="h-10 w-10 text-primary" />
          <h3 className="mt-4 font-display text-lg">No matches yet for this job</h3>
          <p className="mt-1 text-sm text-muted-foreground">Click <span className="text-primary">Run AI screening</span> to evaluate every candidate.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="glass-card overflow-hidden">
              <button onClick={() => setExpanded(expanded === m.id ? null : m.id)} className="flex w-full items-center gap-4 p-4 text-left transition hover:bg-secondary/20">
                <div className="font-mono text-xs text-muted-foreground w-8">#{i + 1}</div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-primary text-sm font-bold text-primary-foreground">
                  {m.candidates?.full_name?.[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{m.candidates?.full_name}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.candidates?.email}</div>
                </div>
                <div className="hidden md:block w-32"><div className="h-2 w-full rounded-full bg-secondary overflow-hidden"><div className="h-full bg-gradient-primary" style={{ width: `${m.score}%` }} /></div></div>
                <div className="text-right">
                  <div className={`font-display text-2xl font-semibold ${levelColor[m.match_level]}`}>{m.score}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground capitalize">{m.match_level} match</div>
                </div>
                <Badge variant="outline" className="hidden md:inline-flex">{m.final_recommendation}</Badge>
                <ChevronDown className={`h-4 w-4 transition ${expanded === m.id ? "rotate-180" : ""}`} />
              </button>
              {expanded === m.id && (
                <div className="border-t border-border/60 p-5 space-y-4 bg-background/40">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <div className="mb-2 flex items-center gap-1 text-xs uppercase tracking-wider text-success"><CheckCircle2 className="h-3 w-3" /> Matching skills</div>
                      <div className="flex flex-wrap gap-1">
                        {(m.matching_skills ?? []).map((s: string) => <span key={s} className="rounded-md bg-success/15 px-2 py-0.5 text-xs text-success">{s}</span>)}
                      </div>
                    </div>
                    <div>
                      <div className="mb-2 flex items-center gap-1 text-xs uppercase tracking-wider text-warning"><AlertTriangle className="h-3 w-3" /> Missing skills</div>
                      <div className="flex flex-wrap gap-1">
                        {(m.missing_skills ?? []).map((s: string) => <span key={s} className="rounded-md bg-warning/15 px-2 py-0.5 text-xs text-warning">{s}</span>)}
                      </div>
                    </div>
                  </div>
                  <div><div className="text-xs uppercase tracking-wider text-muted-foreground">AI reasoning</div><p className="mt-1 text-sm">{m.ai_reason}</p></div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div><div className="text-xs uppercase tracking-wider text-muted-foreground">Strengths</div><p className="mt-1 text-sm">{m.strengths}</p></div>
                    <div><div className="text-xs uppercase tracking-wider text-muted-foreground">Concerns</div><p className="mt-1 text-sm">{m.weaknesses}</p></div>
                  </div>
                  {m.interview_questions?.length > 0 && (
                    <div>
                      <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">AI-generated interview questions</div>
                      <ol className="ml-4 list-decimal space-y-1 text-sm">
                        {m.interview_questions.map((q: string, idx: number) => <li key={idx}>{q}</li>)}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
