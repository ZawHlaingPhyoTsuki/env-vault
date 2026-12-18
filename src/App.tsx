import * as React from "react";
import { AlertTriangle, KeyRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { readText, writeText } from "@tauri-apps/plugin-clipboard-manager";
import { toast, Toaster } from "sonner";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CompareDialog } from "@/components/variables/compare-dialog";
import { ImportDialog } from "@/components/variables/import-dialog";
import { VariableEditor } from "@/components/variables/variable-editor";
import { LockScreen } from "@/components/security/lock-screen";
import { Dialog } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { useAutoLockMinutes, useLockStatus, useLockVault } from "@/hooks/use-lock";
import { useInitStatus } from "@/hooks/use-init";
import { useProjects } from "@/hooks/use-projects";
import { useEnvironments } from "@/hooks/use-environments";
import { api } from "@/lib/api";

function App() {
  const init = useInitStatus();
  const projects = useProjects();
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null);
  const [selectedEnvironmentId, setSelectedEnvironmentId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!selectedProjectId && projects.data && projects.data.length > 0) {
      setSelectedProjectId(projects.data[0].id);
    }
  }, [projects.data, selectedProjectId]);

  React.useEffect(() => {
    if (selectedProjectId && projects.data && !projects.data.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(null);
      setSelectedEnvironmentId(null);
    }
  }, [projects.data, selectedProjectId]);

  const selectedProject = projects.data?.find((p) => p.id === selectedProjectId) ?? null;
  const envs = useEnvironments(selectedProjectId);
  const selectedEnvironment = envs.data?.find((e) => e.id === selectedEnvironmentId) ?? null;
  const qc = useQueryClient();
  const [importOpen, setImportOpen] = React.useState(false);
  const [compareOpen, setCompareOpen] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const lockStatus = useLockStatus();
  const autoLockMinutes = useAutoLockMinutes();
  const lockVault = useLockVault();
  const locked = !!lockStatus.data && !init.data;

  const copyAsEnv = async () => {
    if (!selectedEnvironmentId) return;
    try {
      const text = await api.exportEnvText(selectedEnvironmentId);
      await writeText(text);
      toast.success("Copied .env to clipboard");
      window.setTimeout(async () => {
        try {
          const current = await readText();
          if (current === text) await writeText("");
        } catch { /* ignore */ }
      }, 30000);
    } catch (e) { toast.error(String(e)); }
  };

  React.useEffect(() => {
    if (selectedEnvironmentId && envs.data && !envs.data.some((e) => e.id === selectedEnvironmentId)) {
      setSelectedEnvironmentId(null);
    }
  }, [envs.data, selectedEnvironmentId]);

  React.useEffect(() => {
    if (locked) { setImportOpen(false); setCompareOpen(false); setShortcutsOpen(false); }
  }, [locked]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement | null)?.isContentEditable;
      const key = e.key.toLowerCase();

      if (key === "/" && !e.shiftKey) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }
      if (typing || importOpen || compareOpen || shortcutsOpen) return;
      if (key === "i" && !e.shiftKey && selectedEnvironmentId && !locked) {
        e.preventDefault();
        setImportOpen(true);
        return;
      }
      if (key === "c" && e.shiftKey && selectedEnvironmentId && !locked) {
        e.preventDefault();
        void copyAsEnv();
        return;
      }
      if (key === "l" && !e.shiftKey && !locked && !init.data) {
        e.preventDefault();
        void lockVault.mutateAsync().catch((err) => toast.error(String(err)));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedEnvironmentId, locked, init.data, copyAsEnv, lockVault, importOpen, compareOpen, shortcutsOpen]);

  React.useEffect(() => {
    const minutes = autoLockMinutes.data ?? 0;
    if (locked || init.data || minutes <= 0) return;
    const ms = minutes * 60_000;
    let timer = window.setTimeout(() => { void lockVault.mutateAsync().catch((e) => toast.error(String(e))); }, ms);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { void lockVault.mutateAsync().catch((e) => toast.error(String(e))); }, ms);
    };
    const events: Array<keyof WindowEventMap> = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [locked, init.data, autoLockMinutes.data, lockVault]);

  const toaster = (
    <Toaster
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast: "!rounded-none !border !border-input !bg-card !text-foreground !shadow-none",
          description: "!text-muted-foreground",
          error: "!border-destructive/60 !text-destructive",
          success: "!border-success/50 !text-foreground",
        },
      }}
    />
  );

  if (init.isLoading) {
    return <div className="flex h-full items-center justify-center bg-background text-[13px] text-muted-foreground">Loading...</div>;
  }

  if (init.data) {
    return (
      <div className="flex h-full min-h-screen flex-col bg-background text-foreground">
        <Topbar
          projectName={null}
          environmentName={null}
          variableCount={null}
          environmentCount={null}
          showEnvActions={false}
          showLock={false}
          onCompare={() => {}}
          onImport={() => {}}
          onCopyAsEnv={() => {}}
          onLock={() => {}}
        />
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="w-full max-w-lg border border-destructive/40 bg-card p-6">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle size={16} strokeWidth={1.5} />
              <p className="text-[11px] font-medium uppercase tracking-[0.08em]">Vault initialization error</p>
            </div>
            <h1 className="mt-3 text-lg font-semibold tracking-tight text-foreground">EnvVault cannot open the vault</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{init.data}</p>
            <p className="mt-4 border border-border bg-secondary px-3 py-2 font-mono text-[12px] text-muted-foreground">
              The app will not generate a new key while encrypted data may exist.
            </p>
          </div>
        </div>
        <StatusBar autoLockMinutes={autoLockMinutes.data ?? 0} />
        <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
        {toaster}
      </div>
    );
  }

  if (locked) {
    return (
      <div className="flex h-full min-h-screen flex-col bg-background text-foreground">
        <Topbar
          projectName={null}
          environmentName={null}
          variableCount={null}
          environmentCount={null}
          showEnvActions={false}
          showLock={false}
          onCompare={() => {}}
          onImport={() => {}}
          onCopyAsEnv={() => {}}
          onLock={() => {}}
        />
        <LockScreen />
        <StatusBar autoLockMinutes={autoLockMinutes.data ?? 0} />
        <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
        {toaster}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-screen flex-col bg-background text-foreground">
      <Topbar
        projectName={selectedProject?.name ?? null}
        environmentName={selectedEnvironment?.name ?? null}
        variableCount={selectedEnvironment?.variable_count ?? null}
        environmentCount={selectedProject?.environment_count ?? null}
        showEnvActions={!!selectedEnvironment}
        onCompare={() => setCompareOpen(true)}
        onImport={() => setImportOpen(true)}
        onCopyAsEnv={() => void copyAsEnv()}
        onLock={() => { void lockVault.mutateAsync().catch((e) => toast.error(String(e))); }}
      />
      <div className="flex min-h-0 flex-1">
        <Sidebar
          selectedProjectId={selectedProjectId}
          selectedEnvironmentId={selectedEnvironmentId}
          onSelectProject={(id) => {
            setSelectedProjectId(id);
            setSelectedEnvironmentId(null);
          }}
          onSelectEnvironment={(projectId, envId) => {
            setSelectedProjectId(projectId);
            setSelectedEnvironmentId(envId);
          }}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          {!selectedProject ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState
                label="Workspace"
                title="Create a project"
                description="Projects group environments like dev, stage, and prod. Your .env data stays encrypted in the local vault."
                hint="Ctrl/Cmd+N"
              />
            </div>
          ) : !selectedEnvironment ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState
                label="Project"
                title="Select or create an environment"
                description="Add environments inside the project, then paste .env contents into them."
                hint="Use the sidebar + action"
              />
            </div>
          ) : (
            <VariableEditor
              projectId={selectedProject.id}
              environmentId={selectedEnvironment.id}
              environmentName={selectedEnvironment.name}
              environments={envs.data ?? []}
              onSelectEnvironment={setSelectedEnvironmentId}
            />
          )}
        </main>
      </div>
      <StatusBar autoLockMinutes={autoLockMinutes.data ?? 0} />
      {selectedEnvironmentId && (
        <>
          <ImportDialog
            open={importOpen}
            onOpenChange={setImportOpen}
            environmentId={selectedEnvironmentId}
            onImported={() => {
              void qc.invalidateQueries({ queryKey: ["variables", selectedEnvironmentId] });
              void qc.invalidateQueries({ queryKey: ["environments", selectedProjectId] });
              void qc.invalidateQueries({ queryKey: ["projects"] });
            }}
          />
          <CompareDialog
            open={compareOpen}
            onOpenChange={setCompareOpen}
            currentEnvironmentId={selectedEnvironmentId}
            environments={envs.data ?? []}
          />
        </>
      )}
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      {toaster}
    </div>
  );
}

