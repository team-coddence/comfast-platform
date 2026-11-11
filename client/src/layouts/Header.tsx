import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, CalendarDays, ChevronDown, ChevronRight, CircleQuestionMark, Search, Share } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { Modal } from "@/components/ui/Modal";
import { CalendarWindow } from "@/features/planificateur/components/CalendarWindow";
import { CreateDocumentModal } from "@/layouts/popups/CreateDocumentModal";
import { InviteModal } from "@/layouts/popups/InviteModal";
import { ProfileMenu } from "@/layouts/ProfileMenu";
import avatarPlaceholder from "@/assets/avatar-placeholder.jpg";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/analytics": "Analytics",
  "/planificateur": "Planificateur",
  "/marketa-ai": "Marketa AI",
  "/notifications": "Notifications",
};

export function Header() {
  const { pathname } = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [documentOpen, setDocumentOpen] = useState(false);

  return (
    <header className="flex h-16 shrink-0 items-center gap-10 bg-white px-[33px]">
      <div className="flex w-[243px] items-center gap-2">
        <span className="text-[13px] text-gray-500">Comfast</span>
        <ChevronRight className="size-3 text-gray-400" />
        <span className="text-[13px] font-semibold text-gray-900">{PAGE_TITLES[pathname] ?? "Dashboard"}</span>
      </div>

      <label className="flex w-[280px] items-center gap-2.5 rounded-[4px] bg-gray-100 px-3 py-2.5">
        <Search className="size-4 shrink-0 text-gray-500" />
        <input
          type="search"
          placeholder="Rechercher"
          className="flex-1 bg-transparent text-[13px] text-gray-900 outline-none placeholder:text-gray-500"
        />
        <span className="text-[11px] text-gray-400">⌘ K</span>
      </label>

      <div className="ml-auto flex items-center gap-4">
        <div className="flex items-center gap-2">
          <IconButton icon={<CircleQuestionMark className="size-[18px]" />} label="Aide" className="size-9" />
          <IconButton
            icon={<CalendarDays className="size-[18px]" />}
            label="Planificateur"
            onClick={() => setCalendarOpen(true)}
            className="size-9"
          />
          <Link
            to="/notifications"
            aria-label="Notifications"
            title="Notifications"
            className={`inline-flex size-9 shrink-0 items-center justify-center rounded-[5px] transition-colors hover:bg-gray-100 hover:text-gray-900 ${
              pathname === "/notifications" ? "bg-gray-100 text-gray-900" : "text-gray-500"
            }`}
          >
            <Bell className="size-[18px]" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="flex items-center gap-2 rounded-[5px] bg-[#22c55e] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#1ea952]"
        >
          Invite
          <Share className="size-3.5" />
        </button>

        <div className="relative">
          <button type="button" onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2">
            <img src={avatarPlaceholder} alt="Sandé Augustin" className="size-[27px] rounded-full object-cover" />
            <ChevronDown className={`size-3.5 text-gray-500 transition-transform ${profileOpen ? "rotate-180" : ""}`} />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-[38px] z-10">
              <ProfileMenu
                onClose={() => setProfileOpen(false)}
                onCreateDocument={() => {
                  setProfileOpen(false);
                  setDocumentOpen(true);
                }}
              />
            </div>
          )}
        </div>
      </div>
      {calendarOpen && (
        <Modal onClose={() => setCalendarOpen(false)}>
          <CalendarWindow variant="modal" />
        </Modal>
      )}
      {inviteOpen && <InviteModal onClose={() => setInviteOpen(false)} />}
      {documentOpen && <CreateDocumentModal onClose={() => setDocumentOpen(false)} />}
    </header>
  );
}
