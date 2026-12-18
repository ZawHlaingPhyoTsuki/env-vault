import * as React from "react";
import { ArrowLeftRight, Copy, Lock, Minus, ShieldCheck, Square, Upload, X } from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { cn } from "@/lib/utils";

function win() {
  try { return getCurrentWindow(); } catch { return null; }
}

type Props = {
  projectName?: string | null;
  environmentName?: string | null;
  variableCount?: number | null;
  environmentCount?: number | null;
  showEnvActions: boolean;
  showLock?: boolean;
  onCompare: () => void;
  onImport: () => void;
  onCopyAsEnv: () => void;
  onLock: () => void;
};

export function Topbar(props: Props) {
  const [maximized, setMaximized] = React.useState(false);

  React.useEffect(() => {
    const w = win();
    if (!w) return;
    let unlisten: (() => void) | undefined;
    w.isMaximized().then(setMaximized).catch(() => {});
    w.onResized(() => { w.isMaximized().then(setMaximized).catch(() => {}); })
      .then((fn) => { unlisten = fn; })
      .catch(() => {});
    return () => { unlisten?.(); };
  }, []);

  return (
    <header
      data-tauri-drag-region
      className="flex h-[54px] shrink-0 select-none items-center justify-between border-b border-border bg-sidebar pl-4"
    >
      <div data-tauri-drag-region className="flex min-w-0 items-center gap-3">
        <div data-tauri-drag-region className="flex items-center gap-2.5">
          <ShieldCheck size={19} strokeWidth={1.9} className="text-ring" />
          <span className="text-[15px] font-bold uppercase tracking-[0.14em] text-foreground">EnvVault</span>
        </div>
        <span data-tauri-drag-region className="h-5 w-px bg-border" aria-hidden="true" />
        <div data-tauri-drag-region className="flex min-w-0 items-center gap-2 text-[12px]">
          {props.projectName ? (
            <>
              <span data-tauri-drag-region className={cn("truncate", props.environmentName ? "text-muted-foreground" : "font-medium text-foreground")}>
                {props.projectName}
              </span>
              {props.environmentName && (
                <>
                  <span data-tauri-drag-region className="text-muted-foreground/60">/</span>
                  <span data-tauri-drag-region className="truncate font-mono text-[12px] text-foreground">{props.environmentName}</span>
                </>
              )}
            </>
          ) : (
            <span data-tauri-drag-region className="text-muted-foreground">No project selected</span>
          )}
          {props.showEnvActions && typeof props.variableCount === "number" && (
            <span data-tauri-drag-region className="ml-1 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">{props.variableCount} vars</span>
          )}
          {!props.showEnvActions && props.projectName && typeof props.environmentCount === "number" && (
            <span data-tauri-drag-region className="ml-1 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">{props.environmentCount} envs</span>
          )}
        </div>
      </div>

      <div className="flex h-full items-center">
        {(props.showEnvActions || props.showLock !== false) && (
          <div className="mr-3 flex h-9 items-stretch divide-x divide-border border border-input bg-secondary">
            {props.showEnvActions && (
              <>
                <ActionButton onClick={props.onCompare} icon={<ArrowLeftRight size={14} strokeWidth={1.5} />}>Compare</ActionButton>
                <ActionButton onClick={props.onImport} icon={<Upload size={14} strokeWidth={1.5} />}>Import</ActionButton>
                <ActionButton onClick={props.onCopyAsEnv} icon={<Copy size={14} strokeWidth={1.5} />}>Copy as .env</ActionButton>
              </>
            )}
            {props.showLock !== false && (
              <ActionButton onClick={props.onLock} icon={<Lock size={14} strokeWidth={1.5} />}>Lock</ActionButton>
            )}
          </div>
        )}

        <div className="flex h-full items-stretch border-l border-border">
          <WindowButton label="Minimize" onClick={() => { void win()?.minimize(); }}>
            <Minus size={14} strokeWidth={1.5} />
          </WindowButton>
          <WindowButton label={maximized ? "Restore" : "Maximize"} onClick={() => { void win()?.toggleMaximize(); }}>
            {maximized ? <RestoreIcon /> : <Square size={11} strokeWidth={1.5} />}
          </WindowButton>
          <WindowButton label="Close" danger onClick={() => { void win()?.close(); }}>
            <X size={14} strokeWidth={1.5} />
          </WindowButton>
        </div>
      </div>
    </header>
  );
}

function ActionButton({ onClick, icon, children }: { onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 bg-secondary px-3 text-[12px] font-medium text-foreground transition-[background-color,color] duration-150 hover:bg-accent"
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

function WindowButton({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "inline-flex w-[46px] items-center justify-center text-muted-foreground transition-[background-color,color] duration-150",
        danger ? "hover:bg-destructive/20 hover:text-destructive" : "hover:bg-accent hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function RestoreIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <rect x="3.5" y="1.5" width="7" height="7" />
      <path d="M1.5 3.5V10.5H8.5" />
    </svg>
  );
}
