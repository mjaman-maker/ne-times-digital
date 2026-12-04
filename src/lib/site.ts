export const SITE = {
  name: "NE Time Digital",
  shortName: "NE Time",
  tagline: "Digital · Northeast India",
  description:
    "The modern digital voice of Northeast India. Fast, clean, mobile-first journalism from Assam and beyond.",
  url: "https://ne-time-digital.web.app",
  defaultAuthor: "NE Time Desk",
  locale: "en-IN",
  themeColor: "#0B1F3A",
} as const;

/** Static pages editable from the CMS. Order is used in the CMS list. */
export const STATIC_PAGES = [
  { slug: "about", title: "About Us" },
  { slug: "editorial-standards", title: "Editorial Standards" },
  { slug: "privacy", title: "Privacy Policy" },
  { slug: "terms", title: "Terms of Use" },
  { slug: "cookies", title: "Cookie Policy" },
  { slug: "advertise", title: "Advertise With Us" },
  { slug: "careers", title: "Careers" },
] as const;

export const MESSAGE_KINDS = {
  contact: "General enquiry",
  tip: "News tip",
  advertise: "Advertising",
  reporter: "Join as a reporter",
} as const;

export type MessageKind = keyof typeof MESSAGE_KINDS;
