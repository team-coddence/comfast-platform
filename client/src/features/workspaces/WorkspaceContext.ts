import { createContext } from "react";
import type { Workspace } from "@/types/api";

export interface WorkspaceContextValue {
  workspaces: Workspace[];
  current: Workspace | null;
  loading: boolean;
  switchTo: (id: string) => void;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
