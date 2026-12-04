import type { ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { StoryCard, StoryGrid, StoryRow } from "@/components/news/StoryCard";
import { TrendingList } from "@/components/news/Opinion";
import {
  EmptyState,
  ErrorState,
  LoadMore,
  PageLoader,
  SectionTitle,
  useSeo,
} from "@/components/ui";
import { useSite } from "@/contexts/SiteContext";
import type { Cursor, PageResult } from "@/lib/data/common";
import { getAuthor } from "@/lib/data/content";
import {
  latestStories,
  searchStories,
  storiesByAuthor,
  storiesByCategory,
  storiesByType,
  trendingStories,
} from "@/lib/data/stories";
import { usePaged } from "@/lib/usePaged";
import { useAsync } from "@/lib/useAsync";
import type { Story } from "@/types";
import { NotFound } from "./misc";

function StoryList({
  cacheKey,
  load,
  layout = "grid",
  empty,
}: {
  cacheKey: string;
  load: (cursor?: Cursor) => Promise<PageResult<Story>>;
  layout?: "grid" | "rows";
  empty: ReactNode;
}) {
  const list = usePaged(cacheKey, load);
  if (list.loading) return <PageLoader />;
  if (list.error) return <ErrorState onRetry={list.reload} />;
  if (list.items.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <>
      {layout === "grid" ? (
        <StoryGrid stories={list.items} />
      ) : (
        <div className="flex flex-col gap-5 max-w-4xl">
          {list.items.map((s) => (
            <StoryRow key={s.id} story={s} />
          ))}
        </div>
      )}
      {list.hasMore && <LoadMore onClick={list.loadMore} loading={list.loadingMore} />}
    </>
  );
}

function PageShell({
  title,
  intro,
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8 border-b border-border pb-4">
        <SectionTitle as="h1" accent>
          {title}
        </SectionTitle>
        {intro && <div className="-mt-3 text-muted-foreground max-w-3xl">{intro}</div>}
      </div>
      {children}
    </div>
  );
}

export function LatestPage() {
  useSeo({ title: "Top Stories", description: "The latest news from Assam and Northeast India." });
  return (
    <PageShell title="Top Stories">
      <StoryList
        cacheKey="list:latest"
        load={(c) => latestStories(16, c)}
        empty="No stories yet."
      />
    </PageShell>
  );
}

export function CategoryPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { categories, categoryName } = useSite();
  const category = categories.find((c) => c.id === slug);
  const name = category?.name ?? categoryName(slug);
  useSeo({
    title: name,
    description: category?.description || `Latest ${name} news from NE Time Digital.`,
  });
  return (
    <PageShell title={name} intro={category?.description}>
      <StoryList
        cacheKey={`list:cat:${slug}`}
        load={(c) => storiesByCategory(slug, 16, c)}
        empty={`No stories in ${name} yet.`}
      />
    </PageShell>
  );
}

export function OpinionPage() {
  useSeo({
    title: "Opinion",
    description: "Columns, analysis and guest opinion on Northeast India.",
  });
  return (
    <PageShell title="Opinion" intro="Columns, analysis and guest voices.">
      <StoryList
        cacheKey="list:opinion"
        layout="rows"
        load={(c) => storiesByType("opinion", 12, c)}
        empty="No opinion pieces yet."
      />
    </PageShell>
  );
}

export function AuthorPage() {
  const { id = "" } = useParams<{ id: string }>();
  const author = useAsync(`author:${id}`, () => getAuthor(id));
  useSeo({ title: author.data?.name, description: author.data?.bio });
  if (author.loading) return <PageLoader />;
  if (author.error) return <ErrorState onRetry={author.reload} />;
  if (!author.data) return <NotFound />;
  const a = author.data;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <header className="mb-10 flex flex-col sm:flex-row gap-6 items-start border-b border-border pb-8">
        {a.photoURL ? (
          <img
            src={a.photoURL}
            alt=""
            className="h-24 w-24 rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="h-24 w-24 rounded-full bg-navy text-white text-3xl font-black inline-flex items-center justify-center">
            {a.name.charAt(0)}
          </span>
        )}
        <div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{a.name}</h1>
          {a.title && (
            <p className="mt-1 text-sm font-semibold text-breaking uppercase tracking-wider">
              {a.title}
            </p>
          )}
          {a.bio && (
            <p className="mt-3 text-muted-foreground max-w-2xl leading-relaxed whitespace-pre-line">
              {a.bio}
            </p>
          )}
        </div>
      </header>
      <h2 className="text-xl font-black mb-6">Stories by {a.name}</h2>
      <StoryList
        cacheKey={`list:author:${id}`}
        layout="rows"
        load={(c) => storiesByAuthor(id, 12, c)}
        empty="No published stories yet."
      />
    </div>
  );
}

export function TrendingPage() {
  useSeo({ title: "Trending", description: "The most-read stories on NE Time Digital right now." });
  const { data, loading, error, reload } = useAsync("list:trending", () => trendingStories(20));
  return (
    <PageShell title="Trending" intro="The most-read recent stories.">
      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState>Nothing trending yet.</EmptyState>
      ) : (
        <div className="grid lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 grid sm:grid-cols-2 gap-x-5 gap-y-8">
            {data.slice(0, 6).map((s) => (
              <StoryCard key={s.id} story={s} large />
            ))}
          </div>
          <aside>
            <TrendingList stories={data.slice(6)} />
          </aside>
        </div>
      )}
    </PageShell>
  );
}

export function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  useSeo({ title: q ? `Search: ${q}` : "Search", noindex: true });
  return (
    <PageShell
      title={
        q ? (
          <>
            Results for <span className="text-breaking">“{q}”</span>
          </>
        ) : (
          "Search"
        )
      }
    >
      {q ? (
        <StoryList
          cacheKey={`search:${q.toLowerCase()}`}
          layout="rows"
          load={(c) => searchStories(q, 20, c)}
          empty={
            <>
              No stories match your search. Try fewer or different words, or browse{" "}
              <Link to="/latest" className="text-breaking underline">
                the latest stories
              </Link>
              .
            </>
          }
        />
      ) : (
        <EmptyState>Type a word in the search box to find stories.</EmptyState>
      )}
    </PageShell>
  );
}
