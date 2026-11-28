import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Package,
  ChevronDown,
  ChevronRight,
  FileText,
  LayoutDashboard,
  ChartBar,
  CreditCard,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Search,
  Users,
  X,
} from "lucide-react";
import comfastLogo from "@/assets/logo/comfast-logo.svg";
import proCrownIcon from "@/assets/icons/pro-crown.svg";
import { AddOrganizationModal } from "@/layouts/popups/AddOrganizationModal";
import { DiscoverMarketaAIPopover } from "@/layouts/popups/DiscoverMarketaAIPopover";
import { UpgradePlanModal } from "@/layouts/popups/UpgradePlanModal";
import { useAuth } from "@/features/auth/useAuth";
import { useWorkspace } from "@/features/workspaces/useWorkspace";
import { createWorkspace } from "@/features/workspaces/workspaces.api";
import { getSubscription } from "@/features/subscription/subscription.api";
import { formatDate, formatNumber } from "@/lib/format";

interface NavItem {
  label: string;
  icon: typeof LayoutDashboard;
  path?: string;
  badge?: string;
  isNew?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Analytics", icon: ChartBar, path: "/analytics" },
  { label: "Planificateur", icon: CreditCard, path: "/planificateur" },
  { label: "Marketa AI", icon: FileText, path: "/marketa-ai", isNew: true },
];

const ADMIN_ITEMS: NavItem[] = [
  { label: "Vue d'ensemble", icon: ShieldCheck, path: "/admin" },
  { label: "Utilisateurs", icon: Users, path: "/admin/users" },
  { label: "Abonnements", icon: CreditCard, path: "/admin/subscriptions" },
  { label: "Offres", icon: Package, path: "/admin/plans" },
  { label: "Configuration", icon: Settings2, path: "/admin/system" },
];

interface UsageMetric {
  label: string;
  used: number;
  total: number | null;
}

/** Actif sur la route exacte, ou sur ses sous-routes (sauf /admin, parent des autres entrées admin). */
const isActivePath = (pathname: string, path: string) =>
  pathname === path || (path !== "/admin" && pathname.startsWith(`${path}/`));

interface SidebarProps {
  /** Tiroir ouvert (sous lg uniquement ; à partir de lg la sidebar est toujours visible). */
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { workspaces, current, switchTo } = useWorkspace();
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [addOrgOpen, setAddOrgOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const workspace = current?.name ?? null;

  const subscription = useQuery({ queryKey: ["subscription"], queryFn: getSubscription, enabled: Boolean(current) });
  const usage = subscription.data?.usage;
  const plan = subscription.data?.plan;
  const usageMetrics: UsageMetric[] = usage
    ? [
        { label: "Publications", used: usage.postsPerMonth.used, total: usage.postsPerMonth.limit },
        { label: "Générations IA", used: usage.aiGenerationsPerMonth.used, total: usage.aiGenerationsPerMonth.limit },
      ]
    : [];
  const accounts = usage?.socialAccounts;

  const createOrganization = useMutation({
    mutationFn: (name: string) => createWorkspace({ name }),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      switchTo(created._id);
      setAddOrgOpen(false);
      navigate("/dashboard");
    },
  });

