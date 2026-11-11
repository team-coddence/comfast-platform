import { useState } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PLATFORM_ICON, PLATFORM_LABEL } from "@/features/dashboard/components/platformIconMap";
import type { PlatformKey } from "@/features/dashboard/types";

const PLATFORMS: PlatformKey[] = ["instagram", "facebook", "linkedin", "tiktok", "x"];

interface ChoosePlatformModalProps {
  onClose: () => void;
  // TODO: brancher sur le vrai flux OAuth (redirection vers la plateforme, callback, stockage du token).
  onConnect?: (platform: PlatformKey) => void;
}

export function ChoosePlatformModal({ onClose, onConnect }: ChoosePlatformModalProps) {
  const [selected, setSelected] = useState<PlatformKey | null>(null);

  const handleConnect = () => {
    if (!selected) return;
    onConnect?.(selected);
    onClose();
  };

  return (
    <Modal
      onClose={onClose}
      className="w-[620px] max-w-[95vw] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
    >
      <div className="flex items-center justify-between px-5 pb-3 pt-4">
        <p className="text-[15px] font-semibold text-gray-900">Choisi une plateforme</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <X className="size-3" />
        </button>
      </div>

      <div className="grid grid-cols-5 gap-3 px-5 pb-5">
        {PLATFORMS.map((platform) => {
          const isSelected = selected === platform;
          return (
            <button
              type="button"
              key={platform}
              onClick={() => setSelected(platform)}
              aria-pressed={isSelected}
              className={`flex h-[92px] flex-col items-start gap-2.5 rounded-lg bg-gray-900 p-3 text-left transition-all ${
                isSelected ? "ring-2 ring-[#01af3e]" : "hover:bg-gray-800"
              }`}
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-white/10 text-white">
                {PLATFORM_ICON[platform]}
              </span>
              <span className="text-[11px] leading-tight text-white/70">Publier sur {PLATFORM_LABEL[platform]}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 bg-gray-900 px-5 py-4">
        <div>
          <p className="text-[13px] font-semibold text-white">Connexion requise</p>
          <p className="text-[12px] text-white/60">
            Vous allez être redirigé vers la plateforme sélectionnée pour connecter votre compte en toute sécurité.
          </p>
        </div>
        <button
          type="button"
          onClick={handleConnect}
          disabled={!selected}
          className="shrink-0 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-gray-900 transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          Connecter mon compte
        </button>
      </div>
    </Modal>
  );
}
