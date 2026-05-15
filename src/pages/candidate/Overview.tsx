import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CandidateLayout } from "@/components/CandidateLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Briefcase, FileText, User, ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function CandidateOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ jobs: 0, applications: 0, hasCv: false });
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const [{ count: jobs }, { data: apps }, { data: cand }] = await Promise.all([
        supabase.from("jobs").select("*", { count: "exact", head: true }).eq("status", "open"),
        supabase.from("applications").select("*, jobs(title, location, employment_type)").eq("applicant_user_id", user.id).order("created_at", { ascending: false }).limit(5),
        supabase.from("candidates").select("resume_path").eq("created_by", user.id).maybeSingle(),
      ]);
      setStats({ jobs: jobs ?? 0, applications: apps?.length ?? 0, hasCv: !!cand?.resume_path });
      setRecent(apps ?? []);
    })();
  }, [user]);

  const cards = [
    { icon: Briefcase, label: "Open jobs", value: stats.jobs, to: "/candidate/jobs", cta: "Browse" },
    { icon: FileText, label: "My applications", value: stats.applications, to: "/candidate/applications", cta: "View" },
    { icon: User, label: "Profile & CV", value: stats.hasCv ? "Ready" : "Setup", to: "/candidate/profile", cta: "Edit" },
  ];

  return (
    <CandidateLayout title={`Welcome, ${user?.email?.split("@")[0]}`} subtitle="Your job-hunting workspace">
      {!stats.hasCv && (
        <div className="glass-card mb-6 flex items-center justify-between gap-4 border-warning/40 p-4">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-warning" />
            <div>
              <div className="font-medium">Complete your profile</div>
              <div className="text-xs text-muted-foreground">Upload your CV so AI can match you to roles instantly.</div>
            </div>
          </div>
          <Link to="/candidate/profile" className="text-sm text-primary hover:underline">Upload CV →</Link>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass-card p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><c.icon className="h-5 w-5" /></div>
              <Link to={c.to} className="text-xs text-primary hover:underline inline-flex items-center gap-1">{c.cta}<ArrowRight className="h-3 w-3" /></Link>
            </div>
            <div className="mt-4 font-display text-3xl font-semibold">{c.value}</div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">{c.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="mt-8">
        <h2 className="mb-3 font-display text-xl font-semibold">Recent applications</h2>
        {recent.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-muted-foreground">
            You haven't applied to any jobs yet. <Link to="/candidate/jobs" className="text-primary hover:underline">Browse open roles →</Link>
          </div>
        ) : (
          <div className="glass-card divide-y divide-border/60">
            {recent.map((a) => (
              <div key={a.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="font-medium">{a.jobs?.title}</div>
                  <div className="text-xs text-muted-foreground">{a.jobs?.location || "Remote"} · {a.jobs?.employment_type?.replace("_", " ")}</div>
                </div>
                <span className="rounded-md bg-primary/15 px-2 py-0.5 text-xs capitalize text-primary">{a.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
