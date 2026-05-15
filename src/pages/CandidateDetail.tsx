import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Mail, Phone, FileText, Download, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export default function CandidateDetail() {
  const { id } = useParams();
  const [c, setC] = useState<any>(null);
  const [matches, setMatches] = useState<any[]>([]);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("candidates").select("*").eq("id", id).maybeSingle();
      setC(data);
      if (data?.resume_path) {
        const { data: signed } = await supabase.storage.from("resumes").createSignedUrl(data.resume_path, 3600);
        setResumeUrl(signed?.signedUrl ?? null);
      }
      const { data: m } = await supabase.from("candidate_job_matches").select("*, jobs(title)").eq("candidate_id", id).order("score", { ascending: false });
      setMatches(m ?? []);
    })();
  }, [id]);

  if (!c) return <AppLayout><div className="glass-card h-40 animate-pulse" /></AppLayout>;

  return (
    <AppLayout>
      <Link to="/candidates" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All candidates</Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card p-6 lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-primary text-2xl font-bold text-primary-foreground glow">
              {c.full_name?.[0]}
            </div>
            <h1 className="mt-3 font-display text-2xl font-semibold">{c.full_name}</h1>
            <Badge variant="outline" className="mt-2 capitalize">{c.status}</Badge>
          </div>
          <div className="mt-6 space-y-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" />{c.email}</div>
            {c.phone && <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" />{c.phone}</div>}
            {c.experience_years != null && <div className="text-muted-foreground">{c.experience_years} years experience</div>}
          </div>
          {c.skills?.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Skills</div>
              <div className="flex flex-wrap gap-1.5">
                {c.skills.map((s: string) => <span key={s} className="rounded-md bg-primary/15 px-2 py-0.5 text-xs text-primary">{s}</span>)}
              </div>
            </div>
          )}
          {resumeUrl && (
            <a href={resumeUrl} target="_blank" rel="noreferrer" className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-border/60 bg-secondary/40 p-2 text-sm hover:bg-secondary">
              <FileText className="h-4 w-4" /> View resume <Download className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="glass-card p-6">
            <h3 className="font-display text-lg font-semibold">Resume preview</h3>
            <p className="text-xs text-muted-foreground">Auto-extracted text used for AI screening</p>
            <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-border/60 bg-background/40 p-3 text-xs whitespace-pre-wrap font-mono scrollbar-thin">
              {c.resume_text || "No resume text extracted."}
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">AI matches</h3>
              <Link to={`/screening?candidate=${id}`}>
                <Button size="sm" variant="outline"><Sparkles className="mr-2 h-4 w-4" /> Match against jobs</Button>
              </Link>
            </div>
            {matches.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No matches yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {matches.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg border border-border/60 bg-background/40 p-3">
                    <div>
                      <div className="text-sm font-medium">{m.jobs?.title}</div>
                      <div className="text-xs text-muted-foreground">{m.final_recommendation}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-xl font-semibold text-primary">{m.score}</div>
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.match_level}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
