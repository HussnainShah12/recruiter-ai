import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion } from "framer-motion";

const stages = [
  { key: "new", label: "New", color: "border-info/40" },
  { key: "screening", label: "Screening", color: "border-warning/40" },
  { key: "interview", label: "Interview", color: "border-primary/40" },
  { key: "offer", label: "Offer", color: "border-accent/40" },
  { key: "hired", label: "Hired", color: "border-success/40" },
  { key: "rejected", label: "Rejected", color: "border-destructive/40" },
];

export default function Pipeline() {
  const [items, setItems] = useState<any[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const load = async () => {
    const { data } = await supabase.from("candidates").select("*").order("created_at", { ascending: false });
    setItems(data ?? []);
  };
  useEffect(() => { load(); }, []);

  const onDrop = async (status: string) => {
    if (!draggingId) return;
    const item = items.find((i) => i.id === draggingId);
    if (!item || item.status === status) { setDraggingId(null); return; }
    setItems((prev) => prev.map((i) => i.id === draggingId ? { ...i, status } : i));
    setDraggingId(null);
    const { error } = await supabase.from("candidates").update({ status: status as any }).eq("id", draggingId);
    if (error) { toast.error(error.message); load(); }
    else toast.success(`Moved to ${status}`);
  };

  return (
    <AppLayout title="Pipeline" subtitle="Drag candidates across stages — updates in real time">
      <div className="-mx-4 overflow-x-auto px-4 pb-4 scrollbar-thin">
        <div className="flex min-w-max gap-4">
          {stages.map((s) => {
            const stageItems = items.filter((i) => i.status === s.key);
            return (
              <div
                key={s.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onDrop(s.key)}
                className={`w-72 shrink-0 rounded-xl border-t-2 ${s.color} bg-card/40 backdrop-blur p-3`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</div>
                    <div className="font-display text-xl font-semibold">{stageItems.length}</div>
                  </div>
                </div>
                <div className="space-y-2 min-h-[200px]">
                  {stageItems.map((c) => (
                    <motion.div
                      key={c.id}
                      layout
                      draggable
                      onDragStart={() => setDraggingId(c.id)}
                      onDragEnd={() => setDraggingId(null)}
                      className={`cursor-grab rounded-lg border border-border/60 bg-card p-3 shadow-card transition active:cursor-grabbing ${draggingId === c.id ? "opacity-40" : "hover:border-primary/40"}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-primary text-[10px] font-bold text-primary-foreground">
                          {c.full_name?.[0]}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{c.full_name}</div>
                          <div className="truncate text-[10px] text-muted-foreground">{c.email}</div>
                        </div>
                      </div>
                      {c.skills?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {c.skills.slice(0, 3).map((s: string) => <span key={s} className="rounded bg-secondary px-1.5 py-0.5 text-[10px]">{s}</span>)}
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
