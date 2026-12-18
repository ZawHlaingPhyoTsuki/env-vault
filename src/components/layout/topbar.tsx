import * as React from "react";
import { ArrowLeftRight, Copy, Lock, Minus, Square, Upload, X } from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";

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
      className="flex h-11 shrink-0 select-none items-center justify-between border-b border-border bg-background px-3"
    >
      <div data-tauri-drag-region className="flex min-w-0 items-center gap-3">
        <span data-tauri-drag-region className="text-[12px] font-bold uppercase tracking-[0.12em] text-foreground">
          ENVVAULT
        </span>
        <span data-tauri-drag-region className="h-4 w-px bg-border" aria-hidden="true" />
        <div data-tauri-drag-region className="flex min-w-0 items-center gap-2 text-[12px]">
          {props.projectName ? (
            <>
              <span data-tauri-drag-region className={props.environmentName ? "truncate text-muted-foreground" : "truncate font-medium text-foreground"}>
                {props.projectName}
              </span>
              {props.environmentName && (
                <>
                  <span data-tauri-drag-region className="text-muted-foreground">/</span>
                  <span data-tauri-drag-region className="truncate font-mono text-[12px] text-foreground">{props.environmentName}</span>
                </>
              )}
            </>
          ) : (
            <span data-tauri-drag-region className="text-muted-foreground">No project selected</span>
          )}
          {props.showEnvActions && typeof props.variableCount === "number" && (
            <span data-tauri-drag-region className="ml-1 font-mono text-[11px] text-muted-foreground">{props.variableCount} vars</span>
          )}
          {!props.showEnvActions && props.projectName && typeof props.environmentCount === "number" && (
            <span data-tauri-drag-region className="ml-1 font-mono text-[11px] text-muted-foreground">{props.environmentCount} envs</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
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

        <span data-tauri-drag-region className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <div className="flex items-center gap-1">
          <WindowButton label="Minimize" onClick={() => { void win()?.minimize(); }}>
            <Minus size={14} strokeWidth={1.5} />
          </WindowButton>
          <WindowButton label={maximized ? "Restore" : "Maximize"} onClick={() => { void win()?.toggleMaximize(); }}>
            {maximized ? <RestoreIcon /> : <Square size={12} strokeWidth={1.5} />}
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
      className="inline-flex h-7 items-center gap-1.5 border border-border bg-secondary px-2.5 text-[12px] text-foreground/80 transition-[background-color,border-color,color] duration-150 hover:bg-accent hover:text-white"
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
      className={[
        "inline-flex h-7 w-7 items-center justify-center text-muted-foreground transition-[background-color,color] duration-150",
        danger ? "hover:bg-red-500/20 hover:text-red-400" : "hover:bg-accent hover:text-white",
      ].join(" ")}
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
