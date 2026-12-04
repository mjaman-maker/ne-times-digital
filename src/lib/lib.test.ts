import { describe, expect, it } from "vitest";
import { parseYouTubeId, readingMinutes, slugify, stripHtml, timeAgo, titleCase } from "./format";
import { sanitizeHtml } from "./sanitize";
import { searchTerms } from "./search";

describe("format", () => {
  it("slugifies headlines", () => {
    expect(slugify("Why Upper Assam's tea workers haven't received bonus!")).toBe(
      "why-upper-assams-tea-workers-havent-received-bonus",
    );
    expect(slugify("  Café  —  Ñandú ")).toBe("cafe-nandu");
    expect(slugify("x".repeat(200)).length).toBeLessThanOrEqual(90);
  });

  it("formats relative times", () => {
    const now = new Date("2026-12-04T12:00:00Z");
    expect(timeAgo(new Date("2026-12-04T11:59:30Z"), now)).toBe("just now");
    expect(timeAgo(new Date("2026-12-04T11:55:00Z"), now)).toBe("5 minutes ago");
    expect(timeAgo(new Date("2026-12-04T09:00:00Z"), now)).toBe("3 hours ago");
    expect(timeAgo(null)).toBe("");
  });

  it("strips html and estimates reading time", () => {
    expect(stripHtml("<p>Hello&nbsp;<b>world</b></p>")).toBe("Hello world");
    expect(readingMinutes(`<p>${"w ".repeat(600)}</p>`)).toBe(3);
  });

  it("parses YouTube links", () => {
    expect(parseYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://vimeo.com/123")).toBeNull();
  });

  it("title-cases slugs", () => {
    expect(titleCase("top-stories")).toBe("Top Stories");
  });
});

describe("search terms", () => {
  it("normalises and drops stopwords", () => {
    expect(searchTerms("The FLOODS in Majuli")).toEqual(["floods", "majuli"]);
  });
});

describe("sanitizeHtml", () => {
  it("removes scripts and event handlers", () => {
    const out = sanitizeHtml(
      '<p onclick="x()">Hi<script>alert(1)</script><img src=x onerror="y()"></p>',
    );
    expect(out).not.toContain("script");
    expect(out).not.toContain("onclick");
    expect(out).not.toContain("onerror");
    expect(out).toContain('loading="lazy"');
  });

  it("keeps YouTube embeds but drops other iframes", () => {
    const yt = '<iframe class="ql-video" src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>';
    const evil = '<iframe src="https://evil.example/"></iframe>';
    expect(sanitizeHtml(yt)).toContain("youtube.com/embed");
    expect(sanitizeHtml(evil)).not.toContain("iframe");
  });

  it("opens external links in a new tab", () => {
    expect(sanitizeHtml('<a href="https://example.com">x</a>')).toContain(
      'rel="noopener noreferrer"',
    );
  });
});
