import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Briefcase, Users, Sparkles, Calendar, Kanban, LogOut, Bot } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/jobs", icon: Briefcase, label: "Jobs" },
  { to: "/candidates", icon: Users, label: "Candidates" },
  { to: "/screening", icon: Sparkles, label: "AI Screening" },
  { to: "/pipeline", icon: Kanban, label: "Pipeline" },
  { to: "/interviews", icon: Calendar, label: "Interviews" },
];

export const Sidebar = () => {
  const { user, signOut } = useAuth();
  const location = useLocation();

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary glow">
          <Bot className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
        </div>
        <div>
          <div className="font-display text-base font-semibold tracking-tight text-sidebar-foreground">Recruit<span className="text-primary">.ai</span></div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Hiring OS</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {nav.map(({ to, icon: Icon, label }) => {
          const active = location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-card"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4 transition-colors", active && "text-primary")} />
              {label}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary glow" />}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="mb-2 flex items-center gap-3 rounded-lg bg-sidebar-accent/40 p-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-primary text-xs font-bold text-primary-foreground">
            {user?.email?.[0]?.toUpperCase() ?? "U"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-sidebar-foreground">{user?.email}</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Recruiter</div>
          </div>
        </div>
        <button
          onClick={signOut}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </aside>
  );
};
