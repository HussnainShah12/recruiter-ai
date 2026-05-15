import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Calendar, Video, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusColor: Record<string, string> = {
  scheduled: "bg-info/15 text-info",
  completed: "bg-primary/15 text-primary",
  cancelled: "bg-muted text-muted-foreground",
  selected: "bg-success/15 text-success",
  rejected: "bg-destructive/15 text-destructive",
};

export default function Interviews() {
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [jobs, setJobs] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ candidate_id: "", job_id: "", interview_date: "", interviewer_name: "", meeting_link: "", notes: "" });

  const load = async () => {
    const { data } = await supabase.from("interviews")
      .select("*, candidates(full_name, email), jobs(title)")
      .order("interview_date", { ascending: true });
    setList(data ?? []);
  };
  useEffect(() => {
    load();
    supabase.from("jobs").select("id, title").then(({ data }) => setJobs(data ?? []));
    supabase.from("candidates").select("id, full_name").then(({ data }) => setCandidates(data ?? []));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("interviews").insert({ ...form, created_by: user!.id });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Interview scheduled");
    setOpen(false);
    setForm({ candidate_id: "", job_id: "", interview_date: "", interviewer_name: "", meeting_link: "", notes: "" });
    load();
  };

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("interviews").update({ status: status as any }).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  return (
    <AppLayout
      title="Interviews"
      subtitle={`${list.length} scheduled`}
      action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary text-primary-foreground glow"><Plus className="mr-2 h-4 w-4" /> Schedule</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Schedule interview</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div><Label>Candidate</Label>
                <Select value={form.candidate_id} onValueChange={(v) => setForm({ ...form, candidate_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
                  <SelectContent>{candidates.map((c) => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}</SelectContent>
                </Select></div>
              <div><Label>Job</Label>
                <Select value={form.job_id} onValueChange={(v) => setForm({ ...form, job_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select job" /></SelectTrigger>
                  <SelectContent>{jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}</SelectContent>
                </Select></div>
              <div><Label>Date & time</Label>
                <Input required type="datetime-local" value={form.interview_date} onChange={(e) => setForm({ ...form, interview_date: e.target.value })} /></div>
              <div><Label>Interviewer</Label>
                <Input value={form.interviewer_name} onChange={(e) => setForm({ ...form, interviewer_name: e.target.value })} placeholder="John Smith" /></div>
              <div><Label>Meeting link</Label>
                <Input value={form.meeting_link} onChange={(e) => setForm({ ...form, meeting_link: e.target.value })} placeholder="https://meet.google.com/..." /></div>
              <div><Label>Notes</Label>
                <Textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <Button type="submit" disabled={saving || !form.candidate_id || !form.job_id} className="w-full bg-gradient-primary text-primary-foreground glow">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Schedule
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      }
    >
      {list.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Calendar className="mx-auto h-10 w-10 text-muted-foreground" />
          <h3 className="mt-4 font-display text-lg">No interviews scheduled</h3>
          <p className="mt-1 text-sm text-muted-foreground">Schedule your first interview above.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((iv) => (
            <div key={iv.id} className="glass-card flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/15 text-primary">
                <span className="text-[10px] uppercase">{new Date(iv.interview_date).toLocaleString("en", { month: "short" })}</span>
                <span className="font-display text-lg font-semibold leading-none">{new Date(iv.interview_date).getDate()}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{iv.candidates?.full_name}</div>
                <div className="text-xs text-muted-foreground">{iv.jobs?.title} · {new Date(iv.interview_date).toLocaleString()}</div>
                {iv.interviewer_name && <div className="mt-1 text-xs text-muted-foreground">with {iv.interviewer_name}</div>}
              </div>
              {iv.meeting_link && (
                <a href={iv.meeting_link} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline">
                  <Video className="h-3.5 w-3.5" /> Join
                </a>
              )}
              <Select value={iv.status} onValueChange={(v) => updateStatus(iv.id, v)}>
                <SelectTrigger className={`w-36 ${statusColor[iv.status]}`}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="selected">Selected</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
