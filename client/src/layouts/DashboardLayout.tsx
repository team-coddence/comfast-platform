import { Outlet } from "react-router-dom";
import { Sidebar } from "@/layouts/Sidebar";
import { Header } from "@/layouts/Header";
import { TimezoneModal } from "@/layouts/popups/TimezoneModal";

export function DashboardLayout() {
  return (
    // h-screen + overflow-hidden ici : la page elle-même ne scrolle jamais, seul <main>
    // défile (overflow-y-auto) — Sidebar et Header restent donc fixes à l'écran.
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto bg-[#f9f9f9]">
          <Outlet />
        </main>
      </div>
      <TimezoneModal />
    </div>
  );
}
