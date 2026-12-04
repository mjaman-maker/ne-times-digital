import { Hero } from "@/components/news/Hero";
import { Opinion } from "@/components/news/Opinion";
import { CategorySection, SectionRow } from "@/components/news/SectionRow";
import { VideoStrip } from "@/components/news/VideoStrip";
import { EmptyState, ErrorState, PageLoader, useSeo } from "@/components/ui";
import { useSite } from "@/contexts/SiteContext";
import { publishedVideos } from "@/lib/data/content";
import { featuredStories, latestStories, storiesByType, trendingStories } from "@/lib/data/stories";
import { useAsync } from "@/lib/useAsync";

export function Home() {
  useSeo({ path: "/" });
  const { categories } = useSite();
  const top = useAsync("home:top", async () => {
    const [featured, latest] = await Promise.all([featuredStories(4), latestStories(12)]);
    return { featured, latest: latest.items };
  });
  const videos = useAsync("home:videos", () => publishedVideos(4));
  const opinions = useAsync("home:opinion", async () => (await storiesByType("opinion", 3)).items);
  const trending = useAsync("home:trending", () => trendingStories(6));

  if (top.loading) return <PageLoader label="Loading the latest news…" />;
  if (top.error) return <ErrorState onRetry={top.reload} />;

  const { featured, latest } = top.data!;
  if (latest.length === 0) {
    return <EmptyState>No stories have been published yet. Please check back soon.</EmptyState>;
  }

  // Hero: newest featured story leads; the rest fill from featured, then latest.
  const lead = featured[0] ?? latest[0];
  const pool = [...featured.slice(1), ...latest].filter((s) => s.id !== lead.id);
  const side = pool.filter((s, i) => pool.findIndex((x) => x.id === s.id) === i).slice(0, 3);
  const shown = new Set([lead.id, ...side.map((s) => s.id)]);
  const topRow = latest.filter((s) => !shown.has(s.id)).slice(0, 4);
  topRow.forEach((s) => shown.add(s.id));

  return (
    <>
      <Hero lead={lead} side={side} />
      <SectionRow title="Top Stories" href="/latest" accent stories={topRow} />
      {categories
        .filter((c) => c.onHome)
        .map((c) => (
          <CategorySection key={c.id} slug={c.id} name={c.name} exclude={shown} />
        ))}
      <VideoStrip videos={videos.data ?? []} />
      <Opinion opinions={opinions.data ?? []} trending={trending.data ?? []} />
    </>
  );
}
