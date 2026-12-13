import { Link, useRouterState } from "@tanstack/react-router";
import { Home, ScanText, MessagesSquare, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/decode", label: "Decode", icon: ScanText },
  { to: "/simulator", label: "Simulator", icon: MessagesSquare },
  { to: "/rizz", label: "Spark", icon: Sparkles },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const activeTab = (to: (typeof tabs)[number]["to"]) =>
    to === "/" ? pathname === "/" : pathname.startsWith(to);

  return (
    <div className="app-shell min-h-screen w-full" style={{ backgroundColor: "#0B0B0B" }}>
      <div className="app-frame relative w-full min-h-screen flex flex-col">
        {/* ambient animated gold aurora */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[420px] aurora"
            style={{
              background: "radial-gradient(closest-side, rgba(241,229,172,0.16), transparent 70%)",
            }}
          />
          <div
            className="absolute top-1/3 -right-24 w-[360px] h-[360px] aurora"
            style={{
              animationDelay: "-6s",
              background: "radial-gradient(closest-side, rgba(201,162,39,0.14), transparent 70%)",
            }}
          />
        </div>

        <header className="app-header relative z-10 px-6">
          <div className="app-header-inner">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-gold tracking-[0.28em] text-xl font-light font-display select-none"
            >
              <span>DUO</span>
              <span aria-hidden className="text-base tracking-normal">
                💛
              </span>
              <span className="rounded-full border border-gold/25 bg-gold/10 px-2 py-0.5 text-[10px] font-sans font-medium uppercase tracking-[0.18em] text-gold/85">
                Couples
              </span>
            </Link>
            <nav className="desktop-nav" aria-label="Main navigation">
              {tabs.map((t) => {
                const active = activeTab(t.to);
                const Icon = t.icon;
                return (
                  <Link
                    key={t.to}
                    to={t.to}
                    className="desktop-nav-link"
                    aria-current={active ? "page" : undefined}
                    style={{
                      color: active ? "#0B0B0B" : "#A0A0A0",
                      backgroundColor: active ? "#F1E5AC" : "transparent",
                    }}
                  >
                    <Icon size={17} strokeWidth={2} />
                    <span>{t.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>

        <main
          className={`app-main app-main-${pathname === "/" ? "home" : pathname.slice(1)} relative z-10 flex-1 animate-fade-in`}
        >
          {children}
        </main>

        <nav
          className="mobile-nav fixed bottom-0 left-1/2 -translate-x-1/2 w-full px-4 pb-5 pt-2 z-20"
          aria-label="Main navigation"
        >
          <div
            className="card-surface flex items-center justify-around px-3 py-3 rounded-full"
            style={{ background: "rgba(15,15,15,0.85)", backdropFilter: "blur(24px)" }}
          >
            {tabs.map((t) => {
              const active = activeTab(t.to);
              const Icon = t.icon;
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-full transition-all"
                  style={{
                    color: active ? "#0B0B0B" : "#A0A0A0",
                    backgroundColor: active ? "#F1E5AC" : "transparent",
                  }}
                >
                  <Icon size={18} strokeWidth={2} />
                  <span className="text-[10px] tracking-wider uppercase font-medium">
                    {t.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
