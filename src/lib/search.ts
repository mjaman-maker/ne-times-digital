// Keep in sync with functions/src/text.ts (the server builds the index with the same rules).
export const STOPWORDS = new Set(
  "a an and are as at be by for from has have in into is it its of on or that the their this to was were will with after over new says said".split(
    " ",
  ),
);

/** Lowercased, accent-free search terms of 2+ characters, stopwords removed. */
export function searchTerms(text: string): string[] {
  const words = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/<[^>]*>/g, " ")
    .split(/[^a-z0-9ঀ-৿]+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  return [...new Set(words)];
}
