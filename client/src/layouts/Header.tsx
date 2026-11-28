import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarDays, ChevronDown, ChevronRight, CircleQuestionMark, Menu, Search, Share } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { Modal } from "@/components/ui/Modal";
import { CalendarWindow } from "@/features/planificateur/components/CalendarWindow";
import { CreateDocumentModal } from "@/layouts/popups/CreateDocumentModal";
import { InviteModal } from "@/layouts/popups/InviteModal";
import { ProfileMenu } from "@/layouts/ProfileMenu";
import { useAuth } from "@/features/auth/useAuth";
import { getUnreadCount } from "@/features/notifications/api/notifications.api";
import { initials } from "@/lib/format";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/analytics": "Analytics",
  "/planificateur": "Planificateur",
  "/marketa-ai": "Marketa AI",
  "/notifications": "Notifications",
  "/accounts": "Comptes sociaux",
  "/settings": "Paramètres",
  "/admin": "Super-admin",
  "/admin/users": "Utilisateurs",
  "/admin/subscriptions": "Abonnements",
  "/admin/plans": "Offres",
  "/admin/system": "Configuration",
};

const pageTitle = (pathname: string) =>
  PAGE_TITLES[pathname] ?? PAGE_TITLES[`/${pathname.split("/")[1]}`] ?? "Dashboard";

interface HeaderProps {
  /** Ouvre la sidebar en tiroir (bouton visible sous lg uniquement). */
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  // Toutes les minutes : la cloche signale les publications mises en ligne ou échouées.
  const unread = useQuery({ queryKey: ["notifications", "unread-count"], queryFn: getUnreadCount, refetchInterval: 60_000 });
  const [profileOpen, setProfileOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [documentOpen, setDocumentOpen] = useState(false);

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 bg-white px-4 sm:px-6 md:gap-6 xl:gap-10 xl:px-[33px]">
      <IconButton icon={<Menu className="size-5" />} label="Ouvrir le menu" onClick={onMenuClick} className="-ml-2 lg:hidden" />

      <div className="flex min-w-0 items-center gap-2 xl:w-[243px] xl:shrink-0">
        <span className="hidden text-[13px] text-gray-500 sm:inline">Comfast</span>
        <ChevronRight className="hidden size-3 shrink-0 text-gray-400 sm:block" />
        <span className="truncate text-[13px] font-semibold text-gray-900">{pageTitle(pathname)}</span>
      </div>

      {/* flex-1 + max-w : c'est la recherche qui rétrécit quand le header manque de place, pas le titre. */}
      <label className="hidden min-w-0 max-w-[280px] flex-1 items-center gap-2.5 rounded-[4px] bg-gray-100 px-3 py-2.5 lg:flex">
        <Search className="size-4 shrink-0 text-gray-500" />
        <input
          type="search"
          placeholder="Rechercher"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-gray-900 outline-none placeholder:text-gray-500"
        />
        <span className="shrink-0 text-[11px] whitespace-nowrap text-gray-400">⌘ K</span>
      </label>

      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="flex items-center gap-1 sm:gap-2">
          <a
            href="mailto:support@comfast.app"
            aria-label="Aide"
            title="Aide"
            className="hidden size-9 shrink-0 items-center justify-center rounded-[5px] text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 sm:inline-flex"
          >
            <CircleQuestionMark className="size-[18px]" />
          </a>
          <IconButton
            icon={<CalendarDays className="size-[18px]" />}
            label="Planificateur"
            onClick={() => setCalendarOpen(true)}
            className="size-9"
          />
          <Link
            to="/notifications"
            aria-label={unread.data ? `Notifications (${unread.data} non lues)` : "Notifications"}
            title="Notifications"
            className={`relative inline-flex size-9 shrink-0 items-center justify-center rounded-[5px] transition-colors hover:bg-gray-100 hover:text-gray-900 ${
              pathname === "/notifications" ? "bg-gray-100 text-gray-900" : "text-gray-500"
            }`}
          >
            <Bell className="size-[18px]" />
            {Boolean(unread.data) && (
              <span className="absolute right-1 top-1 flex min-w-[15px] items-center justify-center rounded-full bg-[#ef4444] px-1 text-[9px] font-semibold leading-[15px] text-white">
                {unread.data! > 9 ? "9+" : unread.data}
              </span>
            )}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          aria-label="Inviter"
          className="flex items-center gap-2 rounded-[5px] bg-[#22c55e] px-3 py-2.5 text-[13px] font-semibold text-white hover:bg-[#1ea952] sm:px-4"
        >
          <span className="hidden sm:inline">Inviter</span>
          <Share className="size-3.5" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-label="Menu du profil"
            aria-expanded={profileOpen}
            className="flex items-center gap-2"
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="size-[27px] rounded-full object-cover" />
            ) : (
              <span className="flex size-[27px] items-center justify-center rounded-full bg-gray-900 text-[10px] font-semibold text-white">
                {user ? initials(user.name) : ""}
              </span>
            )}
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
