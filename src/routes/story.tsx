import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Clock, Link2, Pencil, Share2 } from "lucide-react";
import { Comments } from "@/components/news/Comments";
import { Facebook, WhatsApp, XLogo } from "@/components/news/icons";
import { CoverImage, StoryCard } from "@/components/news/StoryCard";
import { ErrorState, PageLoader, useSeo } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useSite } from "@/contexts/SiteContext";
import { getStoryById, getStoryBySlug, recordView, storiesByCategory } from "@/lib/data/stories";
import { formatDateTime, timeAgo } from "@/lib/format";
import { sanitizeHtml } from "@/lib/sanitize";
import { useAsync } from "@/lib/useAsync";
import type { Story } from "@/types";

function ShareBar({ story }: { story: Story }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/story/${story.slug}`;
  const text = encodeURIComponent(story.title);
  const enc = encodeURIComponent(url);
  const btn =
    "h-9 w-9 inline-flex items-center justify-center rounded-full border border-border hover:border-breaking hover:text-breaking transition-colors";
  return (
    <div className="flex items-center gap-2" aria-label="Share this story">
      {"share" in navigator && (
        <button
          className={btn}
          aria-label="Share"
          onClick={() => navigator.share({ title: story.title, url }).catch(() => {})}
        >
          <Share2 size={16} />
        </button>
      )}
      <a
        className={btn}
        aria-label="Share on WhatsApp"
        target="_blank"
        rel="noopener noreferrer"
        href={`https://wa.me/?text=${text}%20${enc}`}
      >
        <WhatsApp size={16} />
      </a>
      <a
        className={btn}
        aria-label="Share on X"
        target="_blank"
        rel="noopener noreferrer"
        href={`https://x.com/intent/post?text=${text}&url=${enc}`}
      >
        <XLogo size={14} />
      </a>
      <a
        className={btn}
        aria-label="Share on Facebook"
        target="_blank"
        rel="noopener noreferrer"
        href={`https://www.facebook.com/sharer/sharer.php?u=${enc}`}
      >
        <Facebook size={16} />
      </a>
      <button
        className={btn}
        aria-label="Copy link"
        onClick={async () => {
          await navigator.clipboard?.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check size={16} /> : <Link2 size={16} />}
      </button>
    </div>
  );
}

function Related({ story }: { story: Story }) {
  const { data } = useAsync(`related:${story.category}`, async () =>
    story.category ? (await storiesByCategory(story.category, 5)).items : [],
  );
  const items = (data ?? []).filter((s) => s.id !== story.id).slice(0, 4);
  if (items.length === 0) return null;
  return (
    <section
      className="mx-auto max-w-7xl px-4 py-10 border-t border-border"
      aria-labelledby="related-heading"
    >
      <h2 id="related-heading" className="text-2xl font-black tracking-tight mb-6">
        More from this section
      </h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((s) => (
          <StoryCard key={s.id} story={s} />
        ))}
      </div>
    </section>
  );
}

