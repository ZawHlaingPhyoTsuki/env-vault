import * as React from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { readText, writeText } from "@tauri-apps/plugin-clipboard-manager";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useCreateVariable, useDeleteVariable, useReorderVariables, useRevealVariable, useUpdateVariable, useVariables } from "@/hooks/use-variables";
import type { EnvironmentSummary, VariableRow } from "@/lib/types";
import { cn } from "@/lib/utils";

const KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

interface Props {
  projectId: string;
  environmentId: string;
  environmentName: string;
  environments: EnvironmentSummary[];
  onSelectEnvironment: (environmentId: string) => void;
}

export function VariableEditor({ projectId, environmentId, environmentName, environments, onSelectEnvironment }: Props) {
  const vars = useVariables(environmentId);
  const createVar = useCreateVariable(projectId);
  const updateVar = useUpdateVariable(environmentId);
  const deleteVar = useDeleteVariable(projectId, environmentId);
  const reorderVar = useReorderVariables(environmentId);
  const revealVar = useRevealVariable();

  const [revealed, setRevealed] = React.useState<Record<string, string>>({});
  const revealTimers = React.useRef<Record<string, number>>({});
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<{ key: string; value: string; comment: string }>({ key: "", value: "", comment: "" });
  const [adding, setAdding] = React.useState(false);
  const [addDraft, setAddDraft] = React.useState({ key: "", value: "", comment: "" });
  const [deleteTarget, setDeleteTarget] = React.useState<VariableRow | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    return () => {
      Object.values(revealTimers.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  React.useLayoutEffect(() => {
    if (!adding) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [adding]);

  React.useEffect(() => {
    setEditingId(null);
    setAdding(false);
    setRevealed({});
    Object.values(revealTimers.current).forEach((t) => window.clearTimeout(t));
    revealTimers.current = {};
  }, [environmentId]);

  const rows = vars.data ?? [];
  const maskValue = (row: VariableRow) => revealed[row.id] ?? row.masked_value;

  const scheduleRemask = (id: string) => {
    if (revealTimers.current[id]) window.clearTimeout(revealTimers.current[id]);
    revealTimers.current[id] = window.setTimeout(() => {
      setRevealed((s) => {
        const next = { ...s };
        delete next[id];
        return next;
      });
      delete revealTimers.current[id];
    }, 15000);
  };

  const toggleReveal = async (row: VariableRow) => {
    if (revealed[row.id]) {
      if (revealTimers.current[row.id]) window.clearTimeout(revealTimers.current[row.id]);
      delete revealTimers.current[row.id];
      setRevealed((s) => { const next = { ...s }; delete next[row.id]; return next; });
      return;
    }
    try {
      const res = await revealVar.mutateAsync(row.id);
      setRevealed((s) => ({ ...s, [row.id]: res.value }));
      scheduleRemask(row.id);
    } catch (e) { toast.error(String(e)); }
  };

  const copyValue = async (row: VariableRow) => {
    try {
      const value = revealed[row.id] ?? (await revealVar.mutateAsync(row.id)).value;
      await writeText(value);
      toast.success("Copied value");
      window.setTimeout(async () => {
        try {
          const current = await readText();
          if (current === value) await writeText("");
        } catch { /* ignore */ }
      }, 30000);
    } catch (e) { toast.error(String(e)); }
  };

  const startEdit = async (row: VariableRow) => {
    try {
      const value = revealed[row.id] ?? (await revealVar.mutateAsync(row.id)).value;
      setDraft({ key: row.key, value, comment: row.comment ?? "" });
      setEditingId(row.id);
    } catch (e) { toast.error(String(e)); }
  };

  const saveEdit = async (row: VariableRow) => {
    const key = draft.key.trim();
    if (!KEY_RE.test(key)) { toast.error("Key must match [A-Za-z_][A-Za-z0-9_]*"); return; }
    if (rows.some((r) => r.id !== row.id && r.key === key)) { toast.error("Duplicate key"); return; }
    try {
      await updateVar.mutateAsync({ id: row.id, key, value: draft.value, comment: draft.comment || null });
      setEditingId(null);
      toast.success("Variable updated");
    } catch (e) { toast.error(String(e)); }
  };

  const addVariable = async () => {
    const key = addDraft.key.trim();
    if (!KEY_RE.test(key)) { toast.error("Key must match [A-Za-z_][A-Za-z0-9_]*"); return; }
    if (rows.some((r) => r.key === key)) { toast.error("Duplicate key"); return; }
    try {
      await createVar.mutateAsync({ environmentId, key, value: addDraft.value, comment: addDraft.comment || null });
      setAddDraft({ key: "", value: "", comment: "" });
      setAdding(false);
      toast.success("Variable added");
    } catch (e) { toast.error(String(e)); }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= rows.length) return;
    const ordered = [...rows];
    const [item] = ordered.splice(index, 1);
    ordered.splice(next, 0, item);
    try { await reorderVar.mutateAsync(ordered.map((r) => r.id)); }
    catch (e) { toast.error(String(e)); }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-[60px] shrink-0 items-center justify-between gap-3 px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 min-w-0 items-stretch overflow-x-auto border border-border bg-secondary">
            {environments.map((env) => {
              const active = env.id === environmentId;
              return (
                <button
                  key={env.id}
                  type="button"
                  onClick={() => onSelectEnvironment(env.id)}
                  className={cn(
                    "relative shrink-0 border-l border-border px-4 font-mono text-[12px] transition-colors duration-150 first:border-l-0",
                    active
                      ? "bg-accent text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-ring"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {env.name}
                </button>
              );
            })}
            {environments.length === 0 && (
              <span className="flex items-center px-4 font-mono text-[12px] text-muted-foreground">{environmentName}</span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70 sm:inline">
            {rows.length} {rows.length === 1 ? "variable" : "variables"}
          </span>
          <Button
            variant="secondary"
            size="sm"
            className="h-9 border-border bg-secondary px-3.5 text-[12px] font-medium"
            onClick={() => setAdding(true)}
          >
            <Plus size={15} strokeWidth={1.5} /> Add variable
          </Button>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto px-8 pb-8 pt-[30px]">
        {!vars.isLoading && rows.length === 0 && !adding ? (
          <div className="flex justify-center">
            <div className="w-full max-w-md border border-border bg-card p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-[12px] border border-border bg-accent text-ring">
                <KeyRound size={24} strokeWidth={1.5} />
              </div>
              <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">Environment</p>
              <h3 className="mt-1.5 text-[16px] font-semibold tracking-tight text-foreground">No variables yet</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">Add variables manually or import a .env file into this environment.</p>
              <Button className="mt-5 h-9 w-full" variant="secondary" size="sm" onClick={() => setAdding(true)}>
                <Plus size={15} strokeWidth={1.5} /> Add variable
              </Button>
            </div>
          </div>
        ) : (
          <div className="border border-border bg-card">
            {rows.map((row, index) => {
              const editing = editingId === row.id;
              const isRevealed = !!revealed[row.id];
              if (editing) {
                return (
                  <div key={row.id} className="border-b border-border bg-accent/30 px-5 py-3 last:border-b-0">
                    <div className="grid gap-2 md:grid-cols-[1fr_1.5fr_1fr_auto]">
                      <Input autoFocus className="font-mono text-[12px]" value={draft.key} onChange={(e) => setDraft((d) => ({ ...d, key: e.target.value }))} placeholder="KEY_NAME" />
                      <Input className="font-mono text-[12px]" value={draft.value} onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))} placeholder="value" />
                      <Input className="text-[12px]" value={draft.comment} onChange={(e) => setDraft((d) => ({ ...d, comment: e.target.value }))} placeholder="Comment (optional)" />
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="primary" className="h-9" onClick={() => void saveEdit(row)} disabled={updateVar.isPending}>Save</Button>
                        <Button size="sm" variant="secondary" className="h-9" onClick={() => setEditingId(null)}>Cancel</Button>
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={row.id}
                  className={cn(
                    "flex items-center gap-3.5 border-b border-border px-5 py-3.5 transition-colors duration-150 last:border-b-0",
                    isRevealed ? "bg-accent/40" : "hover:bg-accent/20",
                  )}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-border bg-accent text-ring">
                    <KeyRound size={20} strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-baseline gap-2.5">
                      <span className="truncate font-mono text-[13px] font-semibold text-foreground">{row.key}</span>
                      <span className="truncate text-[12px] text-muted-foreground">{row.comment || "No comment"}</span>
                    </div>
                    <div className="mt-1 flex min-w-0 items-center gap-2 text-[12px]">
                      <span className="shrink-0 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">Value</span>
                      <span className={cn("truncate font-mono", isRevealed ? "text-ring" : "text-muted-foreground")}>{maskValue(row)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleReveal(row)}
                    className="flex h-9 shrink-0 items-center gap-1.5 border border-input bg-card px-3 text-[12px] font-semibold text-foreground transition-colors duration-150 hover:bg-accent"
                  >
                    {isRevealed ? <EyeOff size={14} strokeWidth={1.5} /> : <Eye size={14} strokeWidth={1.5} />}
                    <span>{isRevealed ? "Hide" : "Reveal"}</span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <RowActionButton label="Copy value" onClick={() => void copyValue(row)}><Copy size={14} strokeWidth={1.5} /></RowActionButton>
                    <RowActionButton label="Edit variable" onClick={() => void startEdit(row)}><Pencil size={14} strokeWidth={1.5} /></RowActionButton>
                    <RowActionButton label="Delete variable" destructive onClick={() => setDeleteTarget(row)}><Trash2 size={14} strokeWidth={1.5} /></RowActionButton>
                  </div>
                  <div className="flex shrink-0 flex-col">
                    <button
                      type="button"
                      aria-label="Move up"
                      title="Move up"
                      onClick={() => void move(index, -1)}
                      disabled={index === 0}
                      className="inline-flex h-6 w-6 items-center justify-center text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
                    >
                      <ArrowUp size={13} strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      aria-label="Move down"
                      title="Move down"
                      onClick={() => void move(index, 1)}
                      disabled={index === rows.length - 1}
                      className="inline-flex h-6 w-6 items-center justify-center text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
                    >
                      <ArrowDown size={13} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              );
            })}

            {adding && (
              <div className="border-b border-border bg-accent/30 px-5 py-3 last:border-b-0">
                <div className="grid gap-2 md:grid-cols-[1fr_1.5fr_1fr_auto]">
                  <Input autoFocus className="font-mono text-[12px]" value={addDraft.key} onChange={(e) => setAddDraft((d) => ({ ...d, key: e.target.value }))} placeholder="KEY_NAME" />
                  <Input className="font-mono text-[12px]" value={addDraft.value} onChange={(e) => setAddDraft((d) => ({ ...d, value: e.target.value }))} placeholder="value" />
                  <Input className="text-[12px]" value={addDraft.comment} onChange={(e) => setAddDraft((d) => ({ ...d, comment: e.target.value }))} placeholder="Comment (optional)" />
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="primary" className="h-9" onClick={() => void addVariable()} disabled={createVar.isPending}>Add</Button>
                    <Button size="sm" variant="secondary" className="h-9" onClick={() => setAdding(false)}>Cancel</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete variable"
        description={deleteTarget ? `Delete "${deleteTarget.key}"? This cannot be undone.` : ""}
        confirmLabel="Delete"
        destructive
        loading={deleteVar.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try { await deleteVar.mutateAsync(deleteTarget.id); setDeleteTarget(null); toast.success("Variable deleted"); }
          catch (e) { toast.error(String(e)); }
        }}
      />
    </div>
  );
}

function RowActionButton({ label, onClick, children, destructive }: { label: string; onClick: () => void; children: React.ReactNode; destructive?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center border border-input bg-card text-muted-foreground transition-colors duration-150",
        destructive ? "hover:bg-destructive/15 hover:text-destructive" : "hover:bg-accent hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