  const handleCreateOrganization = (name: string) => createOrganization.mutateAsync(name).then(() => undefined);

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={onClose} aria-hidden="true" />}
      {/* Sous lg : tiroir fixe qui glisse depuis la gauche et défile s'il dépasse l'écran.
          À partir de lg : colonne statique, overflow visible pour le popover Marketa AI. */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-[260px] shrink-0 flex-col items-center overflow-y-auto border-r border-gray-200 bg-white px-px pt-[11px] pb-6 transition-transform duration-200 lg:static lg:z-auto lg:translate-none lg:overflow-visible ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex min-h-full w-[239px] flex-col items-center gap-4 px-[9px]">
          <div className="flex h-[42px] w-[221px] items-center justify-between">
            <img src={comfastLogo} alt="Comfast" className="h-[28px] w-auto" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le menu"
              className="flex size-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 lg:hidden"
            >
              <X className="size-4" />
            </button>
          </div>

          {workspace && (
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => setWorkspaceOpen((open) => !open)}
                className="flex h-[54px] w-full items-center gap-2 rounded-[4px] bg-gray-100 py-2.5 pl-[9px] pr-3 text-left hover:bg-gray-200"
              >
                <span className="flex size-[31px] shrink-0 items-center justify-center rounded-full bg-black">
                  <Search className="size-3.5 text-white" />
                </span>
                <p className="flex-1 truncate text-[12px] text-[#474a4e]">{workspace}</p>
                {current?.role && <span className="sr-only">Changer d'espace de travail</span>}
                <ChevronDown className={`size-3 shrink-0 text-[#474a4e] transition-transform ${workspaceOpen ? "rotate-180" : ""}`} />
              </button>

              {workspaceOpen && (
                <div className="absolute inset-x-0 top-[58px] z-10 flex flex-col overflow-hidden rounded-md border border-gray-200 bg-white py-1 shadow-lg">
                  {workspaces.map((item) => (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => {
                        switchTo(item._id);
                        setWorkspaceOpen(false);
                      }}
                      className={`px-3 py-2 text-left text-[12px] hover:bg-gray-100 ${
                        item._id === current?._id ? "font-semibold text-gray-900" : "text-gray-600"
                      }`}
                    >
                      {item.name}
                    </button>
                  ))}
                  <div className="my-1 h-px w-full bg-gray-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceOpen(false);
                      setAddOrgOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 text-left text-[12px] font-medium text-gray-700 hover:bg-gray-100"
                  >
                    <Plus className="size-3.5" />
                    Créer une organisation
                  </button>
                </div>
              )}
            </div>
          )}

          <nav className="flex w-full flex-col gap-1">
            {NAV_ITEMS.map(({ label, icon: Icon, path, badge, isNew }) => {
              const active = path ? isActivePath(location.pathname, path) : false;
              const itemClassName = `flex h-[37px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                active ? "rounded-md bg-[#01af3e]" : "rounded-xl hover:bg-gray-100"
              }`;
              const content = (
                <>
                  <Icon className={`size-5 shrink-0 ${active ? "text-white" : "text-gray-500"}`} />
                  <span className={`flex-1 text-sm ${active ? "font-medium text-white" : "text-gray-500"}`}>{label}</span>
                  {badge && <span className={`text-[11px] font-semibold ${active ? "text-white/70" : "text-gray-400"}`}>{badge}</span>}
                  {isNew && (
                    <span className="flex items-center gap-1 rounded-sm bg-[#1070ff] px-2.5 py-1">
                      <Sparkles className="size-3 text-white" />
                      <span className="text-[8px] uppercase text-white">New</span>
                    </span>
                  )}
                </>
              );

              if (label === "Marketa AI") {
                return (
                  <div key={label} className="relative w-full">
                    <Link to={path!} onClick={onClose} className={itemClassName}>
                      {content}
                    </Link>
                    <DiscoverMarketaAIPopover onLearnMore={() => navigate("/marketa-ai")} />
                  </div>
                );
              }

              return path ? (
                <Link key={label} to={path} onClick={onClose} className={itemClassName}>
                  {content}
                </Link>
              ) : (
                <button type="button" key={label} className={itemClassName}>
                  {content}
                </button>
              );
            })}
          </nav>

          <div className="h-px w-full bg-gray-200" />

          <Link
            to="/accounts"
            onClick={onClose}
            className={`flex h-[37px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
              isActivePath(location.pathname, "/accounts") ? "rounded-md bg-[#01af3e]" : "rounded-xl hover:bg-gray-100"
            }`}
          >
            <RefreshCw className={`size-5 shrink-0 ${isActivePath(location.pathname, "/accounts") ? "text-white" : "text-gray-500"}`} />
            <span className={`flex-1 text-sm ${isActivePath(location.pathname, "/accounts") ? "font-medium text-white" : "text-gray-500"}`}>Comptes</span>
            {accounts && (
              <>
                <span className="text-[11px] text-gray-400">{accounts.limit === null ? accounts.used : `${accounts.used}/${accounts.limit}`}</span>
                {accounts.limit !== null && <AccountProgressRing used={accounts.used} total={accounts.limit} />}
              </>
            )}
          </Link>

          {user?.role === "superadmin" && (
            <nav aria-label="Super-admin" className="flex w-full flex-col gap-1">
              <p className="px-4 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Super-admin</p>
              {ADMIN_ITEMS.map(({ label, icon: Icon, path }) => {
                const active = isActivePath(location.pathname, path!);
                return (
                  <Link
                    key={path}
                    to={path!}
                    onClick={onClose}
                    className={`flex h-[37px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${active ? "rounded-md bg-[#01af3e]" : "rounded-xl hover:bg-gray-100"}`}
                  >
                    <Icon className={`size-5 shrink-0 ${active ? "text-white" : "text-gray-500"}`} />
                    <span className={`flex-1 text-sm ${active ? "font-medium text-white" : "text-gray-500"}`}>{label}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="min-h-px w-full flex-1" />

          <div className="flex w-[238px] flex-col rounded-[5px] bg-gray-100 p-4">
            <p className="w-full text-[12px] font-medium text-gray-600">{plan ? `Offre ${plan.name}` : "Offre"}</p>
            <div className="mt-4 flex w-full flex-col gap-3 pb-2">
              <Link to="/settings/billing" onClick={onClose} className="flex w-full items-center justify-between">
                <p className="text-[12px] font-semibold text-gray-900">Consommation</p>
                <ChevronRight className="size-3.5 text-gray-400" />
              </Link>
              {usageMetrics.map(({ label, used, total }) => (
                <div key={label} className="flex w-full flex-col gap-1.5">
                  <div className="flex w-full items-center justify-between text-[12px] font-medium">
                    <span className="text-gray-600">{label}</span>
                    <span className="text-gray-400">{total === null ? `${formatNumber(used)} · illimité` : `${formatNumber(used)} sur ${formatNumber(total)}`}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-1.5 rounded-full bg-gray-900"
                      style={{ width: `${total ? Math.min((used / total) * 100, 100) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
              {subscription.data && (
                <p className="w-full text-[11px] text-gray-400">Réinitialisation le {formatDate(subscription.data.periodResetsAt)}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => (subscription.data?.subscription ? navigate("/settings/billing") : setUpgradeOpen(true))}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-black text-[13px] font-semibold text-white hover:bg-gray-800"
            >
              {subscription.data?.subscription ? "Gérer l'abonnement" : "Passer à Comfast Pro"}
              <img src={proCrownIcon} alt="" className="h-[14px] w-[15px]" />
            </button>
          </div>
        </div>
      </aside>

      {/* Hors de <aside> : son `translate` (tiroir) ferait du tiroir le bloc conteneur des
          éléments `fixed`, et les modales seraient confinées à ses 260px au lieu de l'écran. */}
      {addOrgOpen && <AddOrganizationModal onClose={() => setAddOrgOpen(false)} onSubmit={handleCreateOrganization} />}
      {upgradeOpen && <UpgradePlanModal onClose={() => setUpgradeOpen(false)} />}
    </>
  );
}

function AccountProgressRing({ used, total }: { used: number; total: number }) {
  const radius = 6;
  const circumference = 2 * Math.PI * radius;
  const progress = total ? Math.min(used / total, 1) : 0;

  return (
    <svg width="14" height="14" viewBox="0 0 14 14" className="shrink-0">
      <circle cx="7" cy="7" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="2" />
      <circle
        cx="7"
        cy="7"
        r={radius}
        fill="none"
        stroke="#111827"
        strokeWidth="2"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - progress)}
        strokeLinecap="round"
        transform="rotate(-90 7 7)"
      />
    </svg>
  );
}
