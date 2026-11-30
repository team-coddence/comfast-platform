import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { mountMockBadge } from "@/mocks/badge";
import { saveDb } from "@/mocks/db";
import { dispatch, MockError } from "@/mocks/handlers";

// Adaptateur axios de l'API simulée : chaque requête est servie dans le
// navigateur par src/mocks/handlers.ts au lieu de partir sur le réseau. Les
// intercepteurs de src/lib/axios.ts (jeton, espace actif, rafraîchissement,
// ApiError) s'appliquent exactement comme avec la vraie API.

const DELAY_MS = Number(import.meta.env.VITE_MOCK_DELAY ?? 300);

mountMockBadge();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Chemin relatif à /api/v1, que l'URL de base soit relative ou absolue. */
const locate = (config: InternalAxiosRequestConfig) => {
  const url = config.url ?? "";
  const full = /^https?:\/\//.test(url) || !config.baseURL ? url : `${config.baseURL.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
  const parsed = new URL(full, window.location.origin);
  return { path: parsed.pathname.replace(/^.*?\/api\/v1(?=\/|$)/, "") || "/", search: parsed.searchParams };
};

const readBody = (data: unknown) => {
  const body: Record<string, unknown> = {};
  const files: Record<string, File> = {};
  if (data instanceof FormData) {
    for (const [key, value] of data.entries()) {
      if (value instanceof File) files[key] = value;
      else body[key] = value;
    }
  } else if (typeof data === "string" && data) {
    try {
      Object.assign(body, JSON.parse(data));
    } catch {
      // Corps non JSON : ignoré, comme express.json().
    }
  } else if (data && typeof data === "object") {
    Object.assign(body, data);
  }
  return { body, files };
};

const header = (headers: AxiosHeaders, name: string) => {
  const value = headers.get(name);
  return value === null || value === undefined ? undefined : String(value);
};

export async function mockAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const method = (config.method ?? "get").toUpperCase();
  const { path, search } = locate(config);
  const query: Record<string, string> = Object.fromEntries(search);
  for (const [key, value] of Object.entries((config.params ?? {}) as Record<string, unknown>)) {
    if (value !== undefined && value !== null) query[key] = String(value);
  }
  const { body, files } = readBody(config.data);
  const headers = AxiosHeaders.from(config.headers);

  // Une latence variable, pour voir les états de chargement.
  await sleep(DELAY_MS * (0.6 + Math.random() * 0.8));

  let status: number;
  let data: unknown;
  try {
    const reply = await dispatch({
      method, path, query, body, files,
      authorization: header(headers, "Authorization"),
      workspaceId: header(headers, "X-Workspace-Id"),
    });
    status = reply.status;
    data = reply.data;
  } catch (error) {
    if (error instanceof MockError) {
      status = error.status;
      data = { error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) } };
    } else {
      console.error("[API simulée]", error);
      status = 500;
      data = { error: { code: "server_error", message: "Une erreur interne est survenue. Veuillez réessayer." } };
    }
  } finally {
    saveDb();
  }

  console.debug(`[API simulée] ${method} ${path} → ${status}`, { query, body, response: data });

  const response: AxiosResponse = {
    // Une copie : un composant qui modifie la réponse ne touche pas la base.
    data: data === undefined || data === "" ? "" : JSON.parse(JSON.stringify(data)),
    status,
    statusText: String(status),
    headers: new AxiosHeaders(data === "" ? {} : { "content-type": "application/json; charset=utf-8" }),
    config,
    request: null,
  };

  if (!config.validateStatus || config.validateStatus(status)) return response;
  throw new AxiosError(
    `Request failed with status code ${status}`,
    status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
    config,
    null,
    response,
  );
}
