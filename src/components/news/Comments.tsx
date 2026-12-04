import { useState } from "react";
import { Flag, Loader2, MessageSquare, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { friendlyError } from "@/lib/errors";
import {
  COMMENT_MAX,
  deleteComment,
  postComment,
  reportComment,
  storyComments,
} from "@/lib/data/community";
import type { Cursor } from "@/lib/data/common";
import { timeAgo } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import type { Comment, Story } from "@/types";
import { useConfirm, useToast } from "../ui";

function Avatar({ name, photoURL }: { name: string; photoURL: string }) {
  if (photoURL) {
    return (
      <img
        src={photoURL}
        alt=""
        className="h-9 w-9 rounded-full shrink-0"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <span className="h-9 w-9 rounded-full shrink-0 bg-navy text-white inline-flex items-center justify-center text-sm font-bold">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export function Comments({ story }: { story: Story }) {
  const { user, signInWithGoogle, logout } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const first = useAsync(`comments:${story.id}`, () => storyComments(story.id));
  const [extra, setExtra] = useState<Comment[]>([]);
  const [cursor, setCursor] = useState<Cursor>(undefined);
  const [posted, setPosted] = useState<Comment[]>([]);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [reported, setReported] = useState<Set<string>>(new Set());
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const nextCursor = cursor === undefined ? first.data?.cursor : cursor;
  const comments = [...posted, ...(first.data?.items ?? []), ...extra].filter(
    (c, i, all) => !removed.has(c.id) && all.findIndex((x) => x.id === c.id) === i,
  );

  const signIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !text.trim()) return;
    setBusy(true);
    try {
      const input = {
        storyId: story.id,
        storySlug: story.slug,
        storyTitle: story.title,
        uid: user.uid,
        name: user.displayName || "Reader",
        photoURL: user.photoURL || "",
        text,
      };
      const id = await postComment(input);
      setPosted((p) => [
        {
          ...input,
          id,
          text: text.trim(),
          status: "visible",
          reportCount: 0,
          createdAt: new Date(),
        },
        ...p,
      ]);
      setText("");
      toast("Comment posted.");
    } catch (err) {
      toast(friendlyError(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: Comment) => {
    if (!(await confirm({ title: "Delete your comment?", confirmLabel: "Delete", danger: true })))
      return;
    try {
      await deleteComment(c.id);
      setRemoved((r) => new Set(r).add(c.id));
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  const report = async (c: Comment) => {
    if (!user) return signIn();
    if (
      !(await confirm({
        title: "Report this comment?",
        message: "Our editors will review it against the community guidelines.",
        confirmLabel: "Report",
      }))
    )
      return;
    try {
      await reportComment(c.id, user.uid);
      setReported((r) => new Set(r).add(c.id));
      toast("Thanks. Our editors will take a look.");
    } catch {
      // Already reported by this reader (the rules allow one report each).
      setReported((r) => new Set(r).add(c.id));
      toast("You've already reported this comment.", "info");
    }
  };

  const loadMore = async () => {
    if (!nextCursor) return;
    setLoadingMore(true);
    try {
      const page = await storyComments(story.id, 20, nextCursor);
      setExtra((x) => [...x, ...page.items]);
      setCursor(page.cursor);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section className="mt-12 border-t border-border pt-8" aria-labelledby="comments-heading">
      <h2
        id="comments-heading"
        className="text-2xl font-black tracking-tight flex items-center gap-2"
      >
        <MessageSquare size={22} aria-hidden="true" /> Comments
      </h2>

      {user ? (
        <form onSubmit={submit} className="mt-5">
          <div className="flex gap-3">
            <Avatar name={user.displayName || "R"} photoURL={user.photoURL || ""} />
            <div className="flex-1">
              <label htmlFor="comment-text" className="sr-only">
                Your comment
              </label>
              <textarea
                id="comment-text"
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, COMMENT_MAX))}
                rows={3}
                placeholder="Share your view. Be respectful."
                className="w-full bg-card border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-breaking"
              />
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <span>
                  Commenting as <strong>{user.displayName || user.email}</strong> ·{" "}
                  <button type="button" onClick={() => logout()} className="underline">
                    sign out
                  </button>
                </span>
                <span className="flex items-center gap-3">
                  {text.length}/{COMMENT_MAX}
                  <button
                    disabled={busy || !text.trim()}
                    className="bg-navy text-white dark:bg-foreground dark:text-background px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-sm disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    {busy && <Loader2 size={13} className="animate-spin" />} Post
                  </button>
                </span>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="mt-5 bg-muted rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm">Sign in to join the conversation.</p>
          <button
            onClick={signIn}
            className="bg-card border border-border px-4 py-2 text-sm font-semibold rounded-md hover:border-breaking"
          >
            Sign in with Google
          </button>
        </div>
      )}

      <ul className="mt-8 space-y-6">
        {first.loading && <li className="text-sm text-muted-foreground">Loading comments…</li>}
        {first.error && (
          <li className="text-sm text-muted-foreground">Comments couldn't be loaded right now.</li>
        )}
        {!first.loading && !first.error && comments.length === 0 && (
          <li className="text-sm text-muted-foreground">No comments yet. Be the first.</li>
        )}
        {comments.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar name={c.name} photoURL={c.photoURL} />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 text-sm">
                <span className="font-bold">{c.name}</span>
                <span className="text-xs text-muted-foreground">{timeAgo(c.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed whitespace-pre-line break-words">
                {c.text}
              </p>
              <div className="mt-1 flex gap-4 text-xs text-muted-foreground">
                {user?.uid === c.uid ? (
                  <button
                    onClick={() => remove(c)}
                    className="inline-flex items-center gap-1 hover:text-breaking"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                ) : reported.has(c.id) ? (
                  <span>Reported</span>
                ) : (
                  <button
                    onClick={() => report(c)}
                    className="inline-flex items-center gap-1 hover:text-breaking"
                  >
                    <Flag size={12} /> Report
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {nextCursor && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className="mt-6 text-sm font-semibold text-breaking hover:underline disabled:opacity-60"
        >
          {loadingMore ? "Loading…" : "Show more comments"}
        </button>
      )}
    </section>
  );
}
