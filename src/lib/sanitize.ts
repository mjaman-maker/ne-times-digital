import DOMPurify from "dompurify";

let hooked = false;

/** Clean editor HTML before it is rendered. External links open in a new tab. */
export function sanitizeHtml(html: string): string {
  if (!hooked) {
    DOMPurify.addHook("afterSanitizeAttributes", (node) => {
      if (node.tagName === "A") {
        const href = node.getAttribute("href") || "";
        if (/^https?:\/\//.test(href) && !href.startsWith(window.location.origin)) {
          node.setAttribute("target", "_blank");
          node.setAttribute("rel", "noopener noreferrer");
        }
      }
      if (node.tagName === "IMG") {
        node.setAttribute("loading", "lazy");
        node.setAttribute("decoding", "async");
      }
    });
    hooked = true;
  }
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: ["allow", "allowfullscreen", "frameborder", "target"],
  }).replace(
    // Only YouTube embeds are allowed as iframes.
    /<iframe(?![^>]*src="https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/)[^>]*>.*?<\/iframe>/gis,
    "",
  );
}
