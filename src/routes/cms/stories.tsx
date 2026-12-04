import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, Pencil, Plus, Search, Star, Trash2, Zap } from "lucide-react";
import { ErrorState, LoadMore, Spinner, useConfirm, useToast } from "@/components/ui";
import { friendlyError } from "@/lib/errors";
import { useSite } from "@/contexts/SiteContext";
import { cmsStories, deleteStory, setStoryFlags } from "@/lib/data/stories";
import { formatDateTime, timeAgo } from "@/lib/format";
import { usePaged } from "@/lib/usePaged";
import { clearAsyncCache } from "@/lib/useAsync";
import type { Story, StoryStatus } from "@/types";
import { btnPrimary, iconBtn, inputCls, PageHeader, StatusBadge, TableWrap, td, th } from "./kit";

export function CmsStories() {
  const [params, setParams] = useSearchParams();
  const status = (params.get("status") ?? "") as StoryStatus | "";
  const category = params.get("category") ?? "";
  const [text, setText] = useState("");
  const { categories, categoryName } = useSite();
  const toast = useToast();
  const confirm = useConfirm();
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [flags, setFlags] = useState<Record<string, Partial<Story>>>({});

  const list = usePaged(`cms:stories:${status}:${category}`, (c) =>
    cmsStories({ status, category }, 25, c),
  );

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const needle = text.trim().toLowerCase();
  const rows = list.items
    .filter((s) => !hidden.has(s.id))
    .map((s) => ({ ...s, ...flags[s.id] }))
    .filter(
      (s) =>
        !needle ||
        s.title.toLowerCase().includes(needle) ||
        s.authorName.toLowerCase().includes(needle) ||
        s.slug.includes(needle),
    );

  const remove = async (s: Story) => {
    const ok = await confirm({
      title: "Delete this story?",
      message: `“${s.title}” and its comments will be permanently deleted.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteStory(s.id);
      setHidden((h) => new Set(h).add(s.id));
      clearAsyncCache();
      toast("Story deleted.");
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  const flip = async (s: Story, key: "featured" | "breaking") => {
    const value = !s[key];
    setFlags((f) => ({ ...f, [s.id]: { ...f[s.id], [key]: value } }));
    try {
      await setStoryFlags(s.id, { [key]: value });
      clearAsyncCache("home");
      clearAsyncCache("ticker");
    } catch (err) {
      setFlags((f) => ({ ...f, [s.id]: { ...f[s.id], [key]: !value } }));
      toast(friendlyError(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Stories"
        description="Write, schedule and publish articles."
        actions={
          <Link to="/cms/stories/new" className={btnPrimary}>
            <Plus size={16} /> New story
          </Link>
        }
      />
      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Filter loaded stories by title, author or slug…"
            className={`${inputCls} pl-9`}
            aria-label="Filter stories"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setFilter("status", e.target.value)}
          className={`${inputCls} md:w-44`}
          aria-label="Status"
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
          <option value="draft">Drafts</option>
        </select>
        <select
          value={category}
          onChange={(e) => setFilter("category", e.target.value)}
          className={`${inputCls} md:w-48`}
          aria-label="Category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {list.loading ? (
        <Spinner className="py-16" />
      ) : list.error ? (
        <ErrorState onRetry={list.reload} />
      ) : (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={th}>Story</th>
                <th className={th}>Status</th>
                <th className={`${th} hidden md:table-cell`}>Category</th>
                <th className={`${th} hidden lg:table-cell`}>Author</th>
                <th className={`${th} hidden md:table-cell`}>Date</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-muted/30">
                  <td className={`${td} max-w-[420px]`}>
                    <div className="flex items-center gap-3">
                      {s.cover?.url ? (
                        <img
                          src={s.cover.url}
                          alt=""
                          className="h-10 w-14 rounded object-cover shrink-0 bg-muted"
                          loading="lazy"
                        />
                      ) : (
                        <span className="h-10 w-14 rounded bg-muted shrink-0" />
                      )}
                      <div className="min-w-0">
                        <Link
                          to={`/cms/stories/${s.id}`}
                          className="font-semibold hover:text-breaking line-clamp-2"
                        >
                          {s.title || "(untitled)"}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {s.type === "opinion" && "Opinion · "}
                          {s.views} views · edited {timeAgo(s.updatedAt)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className={td}>
                    <StatusBadge status={s.status} />
                  </td>
                  <td className={`${td} hidden md:table-cell`}>{categoryName(s.category)}</td>
                  <td className={`${td} hidden lg:table-cell`}>{s.authorName}</td>
                  <td
                    className={`${td} hidden md:table-cell text-xs text-muted-foreground whitespace-nowrap`}
                  >
                    {formatDateTime(s.publishedAt)}
                  </td>
                  <td className={`${td} text-right whitespace-nowrap`}>
                    <button
                      className={`${iconBtn} ${s.featured ? "!text-amber-500" : ""}`}
                      title={s.featured ? "Remove from lead stories" : "Feature as lead story"}
                      aria-pressed={s.featured}
                      onClick={() => flip(s, "featured")}
                    >
                      <Star size={16} fill={s.featured ? "currentColor" : "none"} />
                    </button>
                    <button
                      className={`${iconBtn} ${s.breaking ? "!text-breaking" : ""}`}
                      title={
                        s.breaking
                          ? "Remove from breaking ticker"
                          : "Mark as breaking (ticker, 48h)"
                      }
                      aria-pressed={s.breaking}
                      onClick={() => flip(s, "breaking")}
                    >
                      <Zap size={16} fill={s.breaking ? "currentColor" : "none"} />
                    </button>
                    <a
                      className={iconBtn}
                      href={s.status === "published" ? `/story/${s.slug}` : `/preview/${s.id}`}
                      target="_blank"
                      rel="noreferrer"
                      title="View"
                    >
                      <Eye size={16} />
                    </a>
                    <Link className={iconBtn} to={`/cms/stories/${s.id}`} title="Edit">
                      <Pencil size={16} />
                    </Link>
                    <button
                      className={`${iconBtn} hover:!text-breaking`}
                      title="Delete"
                      onClick={() => remove(s)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    No stories match.
                  </td>
                </tr>
              )}
            </tbody>
          </TableWrap>
          {list.hasMore && <LoadMore onClick={list.loadMore} loading={list.loadingMore} />}
        </>
      )}
    </>
  );
}
