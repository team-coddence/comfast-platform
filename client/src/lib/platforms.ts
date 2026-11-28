import type { PlatformKey } from "@/features/dashboard/types";
import type { ServerPlatform } from "@/types/api";

// The UI names X "x"; the API calls it "twitter". Page variants of a network
// share the network's icon.

const TO_SERVER: Partial<Record<PlatformKey, ServerPlatform>> = {
  x: "twitter",
  instagram: "instagram",
  linkedin: "linkedin",
  facebook: "facebook",
  tiktok: "tiktok",
};

const FROM_SERVER: Record<ServerPlatform, PlatformKey> = {
  twitter: "x",
  instagram: "instagram",
  instagram_business: "instagram",
  linkedin: "linkedin",
  linkedin_page: "linkedin",
  facebook: "facebook",
  facebook_page: "facebook",
  tiktok: "tiktok",
};

export const toServerPlatforms = (keys: PlatformKey[]) =>
  keys.map((key) => TO_SERVER[key]).filter((p): p is ServerPlatform => Boolean(p));

export const fromServerPlatforms = (platforms: ServerPlatform[]) =>
  [...new Set(platforms.map((p) => FROM_SERVER[p]).filter(Boolean))];

export const fromServerPlatform = (platform: ServerPlatform) => FROM_SERVER[platform];

/** Networks the pickers offer, in display order. */
export const PICKABLE_PLATFORMS: PlatformKey[] = ["linkedin", "instagram", "facebook", "x", "tiktok"];
