import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "@/features/auth/AuthContext";
import { getMe, logout } from "@/features/auth/auth.api";
import { onSessionExpired, session } from "@/lib/session";
import type { User } from "@/types/api";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(() => Boolean(session.getRefresh()));

  // Restore the stored session on load. getMe goes through the HTTP client,
  // which refreshes an expired access token by itself.
  useEffect(() => {
    if (!session.getRefresh()) return;
    getMe()
      .then(setUser)
      .catch(() => session.clear())
      .finally(() => setInitializing(false));
  }, []);

  const clearLocal = useCallback(() => {
    session.clear();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => onSessionExpired(clearLocal), [clearLocal]);

  const startSession = useCallback<NonNullable<React.ContextType<typeof AuthContext>>["startSession"]>(
    async ({ access, refresh, defaultWorkspaceId, user: provided }) => {
      queryClient.clear();
      session.setTokens({ access, refresh });
      if (defaultWorkspaceId) session.setWorkspaceId(defaultWorkspaceId);
      const current = provided ?? (await getMe());
      setUser(current);
      return current;
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    await logout(session.getRefresh());
    clearLocal();
  }, [clearLocal]);

  const value = useMemo(() => ({ user, initializing, startSession, signOut, setUser }), [user, initializing, startSession, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
