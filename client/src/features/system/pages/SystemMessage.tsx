import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import comfastLogo from "@/assets/logo/comfast-logo.svg";

interface SystemMessageProps {
  icon: LucideIcon;
  code?: string;
  title: string;
  message: string;
  action?: ReactNode;
  /** Dans le layout de l'application (sans logo, sans plein écran). */
  embedded?: boolean;
}

/** Gabarit commun des pages 404, 403, 500 et maintenance. */
export function SystemMessage({ icon: Icon, code, title, message, action, embedded }: SystemMessageProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-4 px-4 text-center ${embedded ? "py-20" : "min-h-dvh bg-[#f9f9f9]"}`}>
      {!embedded && <img src={comfastLogo} alt="Comfast" className="mb-4 h-[28px] w-auto" />}
      <span className="flex size-12 items-center justify-center rounded-full bg-gray-100">
        <Icon className="size-6 text-gray-500" />
      </span>
      {code && <p className="text-[12px] font-semibold tracking-widest text-gray-400">ERREUR {code}</p>}
      <h1 className="text-[22px] text-gray-900">{title}</h1>
      <p className="max-w-sm text-[13px] text-gray-500">{message}</p>
      {action}
    </div>
  );
}
