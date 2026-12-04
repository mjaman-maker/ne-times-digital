import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ErrorState, PageLoader, useToast } from "@/components/ui";
import { friendlyError } from "@/lib/errors";
import { getPage, savePage } from "@/lib/data/content";
import { STATIC_PAGES } from "@/lib/site";
import { clearAsyncCache, useAsync } from "@/lib/useAsync";
import type { Page } from "@/types";
import { btnPrimary, btnSecondary, inputCls, PageHeader } from "./kit";
import { RichEditor } from "./RichEditor";

export default function PageEditor() {
  const { slug = "" } = useParams<{ slug: string }>();
  const page = useAsync(`cms:page:${slug}`, () => getPage(slug));
  if (page.loading) return <PageLoader />;
  if (page.error) return <ErrorState onRetry={page.reload} />;
  const fallback = STATIC_PAGES.find((p) => p.slug === slug)?.title ?? slug;
  return (
    <PageForm
      key={slug}
      slug={slug}
      initial={page.data ?? { id: slug, title: fallback, content: "", updatedAt: null }}
    />
  );
}

function PageForm({ slug, initial }: { slug: string; initial: Page }) {
  const toast = useToast();
  const [title, setTitle] = useState(initial.title);
  const [content, setContent] = useState(initial.content);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await savePage({ id: slug, title: title.trim() || initial.title, content });
      clearAsyncCache();
      toast("Page saved.");
    } catch (err) {
      toast(friendlyError(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6 gap-3">
        <Link
          to="/cms/pages"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft size={16} /> Pages
        </Link>
        <div className="flex gap-2">
          <a href={`/page/${slug}`} target="_blank" rel="noreferrer" className={btnSecondary}>
            View
          </a>
          <button className={btnPrimary} onClick={save} disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />} Save page
          </button>
        </div>
      </div>
      <PageHeader title={`Edit: ${title}`} description={`/page/${slug}`} />
      <div className="bg-card border border-border rounded-lg overflow-hidden max-w-4xl">
        <div className="p-5 border-b border-border">
          <label htmlFor="page-title" className="sr-only">
            Title
          </label>
          <input
            id="page-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`${inputCls} text-xl font-bold`}
          />
        </div>
        <RichEditor
          value={content}
          onChange={setContent}
          folder={`pages/${slug}`}
          minHeight={400}
        />
      </div>
    </>
  );
}
