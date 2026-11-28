import { Suspense, useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "@/layouts/Sidebar";
import { Header } from "@/layouts/Header";
import { TimezoneModal } from "@/layouts/popups/TimezoneModal";
import { Spinner } from "@/components/ui/Spinner";

export function DashboardLayout() {
  // Sous lg, la sidebar devient un tiroir ouvert depuis le bouton menu du header.
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    // h-dvh + overflow-hidden ici : la page elle-même ne scrolle jamais, seul <main>
    // défile (overflow-y-auto) — Sidebar et Header restent donc fixes à l'écran.
    <div className="flex h-dvh overflow-hidden">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto bg-[#f9f9f9]">
          {/* Pages chargées à la demande : la sidebar et le header restent affichés. */}
          <Suspense
            fallback={
              <div className="flex justify-center py-20" role="status" aria-label="Chargement">
                <Spinner className="size-5 text-gray-400" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
      <TimezoneModal />
    </div>
  );
}
