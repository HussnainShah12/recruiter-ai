import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Bot, Sparkles, Zap, Users, Calendar, Kanban, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const features = [
  { icon: Sparkles, title: "AI Resume Screening", desc: "ATS scoring, skill matching, strengths & gaps — generated for every applicant." },
  { icon: Zap, title: "Auto-Ranking", desc: "Rank every candidate against a job description. Top picks surfaced instantly." },
  { icon: Users, title: "Candidate CRM", desc: "Centralized profiles, resume previews, and full activity timelines." },
  { icon: Kanban, title: "Visual Pipeline", desc: "Drag-and-drop stages from new applicant to hired with zero friction." },
  { icon: Calendar, title: "Interview Scheduling", desc: "Schedule, track and document interviews with one shared source of truth." },
  { icon: Bot, title: "AI Recruiter Notes", desc: "Generated summaries, red flags and tailored interview questions." },
];

export default function Index() {
  const { user } = useAuth();
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-gradient-mesh" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-[600px] w-[1000px] -translate-x-1/2 rounded-full bg-gradient-glow blur-3xl" />

      {/* Nav */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary glow">
            <Bot className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="font-display text-lg font-semibold">Recruit<span className="text-primary">.ai</span></span>
        </div>
        <Link to={user ? "/dashboard" : "/auth"}>
          <Button variant="ghost" className="text-sm">{user ? "Open dashboard" : "Sign in"}</Button>
        </Link>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-5xl px-6 pb-16 pt-12 text-center md:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur"
        >
          <span className="flex h-1.5 w-1.5 rounded-full bg-primary glow" />
          The AI hiring OS for modern teams
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05 }}
          className="mt-6 font-display text-4xl font-semibold leading-tight tracking-tight md:text-6xl"
        >
          Hire the right people, <br className="hidden md:block" />
          <span className="gradient-text">10× faster with AI</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.15 }}
          className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground md:text-lg"
        >
          Recruit.ai screens resumes, ranks candidates against your jobs, schedules interviews, and explains every decision — so your recruiters spend their time on people, not paperwork.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Link to={user ? "/dashboard" : "/auth"}>
            <Button size="lg" className="bg-gradient-primary text-primary-foreground hover:opacity-90 glow">
              {user ? "Go to dashboard" : "Start hiring with AI"} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <Link to="/auth">
            <Button size="lg" variant="outline">View live demo</Button>
          </Link>
        </motion.div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          {["No credit card", "AI screening included", "GDPR-ready"].map((t) => (
            <span key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-primary" /> {t}</span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.05 }}
              className="glass-card group p-6 transition-all hover:border-primary/40 hover:shadow-elegant"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="relative z-10 border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        © 2026 Recruit.ai
      </footer>
    </div>
  );
}
