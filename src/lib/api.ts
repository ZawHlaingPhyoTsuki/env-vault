import { invoke } from "@tauri-apps/api/core";
import type {
  Environment,
  EnvironmentComparison,
  EnvironmentSummary,
  ImportPreview,
  Project,
  ProjectSummary,
  RevealedValue,
  Variable,
  VariableRow,
} from "./types";

export const api = {
  getInitStatus: () => invoke<string | null>("get_init_status"),
  getLockStatus: () => invoke<boolean>("get_lock_status"),
  lockVault: () => invoke<void>("lock_vault"),
  unlockVault: () => invoke<void>("unlock_vault"),
  getAutoLockMinutes: () => invoke<number>("get_auto_lock_minutes"),
  setAutoLockMinutes: (minutes: number) => invoke<void>("set_auto_lock_minutes", { minutes }),
  listProjects: () => invoke<ProjectSummary[]>("list_projects"),
  createProject: (name: string) => invoke<Project>("create_project", { name }),
  renameProject: (id: string, name: string) => invoke<Project>("rename_project", { id, name }),
  deleteProject: (id: string) => invoke<void>("delete_project", { id }),

  listEnvironments: (projectId: string) =>
    invoke<EnvironmentSummary[]>("list_environments", { projectId }),
  createEnvironment: (projectId: string, name: string) =>
    invoke<Environment>("create_environment", { projectId, name }),
  renameEnvironment: (id: string, name: string) =>
    invoke<Environment>("rename_environment", { id, name }),
  deleteEnvironment: (id: string) => invoke<void>("delete_environment", { id }),
  duplicateEnvironment: (sourceId: string, newName: string) =>
    invoke<Environment>("duplicate_environment", { sourceId, newName }),

  listVariables: (environmentId: string) =>
    invoke<VariableRow[]>("list_variables", { environmentId }),
  createVariable: (input: {
    environmentId: string;
    key: string;
    value: string;
    comment?: string | null;
    position?: number | null;
  }) =>
    invoke<Variable>("create_variable", {
      environmentId: input.environmentId,
      key: input.key,
      value: input.value,
      comment: input.comment ?? null,
      position: input.position ?? null,
    }),
  updateVariable: (input: {
    id: string;
    key: string;
    value?: string | null;
    comment?: string | null;
  }) =>
    invoke<Variable>("update_variable", {
      id: input.id,
      key: input.key,
      value: input.value ?? null,
      comment: input.comment ?? null,
    }),
  deleteVariable: (id: string) => invoke<void>("delete_variable", { id }),
  reorderVariables: (environmentId: string, orderedIds: string[]) =>
    invoke<void>("reorder_variables", { environmentId, orderedIds }),
  revealVariable: (id: string) => invoke<RevealedValue>("reveal_variable", { id }),
  previewEnvImport: (environmentId: string, text: string) =>
    invoke<ImportPreview>("preview_env_import", { environmentId, text }),
  importEnvText: (environmentId: string, text: string) =>
    invoke<number>("import_env_text", { environmentId, text }),
  exportEnvText: (environmentId: string) =>
    invoke<string>("export_env_text", { environmentId }),
  compareEnvironments: (leftEnvironmentId: string, rightEnvironmentId: string) =>
    invoke<EnvironmentComparison>("compare_environments", {
      leftEnvironmentId,
      rightEnvironmentId,
    }),
};
