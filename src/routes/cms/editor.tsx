import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Eye, ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { ErrorState, PageLoader, useConfirm, useToast } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { friendlyError } from "@/lib/errors";
import { useSite } from "@/contexts/SiteContext";
import { listAuthors } from "@/lib/data/content";
import {
  createStory,
  getStoryById,
  slugTaken,
  updateStory,
  type StoryInput,
} from "@/lib/data/stories";
import { formatDateTime, slugify, stripHtml, toDateTimeLocal } from "@/lib/format";
import { uploadImage } from "@/lib/images";
import { SITE } from "@/lib/site";
import { clearAsyncCache, useAsync } from "@/lib/useAsync";
import type { Story, StoryStatus } from "@/types";
import { btnPrimary, btnSecondary, Card, Field, inputCls, StatusBadge, Toggle } from "./kit";
import { RichEditor } from "./RichEditor";

const DRAFT_KEY = (id: string) => `net:story-draft:${id}`;

function emptyStory(authorId: string, authorName: string): StoryInput {
  return {
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    category: "",
    tags: [],
    cover: null,
    authorId,
    authorName,
    type: "news",
    status: "draft",
    publishedAt: null,
    featured: false,
    breaking: false,
    seoTitle: "",
    seoDescription: "",
  };
}

function toInput(s: Story): StoryInput {
  const { id, createdAt, updatedAt, views, readingMinutes, ...rest } = s;
  return rest;
}

export default function StoryEditor() {
  const { id = "new" } = useParams<{ id: string }>();
  const isNew = id === "new";
  const { data, loading, error, reload } = useAsync(isNew ? null : `cms:story:${id}`, () =>
    getStoryById(id),
  );
  if (!isNew && loading) return <PageLoader label="Loading story…" />;
  if (!isNew && error) return <ErrorState onRetry={reload} />;
  if (!isNew && !data)
    return <ErrorState title="Story not found" message="It may have been deleted." />;
  return <EditorForm key={id} id={isNew ? null : id} initial={data ?? null} />;
}

