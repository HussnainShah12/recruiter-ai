import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Edit, ArrowLeft, MapPin, Clock, DollarSign, Sparkles } from "lucide-react";

export default function JobDetail() {
  const { id } = useParams();
  const [job, setJob] = useState<any>(null);
  const [matches, setMatches] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
      setJob(data);
      const { data: m } = await supabase.from("candidate_job_matches")
        .select("*, candidates(full_name, email)")
        .eq("job_id", id).order("score", { ascending: false });
      setMatches(m ?? []);
    })();
  }, [id]);

  if (!job) return <AppLayout><div className="glass-card h-40 animate-pulse" /></AppLayout>;

  return (
    <AppLayout>
      <Link to="/jobs" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All jobs</Link>
      <div className="glass-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Badge variant="outline" className="mb-2">{job.status}</Badge>
            <h1 className="font-display text-3xl font-semibold">{job.title}</h1>
            <p className="text-sm text-muted-foreground">{job.department}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
              {job.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location}</span>}
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{job.employment_type?.replace("_", " ")}</span>
              {(job.salary_min || job.salary_max) && (
                <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />
                  {job.salary_min ? `$${job.salary_min/1000}k` : "?"} – {job.salary_max ? `$${job.salary_max/1000}k` : "?"}
                </span>
              )}
            </div>
          </div>
          <Link to={`/jobs/${id}/edit`}><Button variant="outline" size="sm"><Edit className="mr-2 h-4 w-4" /> Edit</Button></Link>
        </div>

        {job.required_skills?.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Required skills</div>
            <div className="flex flex-wrap gap-2">
              {job.required_skills.map((s: string) => (<span key={s} className="rounded-md bg-secondary px-2.5 py-1 text-xs">{s}</span>))}
            </div>
          </div>
        )}

        {job.description && (
          <div className="mt-5">
            <div className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Description</div>
            <p className="whitespace-pre-wrap text-sm text-foreground/90">{job.description}</p>
          </div>
        )}
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Ranked candidates</h2>
          <Link to={`/screening?job=${id}`}><Button size="sm" className="bg-gradient-primary text-primary-foreground glow"><Sparkles className="mr-2 h-4 w-4" /> Run AI screening</Button></Link>
        </div>
        {matches.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-muted-foreground">No candidates matched yet. Run AI screening to rank applicants.</div>
        ) : (
          <div className="glass-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-3 text-left">Rank</th>
                  <th className="p-3 text-left">Candidate</th>
                  <th className="p-3 text-left">Score</th>
                  <th className="p-3 text-left">Match</th>
                  <th className="p-3 text-left">Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((m, i) => (
                  <tr key={m.id} className="border-t border-border/60 transition hover:bg-secondary/30">
                    <td className="p-3 font-mono text-muted-foreground">#{i + 1}</td>
                    <td className="p-3"><Link to={`/candidates/${m.candidate_id}`} className="font-medium hover:text-primary">{m.candidates?.full_name}</Link>
                      <div className="text-xs text-muted-foreground">{m.candidates?.email}</div></td>
                    <td className="p-3 font-display text-lg font-semibold text-primary">{m.score}</td>
                    <td className="p-3"><Badge variant="outline" className="capitalize">{m.match_level}</Badge></td>
                    <td className="p-3 text-xs">{m.final_recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
