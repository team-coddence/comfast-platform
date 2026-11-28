import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, FileText, LogOut, Settings, ShieldCheck, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/features/auth/useAuth";
import { useWorkspace } from "@/features/workspaces/useWorkspace";
import { listMembers } from "@/features/workspaces/workspaces.api";

const VISIBLE_MEMBERS = 3;

interface ProfileMenuProps {
  onClose: () => void;
  onCreateDocument?: () => void;
}

export function ProfileMenu({ onClose, onCreateDocument }: ProfileMenuProps) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { current } = useWorkspace();
  const members = useQuery({
    queryKey: ["members", current?._id],
    queryFn: () => listMembers(current!._id),
    enabled: Boolean(current),
  });

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const handleSignOut = async () => {
    onClose();
    await signOut();
    // Rechargement complet : aucune donnée ni destination de la session précédente ne subsiste.
    window.location.assign("/login");
  };

  const others = (members.data ?? []).filter((member) => member.user && member.user._id !== user?._id);

  return (
    <div className="flex w-[282px] flex-col gap-3 rounded-[7px] border border-[#e2e8f0] bg-white px-5 pb-8 pt-[15px] shadow-[0px_20px_20px_rgba(15,23,42,0.08)]">
      <div className="flex h-[37px] items-center justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={user?.name ?? "?"} src={user?.avatarUrl ?? undefined} size="sm" />
          <div className="flex min-w-0 flex-col">
            <p className="truncate font-heading text-[15px] text-[#0f172a]">{user?.name} (vous)</p>
            <p className="truncate text-[11px] text-[#475569]">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f1f5f9] hover:bg-gray-200"
        >
          <X className="size-4 text-gray-500" />
        </button>
      </div>

      <div className="h-px w-full bg-[#e2e8f0]" />

      <div className="flex flex-col gap-4">
        <p className="font-heading text-[12px] text-[#0f172a]">Membres de l'équipe</p>
        <div className="flex flex-col gap-4">
          {members.isPending &&
            Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="size-[30px] rounded-full" />
                <Skeleton className="h-4 w-36" />
              </div>
            ))}
          {members.isSuccess && others.length === 0 && <p className="text-[12px] text-[#475569]">Vous êtes seul dans cet espace pour le moment.</p>}
          {others.slice(0, VISIBLE_MEMBERS).map((member) => (
            <div key={member._id} className="flex items-center gap-3">
              <Avatar name={member.user!.name} src={member.user!.avatarUrl ?? undefined} size="sm" />
              <div className="flex min-w-0 flex-col gap-0.5 text-[12px]">
                <p className="truncate font-heading text-[#0f172a]">{member.user!.name}</p>
                <p className="truncate text-[#475569]">{member.user!.email}</p>
              </div>
            </div>
          ))}
          {members.isSuccess && (
            <button type="button" onClick={() => go("/settings/members")} className="self-start text-[12px] font-medium text-[#1070ff] hover:underline">
              {others.length > VISIBLE_MEMBERS ? `Voir les ${others.length} membres` : "Gérer les membres"}
            </button>
          )}
        </div>
      </div>

      <div className="h-px w-full bg-[#e2e8f0]" />

      <button
        type="button"
        onClick={onCreateDocument}
        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left hover:bg-gray-50"
      >
        <FileText className="size-5 text-gray-700" />
        <span className="flex-1 text-[15px] font-medium text-[#111112]">Créer un document</span>
      </button>
      <button type="button" onClick={() => go("/settings/billing")} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left hover:bg-gray-50">
        <CreditCard className="size-5 text-gray-700" />
        <span className="flex-1 text-[15px] font-medium text-[#111112]">Abonnement</span>
      </button>
      <button type="button" onClick={() => go("/settings/profile")} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left hover:bg-gray-50">
        <Settings className="size-5 text-gray-700" />
        <span className="flex-1 text-[15px] font-medium text-[#111112]">Paramètres</span>
      </button>
      {user?.role === "superadmin" && (
        <button type="button" onClick={() => go("/admin")} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left hover:bg-gray-50">
          <ShieldCheck className="size-5 text-gray-700" />
          <span className="flex-1 text-[15px] font-medium text-[#111112]">Super-admin</span>
        </button>
      )}

      <button type="button" onClick={handleSignOut} className="flex w-full items-center gap-3.5 text-left">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#e2e8f0] bg-[#f1f5f9]">
          <LogOut className="size-[18px] text-gray-700" />
        </span>
        <div className="flex flex-col gap-0.5">
          <span className="text-[14px] font-semibold text-[#0f172a]">Se déconnecter</span>
          <p className="w-[196px] text-[12px] text-[#475569]">Vous serez déconnecté de votre espace de travail.</p>
        </div>
      </button>
    </div>
  );
}
