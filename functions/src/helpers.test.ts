import { describe, expect, it } from "vitest";
import { clientIp, nextBucket } from "./rateLimit.js";
import { injectHead, rssXml, sitemapXml, storyHeadTags } from "./seo.js";
import { buildSearchTokens, isEmail, readingMinutes, sameArray, words } from "./text.js";

describe("search tokens", () => {
  it("lowercases, drops stopwords and short words", () => {
    expect(words("The Brahmaputra is RISING in Guwahati")).toEqual([
      "brahmaputra",
      "rising",
      "guwahati",
    ]);
  });

  it("adds prefixes for title words but not excerpt words", () => {
    const t = buildSearchTokens({ title: "Guwahati metro", excerpt: "Tender finalised" });
    expect(t).toContain("guw");
    expect(t).toContain("guwahat");
    expect(t).toContain("guwahati");
    expect(t).toContain("tender");
    expect(t).not.toContain("ten");
    expect(t).toEqual([...t].sort());
  });

  it("indexes hyphenated categories and tags", () => {
    const t = buildSearchTokens({ title: "x", category: "northeast", tags: ["Bihu 2026"] });
    expect(t).toEqual(expect.arrayContaining(["northeast", "bihu", "2026"]));
  });

  it("compares arrays", () => {
    expect(sameArray(["a", "b"], ["a", "b"])).toBe(true);
    expect(sameArray(["a"], ["a", "b"])).toBe(false);
    expect(sameArray(undefined, [])).toBe(false);
  });
});

describe("reading time and email", () => {
  it("is at least one minute", () => {
    expect(readingMinutes("<p>short</p>")).toBe(1);
    expect(readingMinutes(`<p>${"word ".repeat(1000)}</p>`)).toBe(5);
  });
  it("validates email", () => {
    expect(isEmail("a@b.in")).toBe(true);
    expect(isEmail("nope")).toBe(false);
    expect(isEmail(42)).toBe(false);
  });
});

describe("rate limit", () => {
  it("allows up to max within a window, then resets", () => {
    let b = nextBucket(undefined, 0, 2, 1000)!;
    b = nextBucket(b, 10, 2, 1000)!;
    expect(b.count).toBe(2);
    expect(nextBucket(b, 20, 2, 1000)).toBeNull();
    expect(nextBucket(b, 1000, 2, 1000)).toEqual({ count: 1, windowStart: 1000 });
  });
  it("reads the first forwarded IP", () => {
    expect(clientIp({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" })).toBe("1.2.3.4");
    expect(clientIp({}, "9.9.9.9")).toBe("9.9.9.9");
  });
});

describe("seo", () => {
  const story = {
    title: 'Floods in "Majuli" <update>',
    slug: "floods-in-majuli",
    excerpt: "Water levels rise.",
    content: "<p>Body</p>",
    coverUrl: "https://img/x.webp",
    authorName: "Desk",
    publishedAt: new Date("2026-01-02T03:04:05Z"),
    updatedAt: null,
  };

  it("escapes values and includes OG + JSON-LD", () => {
    const tags = storyHeadTags(story);
    expect(tags).toContain(
      "<title>Floods in &quot;Majuli&quot; &lt;update&gt; | NE Time Digital</title>",
    );
    expect(tags).toContain('property="og:image" content="https://img/x.webp"');
    expect(tags).toContain('"@type":"NewsArticle"');
    expect(tags).not.toContain("<update>");
  });

  it("replaces the marked block in index.html", () => {
    const html =
      "<html><head><!--seo:start--><title>Old</title><!--seo:end--></head><body></body></html>";
    const out = injectHead(html, "<title>New</title>");
    expect(out).toContain("<title>New</title>");
    expect(out).not.toContain("<title>Old</title>");
  });

  it("builds feeds", () => {
    expect(sitemapXml([{ loc: "https://x/a&b" }])).toContain("<loc>https://x/a&amp;b</loc>");
    const rss = rssXml([{ ...story, publishedAt: story.publishedAt }]);
    expect(rss).toContain("<link>https://ne-time-digital.web.app/story/floods-in-majuli</link>");
  });
});
