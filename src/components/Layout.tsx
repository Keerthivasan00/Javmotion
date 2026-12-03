import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { SearchModal } from "./SearchModal";
import { Toast } from "./Toast";
import { DeviceNotice } from "./DeviceNotice";

export function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-primary"
      >
        Skip to main content
      </a>
      <Navbar />
      <div className="relative flex min-h-0 flex-1">
        <Sidebar />
        <main id="main-content" tabIndex={-1} ref={mainRef} className="relative min-w-0 flex-1 overflow-y-auto overflow-x-hidden outline-none">
          <Outlet />
        </main>
      </div>
      <SearchModal />
      <Toast />
      <DeviceNotice />
    </div>
  );
}
