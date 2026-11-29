import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useLockStatus() {
  return useQuery({
    queryKey: ["lock-status"],
    queryFn: api.getLockStatus,
    refetchInterval: 5000,
  });
}

export function useAutoLockMinutes() {
  return useQuery({
    queryKey: ["auto-lock-minutes"],
    queryFn: api.getAutoLockMinutes,
  });
}

export function useSetAutoLockMinutes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (minutes: number) => api.setAutoLockMinutes(minutes),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["auto-lock-minutes"] }); },
  });
}

export function useLockVault() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.lockVault,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["lock-status"] });
      qc.removeQueries({ queryKey: ["variables"] });
    },
  });
}

export function useUnlockVault() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.unlockVault,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["lock-status"] });
      void qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}
