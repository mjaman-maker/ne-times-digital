import { Link } from "react-router-dom";
import type { Story } from "@/types";
import { CategoryLabel, CoverImage, StoryTime } from "./StoryCard";

/** Lead story + three side stories. */
export function Hero({ lead, side }: { lead: Story; side: Story[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-6" aria-label="Lead stories">
      <div className="grid lg:grid-cols-3 gap-5">
        <Link
          to={`/story/${lead.slug}`}
          className="lg:col-span-2 relative group overflow-hidden rounded-md bg-navy block"
        >
          <CoverImage
            story={lead}
            eager
            className="w-full h-[320px] sm:h-[460px] lg:h-[560px] opacity-90 group-hover:scale-[1.02] transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-deep via-navy/40 to-transparent" />
          <div className="absolute left-0 right-0 bottom-0 p-5 sm:p-8 text-white">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-breaking text-breaking-foreground px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                Lead Story
              </span>
              <CategoryLabel story={lead} light />
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-[1.05] max-w-3xl">
              {lead.title}
            </h1>
            {lead.excerpt && (
              <p className="mt-3 text-sm sm:text-base text-white/80 max-w-2xl line-clamp-3">
                {lead.excerpt}
              </p>
            )}
            <div className="mt-4 flex items-center gap-3 text-xs text-white/70">
              <span className="font-semibold">By {lead.authorName}</span>
              <StoryTime story={lead} className="!text-white/70 !text-xs" />
            </div>
          </div>
        </Link>

        <div className="flex flex-col gap-4">
          {side.map((s) => (
            <Link
              key={s.id}
              to={`/story/${s.slug}`}
              className="group grid grid-cols-[110px_1fr] gap-3 bg-card border border-border rounded-md overflow-hidden hover:border-breaking transition-colors"
            >
              <CoverImage story={s} className="h-full w-full min-h-[96px]" />
              <div className="py-3 pr-3">
                <CategoryLabel story={s} />
                <h3 className="mt-1 text-sm sm:text-base font-bold leading-snug group-hover:text-breaking transition-colors line-clamp-3">
                  {s.title}
                </h3>
                <StoryTime story={s} className="mt-2" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
