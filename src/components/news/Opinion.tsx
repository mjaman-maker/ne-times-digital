import { Link } from "react-router-dom";
import type { Story } from "@/types";
import { SectionTitle } from "../ui";
import { NewsletterBox } from "./Newsletter";

export function TrendingList({ stories }: { stories: Story[] }) {
  return (
    <ol className="space-y-3">
      {stories.map((s, i) => (
        <li key={s.id}>
          <Link to={`/story/${s.slug}`} className="flex gap-3 items-start group">
            <span className="text-3xl font-black text-breaking/30 group-hover:text-breaking transition-colors leading-none w-9 shrink-0">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="text-sm font-semibold group-hover:text-breaking pt-1.5 transition-colors">
              {s.title}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function Opinion({ opinions, trending }: { opinions: Story[]; trending: Story[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 grid lg:grid-cols-3 gap-10 border-t border-border">
      <div className="lg:col-span-2">
        {opinions.length > 0 && (
          <>
            <SectionTitle
              right={
                <Link
                  to="/opinion"
                  className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-breaking"
                >
                  More opinion →
                </Link>
              }
            >
              Opinion
            </SectionTitle>
            <div className="grid sm:grid-cols-3 gap-5">
              {opinions.slice(0, 3).map((o) => (
                <Link
                  key={o.id}
                  to={`/story/${o.slug}`}
                  className="group bg-card border border-border rounded-md p-5 hover:border-navy dark:hover:border-foreground transition-colors flex flex-col"
                >
                  <span
                    className="text-4xl text-breaking font-serif leading-none"
                    aria-hidden="true"
                  >
                    “
                  </span>
                  <h3 className="mt-1 font-bold leading-snug group-hover:text-breaking">
                    {o.title}
                  </h3>
                  {o.excerpt && (
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed line-clamp-3">
                      {o.excerpt}
                    </p>
                  )}
                  <div className="mt-auto pt-4 border-t border-border">
                    <div className="font-bold text-sm">{o.authorName}</div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
        {opinions.length === 0 && trending.length > 0 && (
          <>
            <SectionTitle>Most Read</SectionTitle>
            <TrendingList stories={trending.slice(0, 6)} />
          </>
        )}
      </div>

      <aside aria-label="Trending and newsletter">
        {opinions.length > 0 && trending.length > 0 && (
          <>
            <SectionTitle accent>Trending</SectionTitle>
            <TrendingList stories={trending} />
          </>
        )}
        <div className={opinions.length > 0 && trending.length > 0 ? "mt-8" : ""}>
          <NewsletterBox />
        </div>
      </aside>
    </section>
  );
}
