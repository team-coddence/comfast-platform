import { createContext } from "react";
import type { Session, User } from "@/types/api";

export interface AuthContextValue {
  user: User | null;
  /** True until the stored session has been checked against the API. */
  initializing: boolean;
  /** Stores a session returned by login / register / OAuth. */
  startSession: (session: Pick<Session, "access" | "refresh"> & { defaultWorkspaceId?: string; user?: User }) => Promise<User>;
  signOut: () => Promise<void>;
  setUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