export function StoryView({ story, preview = false }: { story: Story; preview?: boolean }) {
  const { categoryName } = useSite();
  const { isStaff } = useAuth();
  const html = useMemo(() => sanitizeHtml(story.content), [story.content]);

  useSeo({
    title: story.seoTitle || story.title,
    description: story.seoDescription || story.excerpt,
    image: story.cover?.url,
    path: `/story/${story.slug}`,
    type: "article",
    noindex: preview,
  });

  useEffect(() => {
    if (!preview && story.status === "published") recordView(story.id);
  }, [story.id, story.status, preview]);

  const updated =
    story.updatedAt &&
    story.publishedAt &&
    story.updatedAt.getTime() - story.publishedAt.getTime() > 3600_000;

  return (
    <>
      {preview && (
        <div className="bg-amber-100 text-amber-900 text-sm text-center py-2 px-4">
          Preview: this story is <strong>{story.status}</strong> and not visible to readers.
        </div>
      )}
      <article className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <nav className="text-xs font-bold uppercase tracking-wider mb-4 flex items-center gap-2">
          <Link to="/" className="text-muted-foreground hover:text-breaking">
            Home
          </Link>
          <span className="text-muted-foreground">/</span>
          {story.type === "opinion" ? (
            <Link to="/opinion" className="text-breaking">
              Opinion
            </Link>
          ) : (
            <Link to={`/category/${story.category}`} className="text-breaking">
              {categoryName(story.category)}
            </Link>
          )}
        </nav>
        <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
          {story.title}
        </h1>
        {story.excerpt && (
          <p className="mt-4 text-lg sm:text-xl leading-relaxed text-foreground/75">
            {story.excerpt}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-border py-3">
          <div className="text-sm">
            <div className="font-semibold">
              By{" "}
              {story.authorId ? (
                <Link to={`/author/${story.authorId}`} className="hover:text-breaking">
                  {story.authorName}
                </Link>
              ) : (
                story.authorName
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
              {story.publishedAt && (
                <time
                  dateTime={story.publishedAt.toISOString()}
                  title={formatDateTime(story.publishedAt)}
                >
                  {formatDateTime(story.publishedAt)}
                </time>
              )}
              {updated && <span>Updated {timeAgo(story.updatedAt)}</span>}
              <span className="inline-flex items-center gap-1">
                <Clock size={12} aria-hidden="true" /> {story.readingMinutes} min read
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isStaff && (
              <Link
                to={`/cms/stories/${story.id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold border border-border rounded-full px-3 py-2 hover:border-breaking"
              >
                <Pencil size={12} /> Edit
              </Link>
            )}
            <ShareBar story={story} />
          </div>
        </div>

        {story.cover?.url && (
          <figure className="mt-6 -mx-4 sm:mx-0">
            <CoverImage story={story} eager className="w-full aspect-video sm:rounded-lg" />
            {(story.cover.alt || story.cover.credit) && (
              <figcaption className="mt-2 px-4 sm:px-0 text-xs text-muted-foreground">
                {story.cover.alt}
                {story.cover.credit && (
                  <span className="ml-1 opacity-80">Photo: {story.cover.credit}</span>
                )}
              </figcaption>
            )}
          </figure>
        )}

        <div
          className="article-body prose prose-lg dark:prose-invert max-w-none mt-8 prose-headings:font-black prose-a:text-breaking prose-img:rounded-md"
          dangerouslySetInnerHTML={{ __html: html }}
        />

        {story.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {story.tags.map((t) => (
              <Link
                key={t}
                to={`/search?q=${encodeURIComponent(t)}`}
                className="text-xs font-semibold bg-muted px-3 py-1.5 rounded-full hover:bg-breaking hover:text-white"
              >
                #{t}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-4 border-t border-border pt-6">
          <span className="text-sm font-semibold">Share this story</span>
          <ShareBar story={story} />
        </div>

        {!preview && <Comments story={story} />}
      </article>
      {!preview && <Related story={story} />}
    </>
  );
}

function NotFoundStory() {
  useSeo({ title: "Story not found", noindex: true });
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] px-4 text-center">
      <h1 className="text-2xl font-bold mb-2">Story not found</h1>
      <p className="text-muted-foreground mb-6">It may have been moved or removed.</p>
      <Link to="/" className="text-breaking hover:underline flex items-center gap-2">
        <ArrowLeft size={16} /> Back to Home
      </Link>
    </div>
  );
}

export function StoryPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data, loading, error, reload } = useAsync(`story:${slug}`, () => getStoryBySlug(slug));
  if (loading) return <PageLoader label="Loading story…" />;
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <NotFoundStory />;
  return <StoryView key={data.id} story={data} />;
}

/** /preview/:id — staff can see drafts and scheduled stories as readers will. */
export function PreviewPage() {
  const { id = "" } = useParams<{ id: string }>();
  const { isStaff, loading: authLoading } = useAuth();
  // A fresh key per visit so the preview always shows the latest saved version.
  const [nonce] = useState(() => Date.now());
  const { data, loading, error, reload } = useAsync(isStaff ? `preview:${id}:${nonce}` : null, () =>
    getStoryById(id),
  );
  if (authLoading || loading) return <PageLoader />;
  if (!isStaff) return <NotFoundStory />;
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <NotFoundStory />;
  return <StoryView story={data} preview={data.status !== "published"} />;
}
