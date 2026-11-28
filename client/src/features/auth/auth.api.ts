import { api, API_URL } from "@/lib/axios";
import type { Session, User } from "@/types/api";

export const login = (input: { email: string; password: string }) => api.post<Session>("/auth/login", input).then((r) => r.data);

export const register = (input: { name: string; email: string; password: string }) =>
  api.post<Session>("/auth/register", input).then((r) => r.data);

export const logout = (refresh: string | null) => api.post("/auth/logout", { refresh }).catch(() => undefined);

export const getMe = () => api.get<User>("/auth/me").then((r) => r.data);

export const updateMe = (input: Partial<Pick<User, "name" | "timezone" | "avatarUrl">>) =>
  api.patch<User>("/auth/me", input).then((r) => r.data);

export const changePassword = (input: { currentPassword?: string; newPassword: string }) =>
  api.post<{ access: string; refresh: string; message: string }>("/auth/change-password", input).then((r) => r.data);

export const requestPasswordReset = (email: string) =>
  api.post<{ message: string }>("/auth/password-reset", { email }).then((r) => r.data);

export const confirmPasswordReset = (input: { token: string; password: string }) =>
  api.post<{ message: string }>("/auth/password-reset/confirm", input).then((r) => r.data);

export const verifyEmail = (token: string) => api.post<{ message: string }>("/auth/verify-email", { token }).then((r) => r.data);

export const resendVerification = () => api.post<{ message: string }>("/auth/verify-email/resend").then((r) => r.data);

export const getProviders = () => api.get<{ password: boolean; google: boolean }>("/auth/providers").then((r) => r.data);

/** Origine de l'API : VITE_API_ORIGIN, sinon celle de VITE_API_URL si elle est absolue, sinon la même origine. */
const apiOrigin = (): string => {
  if (import.meta.env.VITE_API_ORIGIN) return import.meta.env.VITE_API_ORIGIN;
  try {
    return new URL(API_URL).origin;
  } catch {
    return "";
  }
};

/** Full-page redirect: Google sign-in is a server-side OAuth flow. */
export const googleLoginUrl = () => `${apiOrigin()}/api/auth/oauth/google`;
