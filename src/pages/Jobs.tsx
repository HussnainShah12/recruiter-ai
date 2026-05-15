import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Search, Briefcase, MapPin, Clock, MoreHorizontal, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  open: "bg-success/15 text-success border-success/30",
  closed: "bg-muted text-muted-foreground border-border",
  draft: "bg-warning/15 text-warning border-warning/30",
};

export default function Jobs() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("jobs").select("*").order("created_at", { ascending: false });
    setJobs(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const remove = async (id: string) => {
    if (!confirm("Delete this job? This will also remove its AI matches.")) return;
    const { error } = await supabase.from("jobs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Job deleted");
    load();
  };

  const filtered = jobs.filter((j) =>
    [j.title, j.department, j.location].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout
      title="Jobs"
      subtitle={`${jobs.length} role${jobs.length === 1 ? "" : "s"} in your workspace`}
      action={
        <Link to="/jobs/new">
          <Button className="bg-gradient-primary text-primary-foreground hover:opacity-90 glow"><Plus className="mr-2 h-4 w-4" /> New job</Button>
        </Link>
      }
    >
      <div className="mb-4 flex gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search jobs by title, department or location" className="pl-9" />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="glass-card h-44 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center p-12 text-center">
          <Briefcase className="h-10 w-10 text-muted-foreground" />
          <h3 className="mt-4 font-display text-lg">No jobs yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">Create your first role to start matching candidates.</p>
          <Link to="/jobs/new" className="mt-4">
            <Button><Plus className="mr-2 h-4 w-4" /> New job</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((j, i) => (
            <motion.div
              key={j.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="glass-card group relative p-5 transition-all hover:border-primary/40 hover:shadow-elegant"
            >
              <div className="flex items-start justify-between">
                <Badge variant="outline" className={statusColors[j.status]}>{j.status}</Badge>
                <button onClick={() => remove(j.id)} className="rounded-md p-1 text-muted-foreground opacity-0 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <Link to={`/jobs/${j.id}`} className="mt-3 block">
                <h3 className="font-display text-lg font-semibold group-hover:text-primary">{j.title}</h3>
                <p className="text-xs text-muted-foreground">{j.department || "—"}</p>
              </Link>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
                {j.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{j.location}</span>}
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{j.employment_type?.replace("_", " ")}</span>
              </div>
              {j.required_skills?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {j.required_skills.slice(0, 4).map((s: string) => (
                    <span key={s} className="rounded-md bg-secondary px-2 py-0.5 text-xs">{s}</span>
                  ))}
                  {j.required_skills.length > 4 && <span className="text-xs text-muted-foreground">+{j.required_skills.length - 4}</span>}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
