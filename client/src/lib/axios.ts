import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { notifySessionExpired, session } from "@/lib/session";

// Single HTTP client for the whole app.
//   - adds the bearer token and the active workspace header;
//   - on a 401, refreshes the session once and replays the request (concurrent
//     401s share the same refresh); if that fails, signs out;
//   - turns every failure into an ApiError { status, code, message, details }.

export const API_URL = import.meta.env.VITE_API_URL ?? "/api/v1";

// VITE_MOCK_API=true (npm run dev:mock) : les requêtes sont servies par l'API
// simulée de src/mocks, chargée à la demande pour rester hors du build normal.
const adapter =
  import.meta.env.VITE_MOCK_API === "true"
    ? (config: InternalAxiosRequestConfig) => import("@/mocks/adapter").then(({ mockAdapter }) => mockAdapter(config))
    : undefined;

export const api = axios.create({ baseURL: API_URL, adapter });

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** Messages for one form field, from `details`. */
  field(name: string): string | undefined {
    const value = this.details?.[name];
    return Array.isArray(value) ? String(value[0]) : undefined;
  }
}

/** The French message to show for any error thrown by an API call. */
export const errorMessage = (error: unknown, fallback = "Une erreur est survenue. Veuillez réessayer.") =>
  error instanceof ApiError ? error.message : fallback;

api.interceptors.request.use((config) => {
  const access = session.getAccess();
  if (access) config.headers.set("Authorization", `Bearer ${access}`);
  const workspaceId = session.getWorkspaceId();
  if (workspaceId && !config.headers.has("X-Workspace-Id")) config.headers.set("X-Workspace-Id", workspaceId);
  return config;
});

let refreshing: Promise<string | null> | null = null;

const refreshAccess = async (): Promise<string | null> => {
  const refresh = session.getRefresh();
  if (!refresh) return null;
  try {
    // Plain axios: this call must not go through the interceptors below.
    const { data } = await axios.post(`${API_URL}/auth/token/refresh`, { refresh }, { adapter });
    session.setTokens(data);
    return data.access as string;
  } catch {
    return null;
  }
};

const AUTH_ROUTES = ["/auth/login", "/auth/register", "/auth/token/refresh", "/auth/logout"];

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// Si l'API n'est pas joignable derrière /api (hébergeur statique sans
// redirection), le serveur renvoie la page HTML de l'application avec un 200 :
// on le traite comme une erreur plutôt que de passer du HTML aux composants.
const isJson = (contentType: unknown) => typeof contentType === "string" && contentType.includes("application/json");

api.interceptors.response.use(
  (response) => {
    if (response.status !== 204 && response.data !== "" && !isJson(response.headers["content-type"])) {
      throw new ApiError(0, "api_unreachable", "Le serveur de l'application est injoignable pour le moment. Réessayez dans quelques minutes.");
    }
    return response;
  },
  async (error: AxiosError<{ error?: { code?: string; message?: string; details?: Record<string, unknown> } }>) => {
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status ?? 0;

    if (status === 401 && config && !config._retried && !AUTH_ROUTES.some((route) => config.url?.includes(route)) && session.getRefresh()) {
      config._retried = true;
      refreshing ??= refreshAccess().finally(() => {
        refreshing = null;
      });
      const access = await refreshing;
      if (access) {
        config.headers.set("Authorization", `Bearer ${access}`);
        return api(config);
      }
      session.clear();
      notifySessionExpired();
    }

    const payload = error.response?.data?.error;
    if (payload?.message) {
      throw new ApiError(status, payload.code ?? "error", payload.message, payload.details);
    }
    if (!error.response) {
      throw new ApiError(0, "network_error", "Impossible de joindre le serveur. Vérifiez votre connexion.");
    }
    throw new ApiError(status, "error", "Une erreur est survenue. Veuillez réessayer.");
  },
);
