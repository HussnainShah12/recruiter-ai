import { ReactNode } from "react";
import { CandidateSidebar } from "./CandidateSidebar";

export const CandidateLayout = ({ children, title, subtitle, action }: { children: ReactNode; title?: string; subtitle?: string; action?: ReactNode }) => {
  return (
    <div className="flex min-h-screen bg-background">
      <CandidateSidebar />
      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
          {(title || action) && (
            <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                {title && <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>}
                {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
              </div>
              {action}
            </header>
          )}
          {children}
        </div>
      </main>
    </div>
  );
};
