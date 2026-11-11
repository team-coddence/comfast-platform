import { GalleryThumbnails, X } from "lucide-react";
import instagramIcon from "@/assets/icons/platform-instagram.svg";
import linkedinIcon from "@/assets/icons/platform-linkedin.svg";
import type { PlatformKey } from "@/features/dashboard/types";

// Pas d'icône de marque dans lucide-react pour ces deux réseaux : SVG inline minimal.
// Fonctions (pas des composants) appelées directement ci-dessous, pour rester dans un objet de données.
const facebookIconPath =
  "M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94Z";
const tiktokIconPath =
  "M16.6 5.82a4.28 4.28 0 0 1-2.66-1.86v10.68a4.02 4.02 0 1 1-4.02-4.02c.22 0 .43.02.64.05v-2.66a6.68 6.68 0 0 0-.64-.03A6.68 6.68 0 1 0 16.6 14.6v-5.7a6.94 6.94 0 0 0 3.4.9V7.13a4.28 4.28 0 0 1-3.4-1.31Z";

function brandIcon(path: string, className: string) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d={path} />
    </svg>
  );
}

export const PLATFORM_ICON: Record<PlatformKey, React.ReactNode> = {
  x: <X className="size-[18px] text-gray-900" />,
  instagram: <img src={instagramIcon} alt="Instagram" className="size-[18px]" />,
  gallery: <GalleryThumbnails className="size-[18px] text-gray-900" />,
  linkedin: <img src={linkedinIcon} alt="LinkedIn" className="size-[18px]" />,
  facebook: brandIcon(facebookIconPath, "size-[18px] text-gray-900"),
  tiktok: brandIcon(tiktokIconPath, "size-[18px] text-gray-900"),
};

export const PLATFORM_LABEL: Record<PlatformKey, string> = {
  x: "Twitter",
  instagram: "Instagram",
  gallery: "Galerie",
  linkedin: "LinkedIn",
  facebook: "Facebook",
  tiktok: "TikTok",
};
