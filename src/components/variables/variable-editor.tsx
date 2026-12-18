import * as React from "react";
import { ArrowDown, ArrowUp, Check, Copy, Eye, EyeOff, KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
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
  const draftRef = React.useRef(draft);
  draftRef.current = draft;
  const [adding, setAdding] = React.useState(false);
  const [addDraft, setAddDraft] = React.useState({ key: "", value: "", comment: "" });
  const [deleteTarget, setDeleteTarget] = React.useState<VariableRow | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const copyTimer = React.useRef<number | null>(null);
  const [filter, setFilter] = React.useState("");
  const [selectedRowId, setSelectedRowId] = React.useState<string | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const filterRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    return () => {
      Object.values(revealTimers.current).forEach((t) => window.clearTimeout(t));
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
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
    setFilter("");
    setSelectedRowId(null);
    Object.values(revealTimers.current).forEach((t) => window.clearTimeout(t));
    revealTimers.current = {};
  }, [environmentId]);

  const rows = vars.data ?? [];
  const visibleRows = React.useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.key.toLowerCase().includes(q) || (r.comment ?? "").toLowerCase().includes(q));
  }, [rows, filter]);
  const maskValue = (row: VariableRow) => revealed[row.id] ?? row.masked_value;

  React.useEffect(() => {
    if (selectedRowId && !visibleRows.some((r) => r.id === selectedRowId)) setSelectedRowId(null);
  }, [visibleRows, selectedRowId]);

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
      setCopiedId(row.id);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedId((id) => (id === row.id ? null : id)), 1500);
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
    const d = draftRef.current;
    const key = d.key.trim();
    if (!KEY_RE.test(key)) { toast.error("Key must match [A-Za-z_][A-Za-z0-9_]*"); return; }
    if (rows.some((r) => r.id !== row.id && r.key === key)) { toast.error("Duplicate key"); return; }
    try {
      await updateVar.mutateAsync({ id: row.id, key, value: d.value, comment: d.comment || null });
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

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement | null)?.isContentEditable;
      const key = e.key.toLowerCase();

      if ((e.metaKey || e.ctrlKey) && key === "f") {
        e.preventDefault();
        filterRef.current?.focus();
        filterRef.current?.select();
        return;
      }

      if (editingId) {
        if (key === "escape") { e.preventDefault(); setEditingId(null); return; }
        if ((e.metaKey || e.ctrlKey) && key === "s") {
          e.preventDefault();
          const row = rows.find((r) => r.id === editingId);
          if (row) void saveEdit(row);
        }
        if (key === "enter") {
          e.preventDefault();
          const row = rows.find((r) => r.id === editingId);
          if (row) void saveEdit(row);
        }
        return;
      }

      if (typing && key === "escape") {
        (e.target as HTMLElement | null)?.blur?.();
        if (filter) setFilter("");
        return;
      }
      if (typing || adding) return;

      if (key === "escape") {
        if (filter || selectedRowId) { e.preventDefault(); setSelectedRowId(null); setFilter(""); }
        return;
      }
      if (key === "arrowdown" || key === "arrowup") {
        e.preventDefault();
        if (visibleRows.length === 0) return;
        const idx = selectedRowId ? visibleRows.findIndex((r) => r.id === selectedRowId) : -1;
        if (e.altKey && selectedRowId) {
          const rowIndex = rows.findIndex((r) => r.id === selectedRowId);
          if (rowIndex >= 0) void move(rowIndex, key === "arrowup" ? -1 : 1);
          return;
        }
        const nextIdx = key === "arrowdown"
          ? Math.min(idx + 1, visibleRows.length - 1)
          : Math.max(idx <= 0 ? 0 : idx - 1, 0);
        setSelectedRowId(visibleRows[nextIdx]?.id ?? null);
        return;
      }
      if (key === "enter" && selectedRowId) {
        const row = rows.find((r) => r.id === selectedRowId);
        if (row) { e.preventDefault(); void startEdit(row); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, visibleRows, selectedRowId, editingId, adding, filter]);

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
                    "relative inline-flex h-full shrink-0 items-center border-l border-border px-4 font-mono text-[12px] transition-colors duration-150 first:border-l-0",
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
          <Input
            ref={filterRef}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter keys..."
            className="h-9 w-[180px] font-mono text-[12px]"
            aria-label="Filter variables"
          />
          <span className="hidden text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70 sm:inline">
            {visibleRows.length}{filter ? `/${rows.length}` : ""} {visibleRows.length === 1 ? "variable" : "variables"}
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

      <div className="min-h-0 flex-1 px-8 pb-8 pt-[30px]">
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
          <div ref={scrollRef} className="max-h-full overflow-y-auto overflow-x-hidden border border-border bg-card">
            <table className="w-full table-fixed border-collapse text-[13px]">
              <thead className="sticky top-0 z-10 bg-secondary after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border">
                <tr className="text-left">
                  <th className="w-[22%] bg-secondary px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/80">Key</th>
                  <th className="w-[32%] bg-secondary px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/80">Value</th>
                  <th className="bg-secondary px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/80">Comment</th>
                  <th className="w-[244px] bg-secondary px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/80">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const index = rows.findIndex((r) => r.id === row.id);
                  const editing = editingId === row.id;
                  const isRevealed = !!revealed[row.id];
                  const selected = selectedRowId === row.id;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedRowId(row.id)}
                      className={cn(
                        "border-b border-border align-middle transition-colors duration-150 last:border-b-0",
                        editing ? "bg-accent/40" : selected ? "bg-accent/30" : "hover:bg-accent/20",
                      )}
                    >
                      <td className="px-4 py-2.5 font-mono text-[12px] text-foreground">
                        {editing ? (
                          <Input autoFocus value={draft.key} onChange={(e) => setDraft((d) => ({ ...d, key: e.target.value }))} placeholder="KEY_NAME" className="h-9 font-mono text-[12px]" />
                        ) : (
                          <span className="block truncate" title={row.key}>{row.key}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px]">
                        {editing ? (
                          <Input value={draft.value} onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))} placeholder="value" className="h-9 font-mono text-[12px]" />
                        ) : (
                          <span className={cn("block truncate", isRevealed ? "text-ring" : "text-muted-foreground")} title={isRevealed ? maskValue(row) : undefined}>
                            {maskValue(row)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                        {editing ? (
                          <Input value={draft.comment} onChange={(e) => setDraft((d) => ({ ...d, comment: e.target.value }))} placeholder="Comment" className="h-9 text-[12px]" />
                        ) : (
                          <span className="block truncate" title={row.comment ?? ""}>{row.comment ?? ""}</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-start gap-1">
                          {editing ? (
                            <>
                              <Button size="sm" variant="primary" className="h-8" onClick={() => void saveEdit(row)} disabled={updateVar.isPending}>Save</Button>
                              <Button size="sm" variant="secondary" className="h-8" onClick={() => setEditingId(null)}>Cancel</Button>
                            </>
                          ) : (
                            <>
                              <RowActionButton label={isRevealed ? "Hide value" : "Reveal value"} onClick={() => void toggleReveal(row)}>
                                {isRevealed ? <EyeOff size={14} strokeWidth={1.5} /> : <Eye size={14} strokeWidth={1.5} />}
                              </RowActionButton>
                              <RowActionButton label={copiedId === row.id ? "Copied" : "Copy value"} onClick={() => void copyValue(row)}>
                                {copiedId === row.id ? <Check size={14} strokeWidth={1.5} className="text-success" /> : <Copy size={14} strokeWidth={1.5} />}
                              </RowActionButton>
                              <RowActionButton label="Edit variable" onClick={() => void startEdit(row)}><Pencil size={14} strokeWidth={1.5} /></RowActionButton>
                              <RowActionButton label="Move up" onClick={() => void move(index, -1)} disabled={index === 0}><ArrowUp size={14} strokeWidth={1.5} /></RowActionButton>
                              <RowActionButton label="Move down" onClick={() => void move(index, 1)} disabled={index === rows.length - 1}><ArrowDown size={14} strokeWidth={1.5} /></RowActionButton>
                              <RowActionButton label="Delete variable" destructive onClick={() => setDeleteTarget(row)}><Trash2 size={14} strokeWidth={1.5} /></RowActionButton>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {adding && (
                  <tr className="border-b border-border bg-accent/30 align-middle last:border-b-0">
                    <td className="px-4 py-2.5"><Input autoFocus value={addDraft.key} onChange={(e) => setAddDraft((d) => ({ ...d, key: e.target.value }))} placeholder="KEY_NAME" className="h-9 font-mono text-[12px]" /></td>
                    <td className="px-4 py-2.5"><Input value={addDraft.value} onChange={(e) => setAddDraft((d) => ({ ...d, value: e.target.value }))} placeholder="value" className="h-9 font-mono text-[12px]" /></td>
                    <td className="px-4 py-2.5"><Input value={addDraft.comment} onChange={(e) => setAddDraft((d) => ({ ...d, comment: e.target.value }))} placeholder="Comment" className="h-9 text-[12px]" /></td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="primary" className="h-8" onClick={() => void addVariable()} disabled={createVar.isPending}>Add</Button>
                        <Button size="sm" variant="secondary" className="h-8" onClick={() => setAdding(false)}>Cancel</Button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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

function RowActionButton({ label, onClick, children, disabled, destructive }: { label: string; onClick: () => void; children: React.ReactNode; disabled?: boolean; destructive?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center border border-input bg-card text-muted-foreground transition-colors duration-150 disabled:opacity-35 disabled:hover:bg-card disabled:hover:text-muted-foreground",
        destructive ? "hover:bg-destructive/15 hover:text-destructive" : "hover:bg-accent hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
