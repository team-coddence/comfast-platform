import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listWorkspaces } from "@/features/workspaces/workspaces.api";
import { WorkspaceContext } from "@/features/workspaces/WorkspaceContext";
import { session } from "@/lib/session";

/**
 * The active workspace. Its id travels in the X-Workspace-Id header (added by
 * the HTTP client), so switching only has to update the stored id and drop the
 * cached data of the previous workspace.
 */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: workspaces = [], isLoading } = useQuery({ queryKey: ["workspaces"], queryFn: listWorkspaces });

  const [selectedId, setSelectedId] = useState(() => session.getWorkspaceId());
  const current = workspaces.find((w) => w._id === selectedId) ?? workspaces[0] ?? null;

  // Heal a stale stored id (workspace deleted, membership removed): the HTTP
  // client reads the stored id, so it must match what is displayed.
  useEffect(() => {
    if (!current || current._id === session.getWorkspaceId()) return;
    session.setWorkspaceId(current._id);
    // Requests already sent with the stale id failed (403/404): replay them.
    queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "workspaces" });
  }, [current, queryClient]);

  const switchTo = useCallback(
    (id: string) => {
      if (id === session.getWorkspaceId()) return;
      session.setWorkspaceId(id);
      setSelectedId(id);
      // Everything except the workspace list itself belongs to the old workspace.
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "workspaces" });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
    [queryClient],
  );

  const value = useMemo(() => ({ workspaces, current, loading: isLoading, switchTo }), [workspaces, current, isLoading, switchTo]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
