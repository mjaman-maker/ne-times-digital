import { Link } from "react-router-dom";
import { useSite } from "@/contexts/SiteContext";
import { breakingStories, latestStories } from "@/lib/data/stories";
import { useAsync } from "@/lib/useAsync";

interface Item {
  text: string;
  href?: string;
}

/** Breaking stories (last 48h) → editor-set fallback lines → latest headlines. */
export function BreakingTicker() {
  const { settings } = useSite();
  const breaking = useAsync("ticker:breaking", breakingStories);
  const latest = useAsync(
    breaking.data && breaking.data.length === 0 && settings.tickerFallback.length === 0
      ? "ticker:latest"
      : null,
    async () => (await latestStories(8)).items,
  );

  let label = "Breaking";
  let items: Item[] = [];
  if (breaking.data?.length) {
    items = breaking.data.map((s) => ({ text: s.title, href: `/story/${s.slug}` }));
  } else if (settings.tickerFallback.length) {
    label = "Updates";
    items = settings.tickerFallback.map((text) => ({ text }));
  } else if (latest.data?.length) {
    label = "Latest";
    items = latest.data.map((s) => ({ text: s.title, href: `/story/${s.slug}` }));
  }
  if (items.length === 0) return null;

  // Repeat the list so the scrolling track never shows a gap.
  const loop = [...items, ...items, ...(items.length < 4 ? [...items, ...items] : [])];

  return (
    <div className="bg-breaking text-breaking-foreground border-b border-breaking">
      <div className="flex items-stretch overflow-hidden text-sm">
        <div className="flex items-center gap-2 bg-navy-deep px-3 py-2 font-bold uppercase tracking-wider text-xs shrink-0">
          <span className="h-2 w-2 rounded-full bg-breaking pulse-dot" aria-hidden="true" />
          {label}
        </div>
        <div className="relative flex-1 overflow-hidden" aria-label={`${label} headlines`}>
          <div className="ticker-track flex gap-10 whitespace-nowrap py-2 pl-6 hover:[animation-play-state:paused]">
            {loop.map((t, i) => (
              <span key={i} className="font-medium" aria-hidden={i >= items.length}>
                <span className="opacity-70 mr-2">●</span>
                {t.href ? (
                  <Link
                    to={t.href}
                    className="hover:underline"
                    tabIndex={i >= items.length ? -1 : 0}
                  >
                    {t.text}
                  </Link>
                ) : (
                  t.text
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
