import { Link } from "react-router-dom";
import { Rss } from "lucide-react";
import { useSite } from "@/contexts/SiteContext";
import { SITE } from "@/lib/site";
import { Logo } from "./Header";
import { Facebook, Instagram, WhatsApp, XLogo, Youtube } from "./icons";

export function Footer() {
  const { categories, settings } = useSite();
  const socials = [
    { href: settings.socials.facebook, label: "Facebook", Icon: Facebook },
    { href: settings.socials.x, label: "X (Twitter)", Icon: XLogo },
    { href: settings.socials.youtube, label: "YouTube", Icon: Youtube },
    { href: settings.socials.instagram, label: "Instagram", Icon: Instagram },
    { href: settings.socials.whatsapp, label: "WhatsApp channel", Icon: WhatsApp },
  ].filter((s) => s.href);

  const columns = [
    {
      h: "Sections",
      links: [
        ...categories
          .filter((c) => c.inNav)
          .map((c) => ({ to: `/category/${c.id}`, label: c.name })),
        { to: "/opinion", label: "Opinion" },
        { to: "/videos", label: "Video" },
      ],
    },
    {
      h: "Company",
      links: [
        { to: "/page/about", label: "About Us" },
        { to: "/contact", label: "Contact" },
        { to: "/contact?kind=tip", label: "Send a News Tip" },
        { to: "/page/advertise", label: "Advertise With Us" },
        { to: "/contact?kind=reporter", label: "Join as a Reporter" },
        { to: "/page/careers", label: "Careers" },
      ],
    },
    {
      h: "Legal",
      links: [
        { to: "/page/privacy", label: "Privacy Policy" },
        { to: "/page/terms", label: "Terms of Use" },
        { to: "/page/cookies", label: "Cookie Policy" },
        { to: "/page/editorial-standards", label: "Editorial Standards" },
      ],
    },
  ];

  return (
    <footer className="bg-navy-deep text-white mt-10">
      <div className="mx-auto max-w-7xl px-4 py-12 grid sm:grid-cols-2 md:grid-cols-4 gap-10">
        <div>
          <Link to="/" aria-label={`${SITE.name} home`}>
            <Logo light />
          </Link>
          <p className="mt-4 text-sm text-white/70 leading-relaxed">{SITE.description}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {socials.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="h-9 w-9 inline-flex items-center justify-center border border-white/15 rounded-sm hover:bg-breaking hover:border-breaking transition-colors"
              >
                <Icon size={15} />
              </a>
            ))}
            <a
              href="/rss.xml"
              aria-label="RSS feed"
              className="h-9 w-9 inline-flex items-center justify-center border border-white/15 rounded-sm hover:bg-breaking hover:border-breaking transition-colors"
            >
              <Rss size={15} />
            </a>
          </div>
        </div>

        {columns.map((c) => (
          <nav key={c.h} aria-label={c.h}>
            <h2 className="text-xs uppercase tracking-widest font-bold text-white/50 mb-4">
              {c.h}
            </h2>
            <ul className="space-y-2.5">
              {c.links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm text-white/85 hover:text-breaking">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-5 flex flex-col sm:flex-row justify-between gap-3 text-xs text-white/50">
          <span>
            © {new Date().getFullYear()} {SITE.name}. All rights reserved.
          </span>
          <span>
            {settings.contactEmail && (
              <a href={`mailto:${settings.contactEmail}`} className="hover:text-white mr-3">
                {settings.contactEmail}
              </a>
            )}
            Published from {settings.address || "Guwahati, Assam · India"}
          </span>
        </div>
      </div>
    </footer>
  );
}
