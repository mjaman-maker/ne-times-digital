import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ErrorBoundary } from "@/routes/misc";
import { BreakingTicker } from "./news/BreakingTicker";
import { Footer } from "./news/Footer";
import { Header } from "./news/Header";

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 bg-card px-3 py-2 rounded-md shadow"
      >
        Skip to content
      </a>
      <BreakingTicker />
      <Header />
      <main id="main" className="flex-1">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}
