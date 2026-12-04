import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ExternalLink,
  FileText,
  FolderTree,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  ScrollText,
  Settings,
  Users,
  UserCircle,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSeo } from "@/components/ui";
import { SITE } from "@/lib/site";

export function CmsLayout() {
  const { user, role, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  useSeo({ title: "CMS", noindex: true });

  const links = [
    { to: "/cms", label: "Dashboard", Icon: LayoutDashboard, end: true },
    { to: "/cms/stories", label: "Stories", Icon: FileText },
    { to: "/cms/videos", label: "Videos", Icon: Video },
    { to: "/cms/pages", label: "Pages", Icon: ScrollText },
    { to: "/cms/comments", label: "Comments", Icon: MessageSquare },
    { to: "/cms/inbox", label: "Inbox", Icon: Inbox },
    { to: "/cms/subscribers", label: "Subscribers", Icon: Mail },
    { to: "/cms/profile", label: "My profile", Icon: UserCircle },
    ...(isAdmin
      ? [
          { to: "/cms/categories", label: "Categories", Icon: FolderTree },
          { to: "/cms/team", label: "Team", Icon: Users },
          { to: "/cms/settings", label: "Settings", Icon: Settings },
        ]
      : []),
  ];

  const signOut = async () => {
    await logout();
    navigate("/cms/login");
  };

  return (
    <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[240px_1fr]">
      <aside
        className={`${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 fixed lg:sticky top-0 left-0 z-40 h-screen w-60 bg-navy-deep text-white flex flex-col transition-transform`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
          <Link to="/cms" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            <span className="inline-flex items-center justify-center h-8 w-8 bg-breaking font-black rounded-sm">
              NE
            </span>
            <span className="font-black">CMS</span>
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1" aria-label="CMS">
          {links.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <Icon size={17} aria-hidden="true" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10 space-y-1">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-white/70 hover:text-white hover:bg-white/5"
          >
            <ExternalLink size={17} /> View site
          </a>
          <div className="flex items-center gap-3 px-3 py-2">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt=""
                className="h-8 w-8 rounded-full"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="h-8 w-8 rounded-full bg-white/10 inline-flex items-center justify-center text-sm font-bold">
                {(user?.displayName || user?.email || "?").charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">
                {user?.displayName || user?.email}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-white/50">{role}</div>
            </div>
            <button
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              className="text-white/60 hover:text-white"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      <div className="min-w-0">
        <header className="lg:hidden sticky top-0 z-20 h-14 bg-card border-b border-border flex items-center gap-3 px-4">
          <button onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <span className="font-black">{SITE.shortName} CMS</span>
        </header>
        <main className="p-4 sm:p-6 lg:p-8 max-w-[1400px]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
