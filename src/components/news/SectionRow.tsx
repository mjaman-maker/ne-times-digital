import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { storiesByCategory } from "@/lib/data/stories";
import { useAsync } from "@/lib/useAsync";
import type { Story } from "@/types";
import { SectionTitle } from "../ui";
import { StoryGrid } from "./StoryCard";

export function SectionRow({
  title,
  href,
  accent,
  stories,
}: {
  title: string;
  href: string;
  accent?: boolean;
  stories: Story[];
}) {
  if (stories.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 border-t border-border">
      <SectionTitle
        accent={accent}
        right={
          <Link
            to={href}
            className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-breaking inline-flex items-center gap-1 shrink-0"
          >
            View all <ArrowRight size={12} aria-hidden="true" />
          </Link>
        }
      >
        {title}
      </SectionTitle>
      <StoryGrid stories={stories} />
    </section>
  );
}

/** A home-page row that loads its own category; hidden while empty. */
export function CategorySection({
  slug,
  name,
  exclude,
}: {
  slug: string;
  name: string;
  exclude: Set<string>;
}) {
  const { data } = useAsync(
    `home:cat:${slug}`,
    async () => (await storiesByCategory(slug, 8)).items,
  );
  // Prefer stories not already shown higher up; fall back to them so a
  // category with only a few stories still gets its row.
  const all = data ?? [];
  const stories = [
    ...all.filter((s) => !exclude.has(s.id)),
    ...all.filter((s) => exclude.has(s.id)),
  ].slice(0, 4);
  return <SectionRow title={name} href={`/category/${slug}`} stories={stories} />;
}
