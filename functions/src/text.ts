// Keep the word rules in sync with src/lib/search.ts in the web app.
export const STOPWORDS = new Set(
  "a an and are as at be by for from has have in into is it its of on or that the their this to was were will with after over new says said".split(
    " ",
  ),
);

export function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z#0-9]+;/g, " ")
    .split(/[^a-z0-9ঀ-৿]+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

export interface TokenSource {
  title?: string;
  excerpt?: string;
  tags?: string[];
  category?: string;
  authorName?: string;
}

const MAX_TOKENS = 600;

/**
 * Index terms for a story. Title, tags, category and author words also get
 * their prefixes (3+ chars) so that partial words match ("guwa" → "guwahati").
 * Excerpt words are indexed whole.
 */
export function buildSearchTokens(s: TokenSource): string[] {
  const out = new Set<string>();
  const prefixed = words(
    [
      s.title ?? "",
      (s.tags ?? []).join(" "),
      (s.category ?? "").replace(/-/g, " "),
      s.authorName ?? "",
    ].join(" "),
  );
  for (const w of prefixed) {
    out.add(w);
    for (let i = 3; i < w.length; i++) out.add(w.slice(0, i));
  }
  for (const w of words(s.excerpt ?? "")) out.add(w);
  return [...out].slice(0, MAX_TOKENS).sort();
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingMinutes(html: string): number {
  const count = stripHtml(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(count / 200));
}

export function sameArray(a: unknown, b: string[]): boolean {
  return Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function isEmail(s: unknown): s is string {
  return typeof s === "string" && s.length <= 254 && EMAIL_RE.test(s);
}
