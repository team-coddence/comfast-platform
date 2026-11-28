import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import comfastLogo from "@/assets/logo/comfast-logo.svg";

interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Carte centrée pour connexion, inscription, mot de passe oublié, invitations. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-[#f9f9f9] px-4 py-10 sm:justify-center">
      <Link to="/" className="mb-8" aria-label="Accueil Comfast">
        <img src={comfastLogo} alt="Comfast" className="h-[30px] w-auto" />
      </Link>
      <main className="w-full max-w-[420px] rounded-xl border border-gray-200 bg-white p-6 shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)] sm:p-8">
        <h1 className="text-[22px] text-gray-900">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[13px] text-gray-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </main>
      {footer && <div className="mt-6 text-center text-[13px] text-gray-500">{footer}</div>}
    </div>
  );
}
