import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, Eye, EyeOff, Mail, MailOpen, Trash2 } from "lucide-react";
import { ErrorState, LoadMore, Spinner, useConfirm, useToast } from "@/components/ui";
import { friendlyError } from "@/lib/errors";
import {
  cmsComments,
  deleteComment,
  deleteMessage,
  deleteSubscriber,
  listMessages,
  listSubscribers,
  setCommentStatus,
  setMessageRead,
  type CommentTab,
} from "@/lib/data/community";
import { formatDateTime, timeAgo } from "@/lib/format";
import { MESSAGE_KINDS, SITE } from "@/lib/site";
import { usePaged } from "@/lib/usePaged";
import { clearAsyncCache, useAsync } from "@/lib/useAsync";
import type { Comment, Message } from "@/types";
import { btnSecondary, iconBtn, PageHeader, StatusBadge, TableWrap, td, th } from "./kit";

// ---------------------------------------------------------------- Comments

export function CmsComments() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as CommentTab) || "recent";
  const toast = useToast();
  const confirm = useConfirm();
  const list = usePaged(`cms:comments:${tab}`, (c) => cmsComments(tab, 30, c));
  const [patch, setPatch] = useState<Record<string, Partial<Comment> | null>>({});

  const rows = list.items
    .filter((c) => patch[c.id] !== null)
    .map((c) => ({ ...c, ...patch[c.id] }));

  const toggle = async (c: Comment) => {
    const status = c.status === "visible" ? "hidden" : "visible";
    try {
      await setCommentStatus(c.id, status);
      setPatch((p) => ({ ...p, [c.id]: { status } }));
      clearAsyncCache("comments:");
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  const remove = async (c: Comment) => {
    if (
      !(await confirm({
        title: "Delete this comment permanently?",
        confirmLabel: "Delete",
        danger: true,
      }))
    )
      return;
    try {
      await deleteComment(c.id);
      setPatch((p) => ({ ...p, [c.id]: null }));
      clearAsyncCache("comments:");
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  const tabs: { id: CommentTab; label: string }[] = [
    { id: "recent", label: "Recent" },
    { id: "reported", label: "Reported" },
    { id: "hidden", label: "Hidden" },
  ];

  return (
    <>
      <PageHeader
        title="Comments"
        description="Comments appear instantly. Hide anything that breaks the rules; readers can report comments."
      />
      <div className="flex gap-1 mb-4 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setParams({ tab: t.id }, { replace: true })}
            className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${
              tab === t.id
                ? "border-breaking text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {list.loading ? (
        <Spinner className="py-10" />
      ) : list.error ? (
        <ErrorState onRetry={list.reload} />
      ) : (
        <>
          <div className="space-y-3">
            {rows.map((c) => (
              <div
                key={c.id}
                className={`bg-card border rounded-lg p-4 ${c.reportCount > 0 ? "border-breaking/40" : "border-border"}`}
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <strong>{c.name}</strong>
                  <span className="text-xs text-muted-foreground">{timeAgo(c.createdAt)}</span>
                  <StatusBadge status={c.status} />
                  {c.reportCount > 0 && (
                    <span className="text-xs font-bold text-breaking">
                      {c.reportCount} report{c.reportCount > 1 ? "s" : ""}
                    </span>
                  )}
                  <span className="ml-auto flex gap-1">
                    <button
                      className={iconBtn}
                      title={c.status === "visible" ? "Hide" : "Show again"}
                      onClick={() => toggle(c)}
                    >
                      {c.status === "visible" ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button
                      className={`${iconBtn} hover:!text-breaking`}
                      title="Delete"
                      onClick={() => remove(c)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </span>
                </div>
                <p className="mt-2 text-sm whitespace-pre-line break-words">{c.text}</p>
                {c.storySlug && (
                  <a
                    href={`/story/${c.storySlug}#comments-heading`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block text-xs text-muted-foreground hover:text-breaking"
                  >
                    on “{c.storyTitle || c.storySlug}”
                  </a>
                )}
              </div>
            ))}
            {rows.length === 0 && (
              <p className="text-sm text-muted-foreground py-8 text-center">Nothing here.</p>
            )}
          </div>
          {list.hasMore && <LoadMore onClick={list.loadMore} loading={list.loadingMore} />}
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------- Inbox

export function CmsInbox() {
  const toast = useToast();
  const confirm = useConfirm();
  const list = usePaged("cms:messages", (c) => listMessages(30, c));
  const [patch, setPatch] = useState<Record<string, Partial<Message> | null>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = list.items
    .filter((m) => patch[m.id] !== null)
    .map((m) => ({ ...m, ...patch[m.id] }));

  const open = async (m: Message) => {
    setOpenId(openId === m.id ? null : m.id);
    if (!m.read) {
      setPatch((p) => ({ ...p, [m.id]: { read: true } }));
      setMessageRead(m.id, true).catch(() => {});
    }
  };

  const markUnread = async (m: Message) => {
    setPatch((p) => ({ ...p, [m.id]: { read: false } }));
    await setMessageRead(m.id, false).catch((err) => toast(friendlyError(err), "error"));
  };

  const remove = async (m: Message) => {
    if (!(await confirm({ title: "Delete this message?", confirmLabel: "Delete", danger: true })))
      return;
    try {
      await deleteMessage(m.id);
      setPatch((p) => ({ ...p, [m.id]: null }));
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Inbox"
        description="Messages and news tips sent through the contact form."
      />
      {list.loading ? (
        <Spinner className="py-10" />
      ) : list.error ? (
        <ErrorState onRetry={list.reload} />
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">No messages yet.</p>
      ) : (
        <div className="bg-card border border-border rounded-lg divide-y divide-border">
          {rows.map((m) => (
            <div key={m.id}>
              <button
                onClick={() => open(m)}
                className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-muted/40"
                aria-expanded={openId === m.id}
              >
                {m.read ? (
                  <MailOpen size={16} className="text-muted-foreground shrink-0" />
                ) : (
                  <Mail size={16} className="text-breaking shrink-0" />
                )}
                <span className={`w-40 truncate text-sm ${m.read ? "" : "font-bold"}`}>
                  {m.name}
                </span>
                <span className="hidden sm:inline text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-28 shrink-0">
                  {MESSAGE_KINDS[m.kind as keyof typeof MESSAGE_KINDS] ?? m.kind}
                </span>
                <span
                  className={`flex-1 truncate text-sm ${m.read ? "text-muted-foreground" : "font-semibold"}`}
                >
                  {m.subject || m.body.slice(0, 80)}
                </span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {timeAgo(m.createdAt)}
                </span>
              </button>
              {openId === m.id && (
                <div className="px-4 pb-4 pl-11 text-sm">
                  <div className="text-xs text-muted-foreground mb-2">
                    {m.email}
                    {m.phone && ` · ${m.phone}`} · {formatDateTime(m.createdAt)}
                  </div>
                  {m.subject && <p className="font-bold mb-1">{m.subject}</p>}
                  <p className="whitespace-pre-line break-words">{m.body}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      className={btnSecondary}
                      href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || `Your message to ${SITE.name}`}`)}`}
                    >
                      Reply by email
                    </a>
                    <button className={btnSecondary} onClick={() => markUnread(m)}>
                      Mark unread
                    </button>
                    <button className={`${btnSecondary} !text-breaking`} onClick={() => remove(m)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {list.hasMore && <LoadMore onClick={list.loadMore} loading={list.loadingMore} />}
    </>
  );
}

// ---------------------------------------------------------------- Subscribers

function csvCell(v: string) {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function CmsSubscribers() {
  const toast = useToast();
  const confirm = useConfirm();
  const list = useAsync("cms:subscribers", listSubscribers);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const rows = (list.data ?? []).filter((s) => !removed.has(s.id));
  const active = rows.filter((s) => s.status === "active");

  const exportCsv = () => {
    const lines = [
      ["email", "subscribed_at", "unsubscribe_url"].join(","),
      ...active.map((s) =>
        [s.email, s.createdAt?.toISOString() ?? "", `${SITE.url}/api/unsubscribe?token=${s.token}`]
          .map(csvCell)
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const remove = async (id: string, email: string) => {
    if (
      !(await confirm({
        title: `Remove ${email}?`,
        message: "This deletes their record completely.",
        confirmLabel: "Remove",
        danger: true,
      }))
    )
      return;
    try {
      await deleteSubscriber(id);
      setRemoved((r) => new Set(r).add(id));
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Subscribers"
        description={
          <>
            {active.length} active subscribers. Export the list to send the newsletter from any
            email tool. Each row includes a personal unsubscribe link to paste into your emails.
          </>
        }
        actions={
          <button className={btnSecondary} onClick={exportCsv} disabled={active.length === 0}>
            <Download size={16} /> Export CSV
          </button>
        }
      />
      {list.loading ? (
        <Spinner className="py-10" />
      ) : list.error ? (
        <ErrorState onRetry={list.reload} />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={th}>Email</th>
              <th className={th}>Status</th>
              <th className={th}>Joined</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td className={td}>{s.email}</td>
                <td className={td}>
                  <StatusBadge status={s.status} />
                </td>
                <td className={`${td} text-xs text-muted-foreground`}>
                  {formatDateTime(s.createdAt)}
                </td>
                <td className={`${td} text-right`}>
                  <button
                    className={`${iconBtn} hover:!text-breaking`}
                    aria-label={`Remove ${s.email}`}
                    onClick={() => remove(s.id, s.email)}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                  No subscribers yet.
                </td>
              </tr>
            )}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
