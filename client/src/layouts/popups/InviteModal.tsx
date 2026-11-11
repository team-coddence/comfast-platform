import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import avatarPlaceholder from "@/assets/avatar-placeholder.jpg";

const PENDING_SEATS = 3;
const INVITE_LINK = "https://comfast.app/invite/coddence-workspace";

interface InviteModalProps {
  onClose: () => void;
}

export function InviteModal({ onClose }: InviteModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(INVITE_LINK);
    } catch {
      // Presse-papiers indisponible (permissions navigateur)
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Modal onClose={onClose} className="w-[400px] max-w-[95vw] overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div className="flex flex-col items-center gap-4 px-8 pb-7 pt-9">
        <div className="flex items-center">
          <img
            src={avatarPlaceholder}
            alt=""
            className="z-10 size-11 shrink-0 rounded-full border-2 border-white object-cover"
          />
          {Array.from({ length: PENDING_SEATS }, (_, index) => (
            <span
              key={index}
              className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-gray-300 bg-gray-50"
            />
          ))}
        </div>
        <p className="text-center text-[15px] font-semibold text-gray-900">
          Welcome! Invite {PENDING_SEATS} people to the community with priority access.
        </p>
      </div>

      <div className="bg-black px-5 py-4">
        <button
          type="button"
          onClick={handleCopy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-[13px] font-semibold text-gray-900 transition-opacity hover:opacity-90"
        >
          {copied ? (
            <>
              <Check className="size-3.5" />
              Copié !
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              Copy link
            </>
          )}
        </button>
      </div>
    </Modal>
  );
}
