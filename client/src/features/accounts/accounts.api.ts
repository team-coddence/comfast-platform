import { api } from "@/lib/axios";
import type { Account } from "@/types/api";

export const listAccounts = () => api.get<Account[]>("/accounts").then((r) => r.data);

export const getEnabledPlatforms = () => api.get<{ platforms: string[] }>("/accounts/platforms").then((r) => r.data.platforms);

/** URL d'autorisation du réseau (via Zernio) ; le retour se fait sur /accounts. */
export const getConnectUrl = (platform: string) => api.get<{ url: string }>(`/oauth/${platform}/url`).then((r) => r.data.url);

export const syncAccounts = () => api.get<Account[]>("/oauth/sync").then((r) => r.data);

export const disconnectAccount = (id: string) => api.delete(`/accounts/${id}`);
