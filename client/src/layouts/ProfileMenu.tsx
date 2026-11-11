import { CreditCard, FileText, LogOut, Settings, X } from "lucide-react";
import avatarPlaceholder from "@/assets/avatar-placeholder.jpg";
import memberArthur from "@/assets/avatars/member-arthur.jpg";
import memberJuma from "@/assets/avatars/member-juma.jpg";
import memberLaura from "@/assets/avatars/member-laura.jpg";

interface TeamMember {
  name: string;
  email: string;
  avatar: string;
}

// TODO: remplacer par les membres réels de l'espace de travail (API)
const TEAM_MEMBERS: TeamMember[] = [
  { name: "Juma Omondi", email: "juma@comfast.app", avatar: memberJuma },
  { name: "Arthur Taylor", email: "arthur@comfast.app", avatar: memberArthur },
  { name: "Laura Perez", email: "laura@comfast.app", avatar: memberLaura },
];

interface ProfileMenuProps {
  onClose: () => void;
  onCreateDocument?: () => void;
}

export function ProfileMenu({ onClose, onCreateDocument }: ProfileMenuProps) {
  return (
    <div className="flex w-[282px] flex-col gap-3 rounded-[7px] border border-[#e2e8f0] bg-white px-5 pb-8 pt-[15px] shadow-[0px_20px_20px_rgba(15,23,42,0.08)]">
      <div className="flex h-[37px] items-center justify-between">
        <div className="flex items-center gap-4">
          <img src={avatarPlaceholder} alt="" className="size-9 shrink-0 rounded-full object-cover" />
          <p className="font-heading text-[15px] text-[#0f172a]">Sandé Augustin (vous)</p>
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
        <p className="font-heading text-[12px] text-[#0f172a]">Team members</p>
        <div className="flex flex-col gap-4">
          {TEAM_MEMBERS.map((member) => (
            <div key={member.email} className="flex items-center gap-3">
              <img
                src={member.avatar}
                alt=""
                className="size-[30px] shrink-0 rounded-full border border-[#e2e8f0] object-cover"
              />
              <div className="flex flex-col gap-0.5 text-[12px]">
                <p className="font-heading text-[#0f172a]">{member.name}</p>
                <p className="text-[#475569]">{member.email}</p>
              </div>
            </div>
          ))}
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
      <button type="button" onClick={onClose} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left hover:bg-gray-50">
        <CreditCard className="size-5 text-gray-700" />
        <span className="flex-1 text-[15px] font-medium text-[#111112]">Subscription</span>
      </button>
      <button type="button" onClick={onClose} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left hover:bg-gray-50">
        <Settings className="size-5 text-gray-700" />
        <span className="flex-1 text-[15px] font-medium text-[#111112]">Settings</span>
      </button>

      <button type="button" onClick={onClose} className="flex w-full items-center gap-3.5 text-left">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#e2e8f0] bg-[#f1f5f9]">
          <LogOut className="size-[18px] text-gray-700" />
        </span>
        <div className="flex flex-col gap-0.5">
          <span className="text-[14px] font-semibold text-[#0f172a]">Sign out</span>
          <p className="w-[196px] text-[12px] text-[#475569]">You'll be signed out of your workspace.</p>
        </div>
      </button>
    </div>
  );
}
