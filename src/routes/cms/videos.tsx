import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ErrorState, Spinner, useConfirm, useToast } from "@/components/ui";
import { friendlyError } from "@/lib/errors";
import { useSite } from "@/contexts/SiteContext";
import { allVideos, deleteVideo, saveVideo } from "@/lib/data/content";
import { formatDate, parseYouTubeId, youTubeThumb } from "@/lib/format";
import { clearAsyncCache, useAsync } from "@/lib/useAsync";
import type { Video } from "@/types";
import {
  btnPrimary,
  btnSecondary,
  Card,
  Field,
  iconBtn,
  inputCls,
  PageHeader,
  StatusBadge,
  Toggle,
} from "./kit";

type Draft = Omit<Video, "id"> & { id?: string; url: string };
const blank = (): Draft => ({
  title: "",
  url: "",
  youtubeId: "",
  duration: "",
  category: "",
  live: false,
  status: "published",
  publishedAt: null,
});

export function CmsVideos() {
  const { categories } = useSite();
  const toast = useToast();
  const confirm = useConfirm();
  const list = useAsync("cms:videos", allVideos);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const youtubeId = parseYouTubeId(draft.url);
    if (!youtubeId) {
      toast("That doesn't look like a YouTube link.", "error");
      return;
    }
    setBusy(true);
    try {
      const { url, ...rest } = draft;
      await saveVideo({ ...rest, youtubeId });
      clearAsyncCache();
      list.reload();
      setDraft(null);
      toast("Video saved.");
    } catch (err) {
      toast(friendlyError(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (v: Video) => {
    if (
      !(await confirm({
        title: "Delete this video?",
        message: v.title,
        confirmLabel: "Delete",
        danger: true,
      }))
    )
      return;
    try {
      await deleteVideo(v.id);
      clearAsyncCache();
      list.reload();
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  const previewId = draft ? parseYouTubeId(draft.url) : null;

  return (
    <>
      <PageHeader
        title="Videos"
        description="YouTube videos shown in the homepage strip and on /videos."
        actions={
          <button className={btnPrimary} onClick={() => setDraft(blank())}>
            <Plus size={16} /> Add video
          </button>
        }
      />

      {draft && (
        <Card title={draft.id ? "Edit video" : "Add a video"} className="mb-6">
          <form onSubmit={save} className="grid lg:grid-cols-[1fr_280px] gap-6">
            <div className="space-y-4">
              <Field
                label="YouTube link"
                htmlFor="v-url"
                hint="Paste a youtube.com or youtu.be link (videos, shorts and live streams work)."
              >
                <input
                  id="v-url"
                  required
                  value={draft.url}
                  onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                  className={inputCls}
                  placeholder="https://www.youtube.com/watch?v=…"
                />
              </Field>
              <Field label="Title" htmlFor="v-title">
                <input
                  id="v-title"
                  required
                  maxLength={200}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Duration" htmlFor="v-dur" hint="e.g. 04:12 (optional)">
                  <input
                    id="v-dur"
                    value={draft.duration}
                    maxLength={10}
                    onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Category" htmlFor="v-cat">
                  <select
                    id="v-cat"
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className={inputCls}
                  >
                    <option value="">None</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="flex flex-wrap gap-6">
                <Toggle
                  checked={draft.live}
                  onChange={(v) => setDraft({ ...draft, live: v })}
                  label="Live stream"
                  description="Shows a LIVE badge."
                />
                <Toggle
                  checked={draft.status === "published"}
                  onChange={(v) => setDraft({ ...draft, status: v ? "published" : "draft" })}
                  label="Published"
                />
              </div>
              <div className="flex gap-2">
                <button className={btnPrimary} disabled={busy}>
                  Save video
                </button>
                <button type="button" className={btnSecondary} onClick={() => setDraft(null)}>
                  Cancel
                </button>
              </div>
            </div>
            <div>
              {previewId ? (
                <img
                  src={youTubeThumb(previewId)}
                  alt=""
                  className="w-full aspect-video object-cover rounded-md"
                />
              ) : (
                <div className="w-full aspect-video rounded-md bg-muted flex items-center justify-center text-xs text-muted-foreground">
                  Preview
                </div>
              )}
            </div>
          </form>
        </Card>
      )}

      {list.loading ? (
        <Spinner className="py-10" />
      ) : list.error ? (
        <ErrorState onRetry={list.reload} />
      ) : list.data?.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No videos yet. The homepage video strip stays hidden until you add one.
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {list.data?.map((v) => (
            <div key={v.id} className="bg-card border border-border rounded-lg overflow-hidden">
              <img
                src={youTubeThumb(v.youtubeId)}
                alt=""
                className="w-full aspect-video object-cover"
                loading="lazy"
              />
              <div className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <StatusBadge status={v.status} />
                  {v.live && <span className="text-[11px] font-bold text-breaking">LIVE</span>}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formatDate(v.publishedAt)}
                  </span>
                </div>
                <p className="text-sm font-semibold line-clamp-2">{v.title}</p>
                <div className="mt-2 flex justify-end">
                  <button
                    className={iconBtn}
                    aria-label="Edit"
                    onClick={() => setDraft({ ...v, url: `https://youtu.be/${v.youtubeId}` })}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className={`${iconBtn} hover:!text-breaking`}
                    aria-label="Delete"
                    onClick={() => remove(v)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
