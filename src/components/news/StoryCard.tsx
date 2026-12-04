import { useState } from "react";
import { Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { useSite } from "@/contexts/SiteContext";
import { timeAgo } from "@/lib/format";
import type { Story } from "@/types";

export function CoverImage({
  story,
  className = "",
  sizes,
  eager = false,
}: {
  story: Pick<Story, "cover" | "title">;
  className?: string;
  sizes?: string;
  eager?: boolean;
}) {
  // Remember a URL that failed to load and show the placeholder instead.
  const [failed, setFailed] = useState<string | null>(null);
  if (!story.cover?.url || failed === story.cover.url) {
    return (
      <div
        className={`flex items-center justify-center bg-navy text-white/30 font-black text-3xl ${className}`}
        aria-hidden="true"
      >
        NE
      </div>
    );
  }
  return (
    <img
      src={story.cover.url}
      alt={story.cover.alt || ""}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : undefined}
      sizes={sizes}
      width={800}
      height={600}
      onError={() => setFailed(story.cover!.url)}
      className={`object-cover ${className}`}
    />
  );
}

export function CategoryLabel({ story, light = false }: { story: Story; light?: boolean }) {
  const { categoryName } = useSite();
  const label = story.type === "opinion" ? "Opinion" : categoryName(story.category);
  return (
    <span
      className={`text-[10px] font-bold uppercase tracking-wider ${light ? "text-white/80" : "text-breaking"}`}
    >
      {story.breaking && <span className="mr-1.5 bg-breaking text-white px-1 py-px">Breaking</span>}
      {label}
    </span>
  );
}

export function StoryTime({ story, className = "" }: { story: Story; className?: string }) {
  if (!story.publishedAt) return null;
  return (
    <time
      dateTime={story.publishedAt.toISOString()}
      className={`inline-flex items-center gap-1 text-[11px] text-muted-foreground ${className}`}
    >
      <Clock size={11} aria-hidden="true" /> {timeAgo(story.publishedAt)}
    </time>
  );
}

/** Vertical card: image on top. */
export function StoryCard({ story, large = false }: { story: Story; large?: boolean }) {
  return (
    <Link to={`/story/${story.slug}`} className="group block">
      <div className="overflow-hidden rounded-md bg-muted aspect-[4/3]">
        <CoverImage
          story={story}
          className="h-full w-full group-hover:scale-105 transition-transform duration-500"
        />
      </div>
      <div className="mt-3">
        <CategoryLabel story={story} />
        <h3
          className={`mt-1 font-bold leading-snug group-hover:text-breaking transition-colors ${
            large ? "text-lg" : "text-base"
          }`}
        >
          {story.title}
        </h3>
        {story.excerpt && (
          <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2">{story.excerpt}</p>
        )}
        <StoryTime story={story} className="mt-2" />
      </div>
    </Link>
  );
}

/** Horizontal row: thumbnail left, used in lists and search results. */
export function StoryRow({ story }: { story: Story }) {
  return (
    <Link
      to={`/story/${story.slug}`}
      className="group grid grid-cols-[120px_1fr] sm:grid-cols-[220px_1fr] gap-4 sm:gap-5 border-b border-border pb-5"
    >
      <div className="overflow-hidden rounded-md bg-muted aspect-[4/3]">
        <CoverImage
          story={story}
          className="h-full w-full group-hover:scale-105 transition-transform duration-500"
        />
      </div>
      <div className="min-w-0">
        <CategoryLabel story={story} />
        <h3 className="mt-1 font-bold text-base sm:text-xl leading-snug group-hover:text-breaking transition-colors">
          {story.title}
        </h3>
        {story.excerpt && (
          <p className="hidden sm:block mt-2 text-sm text-muted-foreground line-clamp-2">
            {story.excerpt}
          </p>
        )}
        <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="font-semibold">{story.authorName}</span>
          <StoryTime story={story} />
        </div>
      </div>
    </Link>
  );
}

export function StoryGrid({ stories }: { stories: Story[] }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8">
      {stories.map((s) => (
        <StoryCard key={s.id} story={s} />
      ))}
    </div>
  );
}