function EditorForm({ id, initial }: { id: string | null; initial: Story | null }) {
  const { user } = useAuth();
  const { categories } = useSite();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const authors = useAsync("cms:authors", listAuthors);

  const base = useMemo(
    () =>
      initial
        ? toInput(initial)
        : emptyStory(user?.uid ?? "", user?.displayName || SITE.defaultAuthor),
    [initial, user],
  );
  const [form, setForm] = useState<StoryInput>(() => {
    // Offer to restore an unsaved local copy.
    const saved = localStorage.getItem(DRAFT_KEY(id ?? "new"));
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as StoryInput & {
          savedAt: number;
          publishedAt: string | null;
        };
        const serverTime = initial?.updatedAt?.getTime() ?? 0;
        if (parsed.savedAt > serverTime) {
          return {
            ...parsed,
            publishedAt: parsed.publishedAt ? new Date(parsed.publishedAt) : null,
          };
        }
      } catch {
        // ignore a corrupt local draft
      }
    }
    return base;
  });
  const [restored] = useState(() => JSON.stringify(form) !== JSON.stringify(base));
  const [slugEdited, setSlugEdited] = useState(!!initial);
  const [tagText, setTagText] = useState("");
  const [saving, setSaving] = useState<StoryStatus | null>(null);
  const [current, setCurrent] = useState<Story | null>(initial);
  const [uploading, setUploading] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(base));
  const dirty = JSON.stringify(form) !== savedSnapshot;

  const set = <K extends keyof StoryInput>(key: K, value: StoryInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Keep a local copy while typing, so a crash or closed tab loses nothing.
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      localStorage.setItem(
        DRAFT_KEY(id ?? "new"),
        JSON.stringify({ ...form, savedAt: Date.now() }),
      );
    }, 800);
    return () => clearTimeout(t);
  }, [form, dirty, id]);

  // Warn before leaving with unsaved changes.
  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        dirty && !saving && currentLocation.pathname !== nextLocation.pathname,
      [dirty, saving],
    ),
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    confirm({
      title: "Leave without saving?",
      message: "Your changes are kept on this device, but not saved to the site.",
      confirmLabel: "Leave",
      danger: true,
    }).then((ok) => (ok ? blocker.proceed() : blocker.reset()));
  }, [blocker, confirm]);
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const onTitle = (title: string) => {
    setForm((f) => ({ ...f, title, slug: slugEdited ? f.slug : slugify(title) }));
  };

  const addTags = (raw: string) => {
    const next = raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (next.length) set("tags", [...new Set([...form.tags, ...next])].slice(0, 20));
    setTagText("");
  };

  const onCover = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url, path } = await uploadImage(file, `stories/${id ?? "new"}`);
      set("cover", { url, path, alt: form.cover?.alt ?? "", credit: form.cover?.credit ?? "" });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  const validate = (target: StoryStatus): string | null => {
    if (!form.title.trim()) return "Add a title.";
    if (!form.slug) return "Add a URL slug.";
    if (target !== "draft") {
      if (!form.category) return "Choose a category before publishing.";
      if (stripHtml(form.content).length < 20) return "The story body is too short to publish.";
      if (!form.excerpt.trim()) return "Add a short summary (excerpt) before publishing.";
    }
    if (target === "scheduled" && (!form.publishedAt || form.publishedAt.getTime() <= Date.now())) {
      return "Pick a future date and time to schedule.";
    }
    return null;
  };

  const save = async (target: StoryStatus) => {
    const problem = validate(target);
    if (problem) {
      toast(problem, "error");
      return;
    }
    setSaving(target);
    try {
      const slug = slugify(form.slug);
      if (await slugTaken(slug, id ?? undefined)) {
        toast("Another story already uses this URL slug. Change it and save again.", "error");
        setSaving(null);
        return;
      }
      const input: StoryInput = {
        ...form,
        slug,
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        status: target,
        // Publishing now: keep an existing date (republish keeps the original time),
        // unless it is in the future, which would hide it from readers.
        // Publishing: keep a past date (e.g. the original time on an update);
        // a missing or future date becomes "now" on the server.
        publishedAt:
          target === "published"
            ? form.publishedAt && form.publishedAt.getTime() <= Date.now()
              ? form.publishedAt
              : null
            : form.publishedAt,
      };
      let storyId = id;
      if (storyId) await updateStory(storyId, input);
      else storyId = await createStory(input);
      localStorage.removeItem(DRAFT_KEY(id ?? "new"));
      clearAsyncCache();
      // Re-read so the form shows what the server stored (e.g. the publish time).
      const fresh = await getStoryById(storyId);
      const next = fresh ? toInput(fresh) : input;
      setCurrent(fresh);
      setForm(next);
      setSavedSnapshot(JSON.stringify(next));
      toast(
        target === "published"
          ? "Published. It's live on the site."
          : target === "scheduled"
            ? `Scheduled for ${formatDateTime(next.publishedAt)}.`
            : "Draft saved.",
      );
      if (!id) navigate(`/cms/stories/${storyId}`, { replace: true });
    } catch (err) {
      toast(friendlyError(err), "error");
    } finally {
      setSaving(null);
    }
  };

  const discardLocal = () => {
    localStorage.removeItem(DRAFT_KEY(id ?? "new"));
    setForm(base);
  };

  const seoTitle = form.seoTitle || form.title;
  const seoDesc = form.seoDescription || form.excerpt;
  const isPublished = current?.status === "published";

  return (
    <div className="pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <Link
            to="/cms/stories"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft size={16} /> Stories
          </Link>
          {current && <StatusBadge status={current.status} />}
          <span className="text-xs text-muted-foreground">
            {saving
              ? "Saving…"
              : dirty
                ? "Unsaved changes"
                : current
                  ? "All changes saved"
                  : "New story"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {id && (
            <a
              href={`/preview/${id}`}
              target="_blank"
              rel="noreferrer"
              className={btnSecondary}
              title="Preview the last saved version"
            >
              <Eye size={16} /> Preview
            </a>
          )}
          {!isPublished && (
            <button className={btnSecondary} disabled={!!saving} onClick={() => save("draft")}>
              {saving === "draft" && <Loader2 size={16} className="animate-spin" />} Save draft
            </button>
          )}
          {isPublished && (
            <button
              className={btnSecondary}
              disabled={!!saving}
              onClick={() => save("draft")}
              title="Take the story off the site"
            >
              Unpublish
            </button>
          )}
          <button className={btnPrimary} disabled={!!saving} onClick={() => save("published")}>
            {saving === "published" && <Loader2 size={16} className="animate-spin" />}
            {isPublished ? "Update" : "Publish now"}
          </button>
        </div>
      </div>

      {restored && (
        <div className="mb-4 flex items-center justify-between gap-3 bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100 text-sm px-4 py-3 rounded-md">
          <span>Restored unsaved changes from this device.</span>
          <button onClick={discardLocal} className="font-semibold underline">
            Discard them
          </button>
        </div>
      )}

      <div className="grid xl:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="p-6 border-b border-border space-y-4">
              <label htmlFor="story-title" className="sr-only">
                Title
              </label>
              <textarea
                id="story-title"
                rows={2}
                value={form.title}
                onChange={(e) => onTitle(e.target.value.replace(/\n/g, " "))}
                maxLength={300}
                className="w-full resize-none text-3xl md:text-4xl font-black bg-transparent focus:outline-none placeholder:text-muted-foreground/50 tracking-tight"
                placeholder="Headline"
              />
              <label htmlFor="story-excerpt" className="sr-only">
                Summary
              </label>
              <textarea
                id="story-excerpt"
                rows={2}
                value={form.excerpt}
                onChange={(e) => set("excerpt", e.target.value)}
                maxLength={400}
                className="w-full resize-none text-lg bg-transparent focus:outline-none text-foreground/80 placeholder:text-muted-foreground/50"
                placeholder="One or two sentences that sum up the story (shown on cards and link previews)"
              />
            </div>
            <RichEditor
              value={form.content}
              onChange={(html) => set("content", html)}
              folder={`inline/${id ?? "new"}`}
              placeholder="Write the story…"
            />
          </div>

          <Card title="Search & social preview">
            <div className="grid md:grid-cols-2 gap-4">
              <Field
                label="SEO title"
                htmlFor="seo-title"
                hint={`${seoTitle.length}/60 characters${seoTitle.length > 60 ? " (may be cut off)" : ""}`}
              >
                <input
                  id="seo-title"
                  value={form.seoTitle}
                  onChange={(e) => set("seoTitle", e.target.value)}
                  placeholder={form.title}
                  className={inputCls}
                  maxLength={120}
                />
              </Field>
              <Field
                label="SEO description"
                htmlFor="seo-desc"
                hint={`${seoDesc.length}/160 characters`}
              >
                <textarea
                  id="seo-desc"
                  rows={2}
                  value={form.seoDescription}
                  onChange={(e) => set("seoDescription", e.target.value)}
                  placeholder={form.excerpt}
                  className={inputCls}
                  maxLength={300}
                />
              </Field>
            </div>
            <div className="mt-4 rounded-md border border-border p-4 bg-background">
              <div className="text-xs text-green-700 dark:text-green-400 truncate">
                {SITE.url}/story/{form.slug || "…"}
              </div>
              <div className="text-lg text-blue-700 dark:text-blue-400 font-medium line-clamp-1">
                {seoTitle || "Headline"}
              </div>
              <div className="text-sm text-muted-foreground line-clamp-2">
                {seoDesc || "Summary"}
              </div>
            </div>
          </Card>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-6">
          <Card title="Publishing">
            <div className="space-y-4">
              <Field
                label="Publish date & time"
                htmlFor="pub-at"
                hint={
                  isPublished
                    ? "Changing this updates the date readers see."
                    : "Set a future time and click Schedule to publish automatically."
                }
              >
                <input
                  id="pub-at"
                  type="datetime-local"
                  value={toDateTimeLocal(form.publishedAt)}
                  onChange={(e) =>
                    set("publishedAt", e.target.value ? new Date(e.target.value) : null)
                  }
                  className={inputCls}
                />
              </Field>
              {!isPublished && (
                <button
                  className={`${btnSecondary} w-full`}
                  disabled={!!saving}
                  onClick={() => save("scheduled")}
                >
                  {saving === "scheduled" && <Loader2 size={16} className="animate-spin" />}{" "}
                  Schedule
                </button>
              )}
              {current?.status === "scheduled" && current.publishedAt && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Goes live {formatDateTime(current.publishedAt)} (checked every 10 minutes).
                </p>
              )}
              <Toggle
                checked={form.featured}
                onChange={(v) => set("featured", v)}
                label="Lead story"
                description="Show in the big homepage slot."
              />
              <Toggle
                checked={form.breaking}
                onChange={(v) => set("breaking", v)}
                label="Breaking"
                description="Show in the red ticker for 48 hours."
              />
            </div>
          </Card>

          <Card title="Details">
            <div className="space-y-4">
              <Field label="Category" htmlFor="cat">
                <select
                  id="cat"
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  className={inputCls}
                >
                  <option value="">Choose…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Type">
                <div className="flex gap-2">
                  {(["news", "opinion"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => set("type", t)}
                      className={`flex-1 py-2 text-sm font-semibold rounded-md border ${
                        form.type === t
                          ? "border-breaking text-breaking bg-breaking/5"
                          : "border-border"
                      }`}
                    >
                      {t === "news" ? "News" : "Opinion"}
                    </button>
                  ))}
                </div>
              </Field>
              <Field
                label="Author"
                htmlFor="author"
                hint="Authors are the people on your Team page."
              >
                <select
                  id="author"
                  value={form.authorId}
                  onChange={(e) => {
                    const a = authors.data?.find((x) => x.id === e.target.value);
                    setForm((f) => ({
                      ...f,
                      authorId: e.target.value,
                      authorName: a?.name ?? SITE.defaultAuthor,
                    }));
                  }}
                  className={inputCls}
                >
                  <option value="">{SITE.defaultAuthor}</option>
                  {authors.data?.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                  {form.authorId && !authors.data?.some((a) => a.id === form.authorId) && (
                    <option value={form.authorId}>{form.authorName}</option>
                  )}
                </select>
              </Field>
              <Field label="URL slug" htmlFor="slug">
                <input
                  id="slug"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                  }}
                  onBlur={() => set("slug", slugify(form.slug))}
                  className={inputCls}
                />
              </Field>
              <Field
                label="Tags"
                htmlFor="tags"
                hint="Press Enter or comma to add. Used by search."
              >
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {form.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 bg-muted text-xs font-semibold pl-2 pr-1 py-1 rounded"
                    >
                      {t}
                      <button
                        type="button"
                        aria-label={`Remove ${t}`}
                        onClick={() =>
                          set(
                            "tags",
                            form.tags.filter((x) => x !== t),
                          )
                        }
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  id="tags"
                  value={tagText}
                  onChange={(e) =>
                    e.target.value.includes(",")
                      ? addTags(e.target.value)
                      : setTagText(e.target.value)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTags(tagText);
                    }
                  }}
                  onBlur={() => tagText && addTags(tagText)}
                  className={inputCls}
                  placeholder="e.g. Guwahati, floods"
                />
              </Field>
            </div>
          </Card>

          <Card title="Cover image">
            {form.cover?.url ? (
              <div className="space-y-3">
                <div className="relative group">
                  <img
                    src={form.cover.url}
                    alt=""
                    className="w-full aspect-video object-cover rounded-md bg-muted"
                  />
                  <button
                    type="button"
                    onClick={() => set("cover", null)}
                    className="absolute top-2 right-2 bg-card/90 rounded-md p-1.5 text-breaking shadow"
                    aria-label="Remove cover image"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <Field
                  label="Caption / alt text"
                  htmlFor="cover-alt"
                  hint="Describe the photo for readers using screen readers."
                >
                  <input
                    id="cover-alt"
                    value={form.cover.alt ?? ""}
                    onChange={(e) => set("cover", { ...form.cover!, alt: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Photo credit" htmlFor="cover-credit">
                  <input
                    id="cover-credit"
                    value={form.cover.credit ?? ""}
                    onChange={(e) => set("cover", { ...form.cover!, credit: e.target.value })}
                    className={inputCls}
                  />
                </Field>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-border rounded-md py-10 cursor-pointer hover:border-breaking text-muted-foreground text-sm">
                {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
                {uploading ? "Uploading…" : "Upload an image (resized automatically)"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => onCover(e.target.files?.[0])}
                />
              </label>
            )}
            {!form.cover?.url && (
              <details className="mt-3 text-xs">
                <summary className="cursor-pointer text-muted-foreground">
                  …or use an image URL
                </summary>
                <input
                  className={`${inputCls} mt-2`}
                  placeholder="https://…"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const url = (e.target as HTMLInputElement).value.trim();
                      if (/^https:\/\//.test(url)) set("cover", { url, alt: "", credit: "" });
                    }
                  }}
                />
              </details>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
