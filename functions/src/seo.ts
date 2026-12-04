import { escapeHtml, escapeXml, stripHtml } from "./text.js";

export const SITE = {
  name: "NE Time Digital",
  url: "https://ne-time-digital.web.app",
  description:
    "The modern digital voice of Northeast India. Fast, clean, mobile-first journalism from Assam and beyond.",
  logo: "https://ne-time-digital.web.app/icon-512.png",
  defaultImage: "https://ne-time-digital.web.app/og-default.png",
};

export interface SeoStory {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  seoTitle?: string;
  seoDescription?: string;
  coverUrl?: string;
  coverAlt?: string;
  authorName: string;
  authorId?: string;
  category?: string;
  tags?: string[];
  publishedAt: Date | null;
  updatedAt: Date | null;
}

export function storyUrl(slug: string) {
  return `${SITE.url}/story/${encodeURIComponent(slug)}`;
}

function description(s: SeoStory): string {
  const text = s.seoDescription || s.excerpt || stripHtml(s.content);
  return text.length > 200 ? `${text.slice(0, 197).trimEnd()}…` : text;
}

/** Head tags for one story: title, description, canonical, Open Graph, Twitter, JSON-LD. */
export function storyHeadTags(s: SeoStory): string {
  const title = `${s.seoTitle || s.title} | ${SITE.name}`;
  const desc = description(s);
  const url = storyUrl(s.slug);
  const image = s.coverUrl || SITE.defaultImage;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: s.title.slice(0, 110),
    description: desc,
    image: [image],
    datePublished: s.publishedAt?.toISOString(),
    dateModified: (s.updatedAt ?? s.publishedAt)?.toISOString(),
    author: [
      {
        "@type": s.authorId ? "Person" : "Organization",
        name: s.authorName,
        ...(s.authorId ? { url: `${SITE.url}/author/${s.authorId}` } : {}),
      },
    ],
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      logo: { "@type": "ImageObject", url: SITE.logo },
    },
    mainEntityOfPage: url,
    articleSection: s.category,
    keywords: s.tags?.join(", "),
  };
  const meta = (attr: "name" | "property", key: string, value: string | undefined) =>
    value ? `<meta ${attr}="${key}" content="${escapeHtml(value)}" />` : "";
  return [
    `<title>${escapeHtml(title)}</title>`,
    meta("name", "description", desc),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    meta("property", "og:type", "article"),
    meta("property", "og:site_name", SITE.name),
    meta("property", "og:title", s.seoTitle || s.title),
    meta("property", "og:description", desc),
    meta("property", "og:url", url),
    meta("property", "og:image", image),
    meta("property", "og:image:alt", s.coverAlt || s.title),
    meta("property", "article:published_time", s.publishedAt?.toISOString()),
    meta("property", "article:modified_time", s.updatedAt?.toISOString()),
    meta("property", "article:section", s.category),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", s.seoTitle || s.title),
    meta("name", "twitter:description", desc),
    meta("name", "twitter:image", image),
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`,
  ]
    .filter(Boolean)
    .join("\n    ");
}

/**
 * Replace the default SEO block of the built index.html (between the
 * <!--seo:start--> and <!--seo:end--> markers) with story-specific tags.
 */
export function injectHead(indexHtml: string, tags: string): string {
  const start = indexHtml.indexOf("<!--seo:start-->");
  const end = indexHtml.indexOf("<!--seo:end-->");
  if (start === -1 || end === -1 || end < start) {
    return indexHtml
      .replace(/<title>[\s\S]*?<\/title>/, "")
      .replace("</head>", `  ${tags}\n  </head>`);
  }
  return indexHtml.slice(0, start) + `<!--seo:start-->\n    ${tags}\n    ` + indexHtml.slice(end);
}

// ---------- Feeds ----------

export interface FeedStory {
  slug: string;
  title: string;
  excerpt: string;
  coverUrl?: string;
  authorName: string;
  category?: string;
  publishedAt: Date;
  updatedAt: Date | null;
}

export function sitemapXml(paths: { loc: string; lastmod?: Date }[]): string {
  const urls = paths
    .map(
      (p) =>
        `  <url><loc>${escapeXml(p.loc)}</loc>${
          p.lastmod ? `<lastmod>${p.lastmod.toISOString()}</lastmod>` : ""
        }</url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function newsSitemapXml(stories: FeedStory[]): string {
  const urls = stories
    .map(
      (s) => `  <url>
    <loc>${escapeXml(storyUrl(s.slug))}</loc>
    <news:news>
      <news:publication><news:name>${escapeXml(SITE.name)}</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${s.publishedAt.toISOString()}</news:publication_date>
      <news:title>${escapeXml(s.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${urls}\n</urlset>\n`;
}

export function rssXml(stories: FeedStory[]): string {
  const items = stories
    .map(
      (s) => `    <item>
      <title>${escapeXml(s.title)}</title>
      <link>${escapeXml(storyUrl(s.slug))}</link>
      <guid isPermaLink="true">${escapeXml(storyUrl(s.slug))}</guid>
      <pubDate>${s.publishedAt.toUTCString()}</pubDate>
      <dc:creator>${escapeXml(s.authorName)}</dc:creator>
      ${s.category ? `<category>${escapeXml(s.category)}</category>` : ""}
      <description>${escapeXml(s.excerpt)}</description>
      ${s.coverUrl ? `<enclosure url="${escapeXml(s.coverUrl)}" type="image/webp" length="0" />` : ""}
    </item>`,
    )
    .join("\n");
  const lastBuild = (stories[0]?.publishedAt ?? new Date()).toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE.name)}</title>
    <link>${SITE.url}</link>
    <description>${escapeXml(SITE.description)}</description>
    <language>en-in</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${SITE.url}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}
