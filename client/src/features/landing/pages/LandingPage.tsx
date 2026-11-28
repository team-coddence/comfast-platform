import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Sparkles, Users } from "lucide-react";
import comfastLogo from "@/assets/logo/comfast-logo.svg";
import { useAuth } from "@/features/auth/useAuth";
import { listPlans } from "@/features/subscription/subscription.api";
import { PlanCard } from "@/features/subscription/PlanCard";
import { CycleToggle } from "@/features/subscription/CycleToggle";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/shared/ErrorState";

const FEATURES = [
  { icon: CalendarDays, title: "Un calendrier pour tous vos réseaux", text: "Planifiez vos publications LinkedIn, Instagram, Facebook, X et TikTok depuis un seul calendrier." },
  { icon: Sparkles, title: "Marketa AI", text: "Générez vos textes et visuels en quelques secondes, dans le ton de votre marque." },
  { icon: Users, title: "Travail en équipe", text: "Invitez vos collègues ou vos clients, avec des rôles adaptés à chacun." },
];

export function LandingPage() {
  const { user } = useAuth();
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const plans = useQuery({ queryKey: ["plans"], queryFn: listPlans });

  return (
    <div className="min-h-dvh bg-[#f9f9f9]">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
          <img src={comfastLogo} alt="Comfast" className="h-[28px] w-auto" />
          <nav className="flex items-center gap-2">
            {user ? (
              <Link to="/dashboard" className="rounded-md bg-[#01af3e] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#019636]">
                Accéder au tableau de bord
              </Link>
            ) : (
              <>
                <Link to="/register" className="hidden rounded-md px-3.5 py-2 text-[13px] font-semibold text-gray-700 hover:bg-gray-100 sm:inline-flex">
                  Créer un compte
                </Link>
                <Link to="/login" className="rounded-md bg-[#01af3e] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#019636]">
                  Se connecter
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 pt-16 pb-14 text-center md:px-8 md:pt-24">
          <span className="flex items-center gap-1.5 rounded-sm bg-[#1070ff] px-2.5 py-1">
            <Sparkles className="size-3 text-white" />
            <span className="text-[10px] font-semibold uppercase text-white">Nouveau · Marketa AI</span>
          </span>
          <h1 className="max-w-3xl text-[32px] leading-tight text-gray-900 sm:text-[44px]">
            Toutes vos publications sur les réseaux sociaux, planifiées au même endroit.
          </h1>
          <p className="max-w-xl text-[15px] text-gray-500">
            Comfast aide les entrepreneurs, les PME et les agences à préparer, planifier et publier leur contenu, sans jongler entre cinq applications.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link to={user ? "/dashboard" : "/register"} className="rounded-md bg-[#01af3e] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#019636]">
              {user ? "Ouvrir Comfast" : "Commencer gratuitement"}
            </Link>
            {!user && (
              <Link to="/login" className="rounded-md border border-gray-200 bg-white px-5 py-2.5 text-[14px] font-semibold text-gray-900 hover:bg-gray-50">
                Se connecter
              </Link>
            )}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 pb-16 md:grid-cols-3 md:px-8">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex flex-col gap-3 rounded-md border border-gray-200 bg-white p-5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-gray-100">
                <Icon className="size-4 text-gray-900" />
              </span>
              <p className="text-[14px] font-semibold text-gray-900">{title}</p>
              <p className="text-[13px] text-gray-500">{text}</p>
            </div>
          ))}
        </section>

        <section id="offres" className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 pb-20 md:px-8">
          <div className="flex flex-col items-center gap-2 text-center">
            <h2 className="text-[26px] text-gray-900">Des offres simples, en FCFA</h2>
            <p className="text-[13px] text-gray-500">Commencez gratuitement, passez à l'offre supérieure quand vous en avez besoin.</p>
          </div>
          <CycleToggle value={cycle} onChange={setCycle} />
          {plans.isPending ? (
            <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-[320px]" />
              ))}
            </div>
          ) : plans.isError ? (
            <div className="w-full">
              <ErrorState error={plans.error} onRetry={() => plans.refetch()} title="Impossible de charger les offres" />
            </div>
          ) : (
            <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
              {plans.data.map((plan) => (
                <PlanCard
                  key={plan._id}
                  plan={plan}
                  cycle={cycle}
                  action={
                    <Link
                      to={user ? "/settings/billing" : "/register"}
                      className={`w-full rounded-md py-2 text-center text-[13px] font-semibold ${plan.highlighted ? "bg-[#1070ff] text-white hover:bg-[#0d5fdb]" : "bg-gray-900 text-white hover:bg-gray-800"}`}
                    >
                      {plan.priceMonthly === 0 ? "Commencer" : "Choisir cette offre"}
                    </Link>
                  }
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-[12px] text-gray-400 sm:flex-row md:px-8">
          <p>© {new Date().getFullYear()} Comfast. Tous droits réservés.</p>
          <Link to="/login" className="hover:text-gray-700">
            Se connecter
          </Link>
        </div>
      </footer>
    </div>
  );
}
