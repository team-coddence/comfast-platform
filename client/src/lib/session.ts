// Tokens and the active workspace, persisted per browser. Reads and writes are
// wrapped: storage can be unavailable (private mode, blocked site data).

const ACCESS_KEY = "comfast:access";
const REFRESH_KEY = "comfast:refresh";
const WORKSPACE_KEY = "comfast:workspace";

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Stockage indisponible : la session ne survivra pas au rechargement.
  }
};

// In-memory copies, so a blocked storage still works for the current tab.
let access = read(ACCESS_KEY);
let refresh = read(REFRESH_KEY);
let workspaceId = read(WORKSPACE_KEY);

export const session = {
  getAccess: () => access,
  getRefresh: () => refresh,
  setTokens(tokens: { access: string; refresh: string }) {
    access = tokens.access;
    refresh = tokens.refresh;
    write(ACCESS_KEY, access);
    write(REFRESH_KEY, refresh);
  },
  clear() {
    access = null;
    refresh = null;
    write(ACCESS_KEY, null);
    write(REFRESH_KEY, null);
  },
  getWorkspaceId: () => workspaceId,
  setWorkspaceId(id: string | null) {
    workspaceId = id;
    write(WORKSPACE_KEY, id);
  },
};

type Listener = () => void;
const logoutListeners = new Set<Listener>();

/** Called by the HTTP client when the session cannot be refreshed. */
export const onSessionExpired = (listener: Listener) => {
  logoutListeners.add(listener);
  return () => {
    logoutListeners.delete(listener);
  };
};

export const notifySessionExpired = () => logoutListeners.forEach((listener) => listener());
