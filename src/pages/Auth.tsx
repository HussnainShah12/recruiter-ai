import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Bot, Sparkles, Loader2, Briefcase, UserSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

type SignupRole = "recruiter" | "candidate";

export default function Auth() {
  const { user, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<SignupRole>("recruiter");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (!authLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/dashboard`, data: { full_name: fullName, role } },
        });
        if (error) throw error;
        toast.success("Account created — welcome aboard.");
        navigate("/dashboard");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate("/dashboard");
      }
    } catch (err: any) {
      toast.error(err.message ?? "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-4">
      <div className="pointer-events-none absolute inset-0 bg-gradient-mesh opacity-100" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-glow blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="relative grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-border/60 bg-card/40 backdrop-blur-xl shadow-card md:grid-cols-2"
      >
        <div className="hidden flex-col justify-between border-r border-border/60 bg-gradient-card p-10 md:flex">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-primary glow">
              <Bot className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="font-display text-xl font-semibold">Recruit<span className="text-primary">.ai</span></span>
          </div>
          <div className="space-y-6">
            <h2 className="font-display text-3xl font-semibold leading-tight">
              Hire — and get hired — <span className="gradient-text">10× faster</span> with AI.
            </h2>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                "Recruiters: AI ranks every CV against your job at once",
                "Candidates: apply to jobs with one click using your CV",
                "Auto-generated strengths, gaps & interview prep",
                "Pipeline + interview scheduling built-in",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="text-xs text-muted-foreground">© Recruit.ai 2026 · AI Recruitment OS</div>
        </div>

        <div className="flex flex-col justify-center p-8 md:p-12">
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signin" ? "Sign in to continue" : role === "recruiter" ? "Start screening candidates with AI" : "Find jobs and apply with one click"}
          </p>

          {mode === "signup" && (
            <div className="mt-6 grid grid-cols-2 gap-2">
              {([
                { v: "recruiter", icon: UserSearch, label: "I'm hiring", sub: "Recruiter / HR" },
                { v: "candidate", icon: Briefcase, label: "I'm job hunting", sub: "Candidate" },
              ] as const).map((o) => (
                <button key={o.v} type="button" onClick={() => setRole(o.v)}
                  className={cn(
                    "rounded-xl border p-3 text-left transition",
                    role === o.v ? "border-primary bg-primary/10" : "border-border/60 hover:border-border"
                  )}>
                  <o.icon className={cn("h-5 w-5 mb-1.5", role === o.v ? "text-primary" : "text-muted-foreground")} />
                  <div className="text-sm font-medium">{o.label}</div>
                  <div className="text-[11px] text-muted-foreground">{o.sub}</div>
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Smith" required />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-gradient-primary text-primary-foreground hover:opacity-90 glow">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signin" ? "Don't have an account? " : "Already have an account? "}
            <button type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="font-medium text-primary hover:underline">
              {mode === "signin" ? "Sign up" : "Sign in"}
            </button>
          </p>
          <div className="mt-6 text-center">
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">← Back to home</Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
