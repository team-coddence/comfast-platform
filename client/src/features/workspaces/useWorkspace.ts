import { useContext } from "react";
import { WorkspaceContext } from "@/features/workspaces/WorkspaceContext";

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside <WorkspaceProvider>");
  return value;
}

const ROLE_RANK = { viewer: 0, editor: 1, admin: 2, owner: 3 } as const;

/** True when `role` is at least `min` in the order viewer < editor < admin < owner. */
export const hasRole = (role: keyof typeof ROLE_RANK | undefined, min: keyof typeof ROLE_RANK) =>
  role !== undefined && ROLE_RANK[role] >= ROLE_RANK[min];

export const ROLE_LABELS: Record<keyof typeof ROLE_RANK, string> = {
  owner: "Propriétaire",
  admin: "Administrateur",
  editor: "Éditeur",
  viewer: "Lecteur",
};