function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const groups: Array<{ title: string; items: Array<{ keys: string; label: string }> }> = [
    {
      title: "General",
      items: [
        { keys: "Ctrl/Cmd + N", label: "New project" },
        { keys: "Ctrl/Cmd + Shift + N", label: "New environment" },
        { keys: "Ctrl/Cmd + I", label: "Import .env" },
        { keys: "Ctrl/Cmd + Shift + C", label: "Copy as .env" },
        { keys: "Ctrl/Cmd + L", label: "Lock vault" },
        { keys: "Ctrl/Cmd + /", label: "Show shortcuts" },
      ],
    },
    {
      title: "Dialogs",
      items: [
        { keys: "Esc", label: "Close / cancel" },
        { keys: "Enter", label: "Submit form" },
      ],
    },
    {
      title: "Variables",
      items: [
        { keys: "Ctrl/Cmd + F", label: "Filter variables" },
        { keys: "↑ / ↓", label: "Select row" },
        { keys: "Enter", label: "Edit selected row" },
        { keys: "Ctrl/Cmd + S", label: "Save edit" },
        { keys: "Esc", label: "Cancel edit / clear selection" },
        { keys: "Alt + ↑ / ↓", label: "Reorder selected row" },
      ],
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Keyboard shortcuts" description="Quick actions for EnvVault." className="max-w-lg">
      <div className="space-y-4">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/70">{group.title}</p>
            <div className="space-y-1.5">
              {group.items.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-4 border-b border-border/60 pb-1.5 last:border-b-0 last:pb-0">
                  <span className="text-[12px] text-muted-foreground">{item.label}</span>
                  <Kbd>{item.keys}</Kbd>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

function StatusBar({ autoLockMinutes }: { autoLockMinutes: number }) {
  return (
    <footer className="flex h-[33px] shrink-0 select-none items-center justify-between border-t border-border bg-background px-4 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">
      <span className="truncate">Local vault · Encrypted at rest · Offline</span>
      <span className="shrink-0 pl-4">{autoLockMinutes > 0 ? `Auto-lock ${autoLockMinutes} min` : "Auto-lock off"}</span>
    </footer>
  );
}

function EmptyState({ label, title, description, hint }: { label: string; title: string; description: string; hint: string }) {
  return (
    <div className="w-full max-w-md border border-border bg-card p-6 text-card-foreground">
      <div className="flex h-14 w-14 items-center justify-center rounded-[12px] border border-border bg-accent text-ring">
        <KeyRound size={24} strokeWidth={1.5} />
      </div>
      <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">{label}</p>
      <h2 className="mt-1.5 text-[16px] font-semibold tracking-tight text-foreground">{title}</h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{description}</p>
      <div className="mt-5 border border-border bg-secondary px-3 py-2">
        <p className="font-mono text-[12px] text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

export default App;
