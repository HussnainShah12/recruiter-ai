import { useEffect, useState } from "react";
import { CandidateLayout } from "@/components/CandidateLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { FileText } from "lucide-react";

const statusColor: Record<string, string> = {
  submitted: "bg-info/15 text-info",
  reviewing: "bg-warning/15 text-warning",
  interview: "bg-primary/15 text-primary",
  offer: "bg-accent/20 text-accent",
  hired: "bg-success/15 text-success",
  rejected: "bg-destructive/15 text-destructive",
};

export default function CandidateApplications() {
  const { user } = useAuth();
  const [apps, setApps] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("applications")
        .select("*, jobs(title, department, location, employment_type)")
        .eq("applicant_user_id", user.id).order("created_at", { ascending: false });
      setApps(data ?? []);
    })();
  }, [user]);

  return (
    <CandidateLayout title="My Applications" subtitle={`${apps.length} application${apps.length === 1 ? "" : "s"} sent`}>
      {apps.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-muted-foreground" />
          <h3 className="mt-4 font-display text-lg">No applications yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">Browse jobs and apply with one click.</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3 text-left">Job</th>
                <th className="p-3 text-left">Department</th>
                <th className="p-3 text-left">Location</th>
                <th className="p-3 text-left">Applied</th>
                <th className="p-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id} className="border-t border-border/60">
                  <td className="p-3 font-medium">{a.jobs?.title}</td>
                  <td className="p-3 text-muted-foreground">{a.jobs?.department || "—"}</td>
                  <td className="p-3 text-muted-foreground">{a.jobs?.location || "—"}</td>
                  <td className="p-3 text-muted-foreground">{new Date(a.created_at).toLocaleDateString()}</td>
                  <td className="p-3"><span className={`rounded-md px-2 py-0.5 text-xs capitalize ${statusColor[a.status] ?? "bg-secondary"}`}>{a.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </CandidateLayout>
  );
}
