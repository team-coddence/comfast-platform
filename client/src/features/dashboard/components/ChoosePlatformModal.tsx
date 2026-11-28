import { useState } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PLATFORM_ICON, PLATFORM_LABEL } from "@/features/dashboard/components/platformIconMap";
import { getConnectUrl } from "@/features/accounts/accounts.api";
import { toServerPlatforms } from "@/lib/platforms";
import { errorMessage } from "@/lib/axios";
import type { PlatformKey } from "@/features/dashboard/types";

const PLATFORMS: PlatformKey[] = ["instagram", "facebook", "linkedin", "tiktok", "x"];

interface ChoosePlatformModalProps {
  onClose: () => void;
}

/** Redirige vers l'autorisation OAuth du réseau choisi (via Zernio) ; le retour se fait sur /accounts. */
export function ChoosePlatformModal({ onClose }: ChoosePlatformModalProps) {
  const [selected, setSelected] = useState<PlatformKey | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async () => {
    if (!selected) return;
    setConnecting(true);
    setError(null);
    try {
      window.location.assign(await getConnectUrl(toServerPlatforms([selected])[0]));
    } catch (caught) {
      setError(errorMessage(caught));
      setConnecting(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      className="w-[620px] max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
    >
      <div className="flex items-center justify-between px-5 pb-3 pt-4">
        <p className="text-[15px] font-semibold text-gray-900">Choisissez une plateforme</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <X className="size-3" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-3 md:grid-cols-5">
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

      {error && (
        <p role="alert" className="mx-5 mb-4 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col items-start gap-4 bg-gray-900 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold text-white">Connexion requise</p>
          <p className="text-[12px] text-white/60">
            Vous allez être redirigé vers la plateforme sélectionnée pour connecter votre compte en toute sécurité.
          </p>
        </div>
        <button
          type="button"
          onClick={handleConnect}
          disabled={!selected || connecting}
          className="shrink-0 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-gray-900 transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {connecting ? "Redirection…" : "Connecter mon compte"}
        </button>
      </div>
    </Modal>
  );
}
