import { useCallback, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { ToastContext, type ToastTone } from "@/components/ui/ToastContext";

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

const ICONS = {
  success: <CheckCircle2 className="size-4 shrink-0 text-[#01af3e]" />,
  error: <XCircle className="size-4 shrink-0 text-red-500" />,
  info: <Info className="size-4 shrink-0 text-[#1070ff]" />,
};

/** Confirmations après création / modification / suppression, en bas à droite. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);

  const show = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = ++nextId.current;
      setToasts((current) => [...current.slice(-3), { id, message, tone }]);
      setTimeout(() => dismiss(id), tone === "error" ? 6000 : 3500);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({ show, success: (message: string) => show(message, "success"), error: (message: string) => show(message, "error") }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tone === "error" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-lg border border-gray-200 bg-white px-3.5 py-3 text-[13px] text-gray-800 shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
          >
            {ICONS[toast.tone]}
            <p className="flex-1">{toast.message}</p>
            <button type="button" onClick={() => dismiss(toast.id)} aria-label="Fermer" className="text-gray-400 hover:text-gray-700">
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
