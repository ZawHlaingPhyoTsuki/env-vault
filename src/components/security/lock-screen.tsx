import * as React from "react";
import { Lock, Unlock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAutoLockMinutes, useSetAutoLockMinutes, useUnlockVault } from "@/hooks/use-lock";

export function LockScreen() {
  const unlock = useUnlockVault();
  const autoLock = useAutoLockMinutes();
  const setAutoLock = useSetAutoLockMinutes();
  const [error, setError] = React.useState<string | null>(null);

  const onUnlock = async () => {
    setError(null);
    try {
      await unlock.mutateAsync();
    } catch (e) {
      const msg = String(e);
      setError(msg);
      toast.error(msg);
    }
  };

  const minutes = autoLock.data ?? 0;

  return (
    <div className="flex min-h-0 flex-1 items-center justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-md border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-[12px] border border-border bg-accent text-ring">
            <Lock size={22} strokeWidth={1.5} />
          </div>
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground/70">Vault locked</p>
        </div>
        <h1 className="mt-4 text-[17px] font-semibold tracking-tight text-foreground">EnvVault is locked</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          Unlock to reveal, copy, import, or compare secrets. Your master key stays in the OS keychain.
        </p>

        {error && (
          <p className="mt-4 border border-destructive/40 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
        )}

        <div className="mt-5">
          <Button variant="primary" className="h-9 w-full font-semibold" onClick={() => void onUnlock()} disabled={unlock.isPending}>
            <Unlock size={15} strokeWidth={1.5} /> {unlock.isPending ? "Unlocking..." : "Unlock"}
          </Button>
        </div>

        <div className="mt-6 border-t border-border pt-4">
          <label className="flex flex-col gap-2 text-[12px] text-muted-foreground">
            <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Auto-lock</span>
            <Select
              value={String(minutes)}
              onValueChange={(v) => { const n = Number(v ?? "0"); if (!Number.isNaN(n)) void setAutoLock.mutateAsync(n); }}
              items={[
                { value: "0", label: "Off" },
                { value: "1", label: "1 minute" },
                { value: "5", label: "5 minutes" },
                { value: "15", label: "15 minutes" },
                { value: "30", label: "30 minutes" },
                { value: "60", label: "60 minutes" },
              ]}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Off</SelectItem>
                <SelectItem value="1">1 minute</SelectItem>
                <SelectItem value="5">5 minutes</SelectItem>
                <SelectItem value="15">15 minutes</SelectItem>
                <SelectItem value="30">30 minutes</SelectItem>
                <SelectItem value="60">60 minutes</SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>
      </div>
    </div>
  );
}
