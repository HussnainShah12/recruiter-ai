import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Briefcase, Users, Calendar, Sparkles, TrendingUp, ArrowUpRight } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, AreaChart, Area, CartesianGrid } from "recharts";

const Stat = ({ icon: Icon, label, value, hint, delay = 0 }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
    className="glass-card p-5 transition-all hover:border-primary/40"
  >
    <div className="flex items-center justify-between">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      {hint && <span className="flex items-center gap-1 text-xs text-success"><TrendingUp className="h-3 w-3" />{hint}</span>}
    </div>
    <div className="mt-4 font-display text-3xl font-semibold">{value}</div>
    <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
  </motion.div>
);

export default function Dashboard() {
  const [stats, setStats] = useState({ jobs: 0, candidates: 0, interviews: 0, avgScore: 0 });
  const [topMatches, setTopMatches] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const [{ count: jobs }, { count: candidates }, { count: interviews }, { data: matches }] = await Promise.all([
        supabase.from("jobs").select("*", { count: "exact", head: true }),
        supabase.from("candidates").select("*", { count: "exact", head: true }),
        supabase.from("interviews").select("*", { count: "exact", head: true }),
        supabase.from("candidate_job_matches").select("score, candidate_id, job_id, match_level, final_recommendation, candidates(full_name, email), jobs(title)").order("score", { ascending: false }).limit(5),
      ]);
      const avg = matches && matches.length ? Math.round(matches.reduce((a: number, m: any) => a + (m.score ?? 0), 0) / matches.length) : 0;
      setStats({ jobs: jobs ?? 0, candidates: candidates ?? 0, interviews: interviews ?? 0, avgScore: avg });
      setTopMatches(matches ?? []);

      // Build "candidates added per month" chart from candidates table
      const { data: cands } = await supabase.from("candidates").select("created_at").order("created_at", { ascending: true });
      const buckets: Record<string, number> = {};
      const months = Array.from({ length: 6 }).map((_, i) => {
        const d = new Date(); d.setMonth(d.getMonth() - (5 - i));
        const k = d.toLocaleString("en", { month: "short" });
        buckets[k] = 0; return k;
      });
      cands?.forEach((c: any) => {
        const d = new Date(c.created_at);
        const k = d.toLocaleString("en", { month: "short" });
        if (k in buckets) buckets[k] += 1;
      });
      setChartData(months.map((m) => ({ month: m, candidates: buckets[m] })));
    })();
  }, []);

  return (
    <AppLayout title="Dashboard" subtitle="Your hiring pipeline at a glance">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat icon={Briefcase} label="Open jobs" value={stats.jobs} hint="+12%" delay={0} />
        <Stat icon={Users} label="Candidates" value={stats.candidates} hint="+24%" delay={0.05} />
        <Stat icon={Calendar} label="Interviews" value={stats.interviews} hint="+8%" delay={0.1} />
        <Stat icon={Sparkles} label="Avg AI score" value={`${stats.avgScore}%`} hint="+5%" delay={0.15} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold">Hiring activity</h3>
              <p className="text-xs text-muted-foreground">Candidates added in the last 6 months</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Area type="monotone" dataKey="candidates" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#g1)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-display text-lg font-semibold">Top AI matches</h3>
          <p className="text-xs text-muted-foreground">Highest scored across all jobs</p>
          <div className="mt-4 space-y-3">
            {topMatches.length === 0 && <p className="text-sm text-muted-foreground">No matches yet — run AI screening from the Screening page.</p>}
            {topMatches.map((m: any) => (
              <div key={`${m.candidate_id}-${m.job_id}`} className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-primary text-xs font-bold text-primary-foreground">
                  {m.candidates?.full_name?.[0] ?? "?"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{m.candidates?.full_name}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.jobs?.title}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-lg font-semibold text-primary">{m.score}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.match_level}</div>
                </div>
              </div>
            ))}
          </div>
          <Link to="/screening" className="mt-4 flex items-center justify-center gap-1 text-xs text-primary hover:underline">
            View all <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
