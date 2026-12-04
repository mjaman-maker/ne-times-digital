import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, Moon, Search, Sun, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSite } from "@/contexts/SiteContext";
import { SITE } from "@/lib/site";

const THEME_KEY = "net:theme";

function initialDark(): boolean {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) return saved === "dark";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2 select-none">
      <span
        className={`inline-flex items-center justify-center h-9 w-9 text-white font-black text-lg rounded-sm ${
          light ? "bg-breaking" : "bg-navy"
        }`}
      >
        NE
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-black text-xl tracking-tight ${light ? "text-white" : "text-navy dark:text-foreground"}`}
        >
          {SITE.shortName}
          <span className="text-breaking">.</span>
        </span>
        <span
          className={`text-[10px] uppercase tracking-[0.22em] font-semibold ${
            light ? "text-white/60" : "text-muted-foreground"
          }`}
        >
          {SITE.tagline}
        </span>
      </span>
    </span>
  );
}

export function Header() {
  const { categories, settings } = useSite();
  const { user, isStaff, logout } = useAuth();
  const [dark, setDark] = useState(initialDark);
  // Menus remember the page they were opened on, so they close on navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [searchOn, setSearchOn] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const open = openOn === location.pathname;
  const searchOpen = searchOn === location.pathname;
  const setOpen = (v: boolean) => setOpenOn(v ? location.pathname : null);
  const setSearchOpen = (v: boolean) => setSearchOn(v ? location.pathname : null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [dark]);

  const toggleTheme = () => {
    setDark((d) => {
      localStorage.setItem(THEME_KEY, d ? "light" : "dark");
      return !d;
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setSearchQuery("");
  };

  const nav = [
    { to: "/latest", label: "Top Stories" },
    ...categories.filter((c) => c.inNav).map((c) => ({ to: `/category/${c.id}`, label: c.name })),
    { to: "/videos", label: "Video" },
    { to: "/trending", label: "Trending" },
    { to: "/opinion", label: "Opinion" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-card/95 backdrop-blur border-b border-border">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex items-center justify-between gap-2 py-3">
          <button
            className="lg:hidden p-2 -ml-2 text-foreground"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>

          <Link to="/" aria-label={`${SITE.name} home`}>
            <Logo />
          </Link>

          <div className="flex items-center gap-1">
            <form onSubmit={handleSearch} role="search" className="flex items-center">
              <label htmlFor="site-search" className="sr-only">
                Search stories
              </label>
              <input
                id="site-search"
                type="search"
                placeholder="Search…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${searchOpen ? "block absolute left-4 right-4 top-full mt-1 z-50 shadow-lg" : "hidden"} md:static md:mt-0 md:shadow-none md:block bg-muted text-foreground text-sm rounded-md px-3 py-2 md:py-1.5 focus:outline-none focus:ring-2 focus:ring-breaking md:w-48`}
              />
              <button
                type={searchOpen || searchQuery ? "submit" : "button"}
                onClick={(e) => {
                  if (window.innerWidth < 768 && !searchOpen) {
                    e.preventDefault();
                    setSearchOpen(true);
                    setTimeout(() => document.getElementById("site-search")?.focus(), 0);
                  }
                }}
                className="p-2 text-muted-foreground hover:text-foreground"
                aria-label="Search"
              >
                <Search size={18} />
              </button>
            </form>
            <button
              className="p-2 text-muted-foreground hover:text-foreground"
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              onClick={toggleTheme}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {user && (
              <div className="hidden sm:flex items-center gap-1">
                {isStaff && (
                  <Link
                    to="/cms"
                    className="px-2 py-1 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground"
                  >
                    CMS
                  </Link>
                )}
                <button
                  onClick={() => logout()}
                  title={`Signed in as ${user.displayName ?? user.email}. Sign out`}
                  className="p-1 rounded-full hover:ring-2 hover:ring-border"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="h-7 w-7 rounded-full"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <LogOut size={18} className="text-muted-foreground" />
                  )}
                  <span className="sr-only">Sign out</span>
                </button>
              </div>
            )}
            {settings.liveTvUrl && (
              <a
                href={settings.liveTvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 hidden sm:inline-flex items-center gap-1.5 bg-breaking text-breaking-foreground px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm hover:opacity-90"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-white pulse-dot" aria-hidden="true" />
                Live TV
              </a>
            )}
          </div>
        </div>

        <nav
          aria-label="Sections"
          className={`${open ? "flex" : "hidden"} lg:flex flex-col lg:flex-row gap-1 lg:gap-6 py-2 lg:py-0 border-t lg:border-t-0 border-border lg:items-center overflow-x-auto`}
        >
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `text-sm font-semibold py-2 lg:py-3 whitespace-nowrap border-b-2 transition-colors hover:text-breaking hover:border-breaking ${
                  isActive
                    ? "text-breaking border-breaking"
                    : "text-foreground/80 border-transparent"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
          {settings.liveTvUrl && (
            <a
              href={settings.liveTvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:hidden text-sm font-semibold py-2 text-breaking"
            >
              Live TV
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
