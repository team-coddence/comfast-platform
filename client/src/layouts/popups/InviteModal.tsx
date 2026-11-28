import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/features/auth/useAuth";
import { hasRole, useWorkspace } from "@/features/workspaces/useWorkspace";
import { InviteForm } from "@/features/settings/components/MembersSettings";

interface InviteModalProps {
  onClose: () => void;
}

export function InviteModal({ onClose }: InviteModalProps) {
  const { user } = useAuth();
  const { current } = useWorkspace();
  const canInvite = hasRole(current?.role, "admin");

  return (
    <Modal onClose={onClose} label="Inviter des membres" className="w-[480px] max-w-full overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div className="relative flex flex-col items-center gap-4 px-8 pb-6 pt-9">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 flex size-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <X className="size-3" />
        </button>
        <div className="flex items-center">
          <div className="z-10 rounded-full border-2 border-white">
            <Avatar name={user?.name ?? "?"} src={user?.avatarUrl ?? undefined} />
          </div>
          {Array.from({ length: 3 }, (_, index) => (
            <span
              key={index}
              className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-gray-300 bg-gray-50"
            />
          ))}
        </div>
        <p className="text-center text-[15px] font-semibold text-gray-900">
          {canInvite ? `Invitez votre équipe dans « ${current?.name} ».` : "Seuls les administrateurs de l'espace peuvent inviter des membres."}
        </p>
      </div>

      {canInvite && current && (
        <div className="border-t border-gray-100 px-5 py-4">
          <InviteForm workspaceId={current._id} />
        </div>
      )}
    </Modal>
  );
}
