import { NavLink, Navigate, useParams } from "react-router-dom";
import { CreditCard, Lock, User, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { ProfileSettings } from "@/features/settings/components/ProfileSettings";
import { SecuritySettings } from "@/features/settings/components/SecuritySettings";
import { MembersSettings } from "@/features/settings/components/MembersSettings";
import { BillingSettings } from "@/features/settings/components/BillingSettings";

const TABS = [
  { key: "profile", label: "Profil", icon: User, element: <ProfileSettings /> },
  { key: "security", label: "Sécurité", icon: Lock, element: <SecuritySettings /> },
  { key: "members", label: "Membres", icon: Users, element: <MembersSettings /> },
  { key: "billing", label: "Abonnement", icon: CreditCard, element: <BillingSettings /> },
];

/** Paramètres : menu latéral (au-dessus sur mobile) + section active. */
export function SettingsPage() {
  const { tab = "profile" } = useParams();
  const active = TABS.find((item) => item.key === tab);
  if (!active) return <Navigate to="/settings/profile" replace />;

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader title="Paramètres" description="Votre compte, votre espace de travail et votre abonnement." />
      <div className="flex flex-col gap-4 px-4 md:px-8 lg:flex-row lg:gap-8">
        <nav aria-label="Sections des paramètres" className="flex shrink-0 gap-1 overflow-x-auto lg:w-[200px] lg:flex-col">
          {TABS.map(({ key, label, icon: Icon }) => (
            <NavLink
              key={key}
              to={`/settings/${key}`}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-[13px] transition-colors ${isActive ? "bg-white font-semibold text-gray-900 ring-1 ring-gray-200" : "text-gray-500 hover:bg-gray-100"}`
              }
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <section className="min-w-0 flex-1">{active.element}</section>
      </div>
    </div>
  );
}
