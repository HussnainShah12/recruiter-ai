import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";

export default function JobForm() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [form, setForm] = useState<any>({
    title: "", department: "", location: "", employment_type: "full_time",
    salary_min: "", salary_max: "", experience_required: "",
    required_skills: [] as string[], description: "", status: "open",
  });

  useEffect(() => {
    if (!editing) return;
    (async () => {
      const { data } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
      if (data) setForm({ ...data, salary_min: data.salary_min ?? "", salary_max: data.salary_max ?? "" });
    })();
  }, [id]);

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !form.required_skills.includes(s)) {
      setForm({ ...form, required_skills: [...form.required_skills, s] });
    }
    setSkillInput("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      ...form,
      salary_min: form.salary_min === "" ? null : Number(form.salary_min),
      salary_max: form.salary_max === "" ? null : Number(form.salary_max),
      created_by: user!.id,
    };
    const { error } = editing
      ? await supabase.from("jobs").update(payload).eq("id", id)
      : await supabase.from("jobs").insert(payload);
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success(editing ? "Job updated" : "Job created");
    navigate("/jobs");
  };

  return (
    <AppLayout title={editing ? "Edit job" : "New job"} subtitle="Fill in role details — used for AI matching">
      <form onSubmit={submit} className="glass-card max-w-3xl space-y-5 p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2"><Label>Title *</Label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Senior Frontend Engineer" /></div>
          <div className="space-y-1.5"><Label>Department</Label>
            <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="Engineering" /></div>
          <div className="space-y-1.5"><Label>Location</Label>
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Remote · EU" /></div>
          <div className="space-y-1.5"><Label>Employment type</Label>
            <Select value={form.employment_type} onValueChange={(v) => setForm({ ...form, employment_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="full_time">Full-time</SelectItem>
                <SelectItem value="part_time">Part-time</SelectItem>
                <SelectItem value="contract">Contract</SelectItem>
                <SelectItem value="internship">Internship</SelectItem>
              </SelectContent>
            </Select></div>
          <div className="space-y-1.5"><Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select></div>
          <div className="space-y-1.5"><Label>Experience required</Label>
            <Input value={form.experience_required} onChange={(e) => setForm({ ...form, experience_required: e.target.value })} placeholder="3-5 years" /></div>
          <div className="space-y-1.5"><Label>Salary min (USD)</Label>
            <Input type="number" value={form.salary_min} onChange={(e) => setForm({ ...form, salary_min: e.target.value })} placeholder="80000" /></div>
          <div className="space-y-1.5"><Label>Salary max (USD)</Label>
            <Input type="number" value={form.salary_max} onChange={(e) => setForm({ ...form, salary_max: e.target.value })} placeholder="120000" /></div>
        </div>

        <div className="space-y-1.5">
          <Label>Required skills</Label>
          <div className="flex gap-2">
            <Input value={skillInput} onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
              placeholder="Type a skill and press Enter" />
            <Button type="button" variant="outline" onClick={addSkill}>Add</Button>
          </div>
          {form.required_skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {form.required_skills.map((s: string) => (
                <span key={s} className="flex items-center gap-1 rounded-md bg-primary/15 px-2 py-1 text-xs text-primary">
                  {s}
                  <button type="button" onClick={() => setForm({ ...form, required_skills: form.required_skills.filter((x: string) => x !== s) })}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label>Job description *</Label>
          <Textarea required rows={8} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Responsibilities, requirements, nice-to-haves..." />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading} className="bg-gradient-primary text-primary-foreground glow">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {editing ? "Save changes" : "Create job"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate("/jobs")}>Cancel</Button>
        </div>
      </form>
    </AppLayout>
  );
}
