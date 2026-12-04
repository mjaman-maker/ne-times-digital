import { Link } from "react-router-dom";
import { Clock, FileText, Flag, Inbox, Mail, PenLine, Plus } from "lucide-react";
import { ErrorState, Spinner } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { countReportedComments, countSubscribers, countUnreadMessages } from "@/lib/data/community";
import { cmsStories, countStories, latestStories } from "@/lib/data/stories";
import { compactNumber, timeAgo } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { btnPrimary, Card, PageHeader, StatusBadge } from "./kit";

export function CmsDashboard() {
  const { user } = useAuth();
  const stats = useAsync("cms:stats", async () => {
    const [published, drafts, scheduled, reported, unread, subscribers] = await Promise.all([
      countStories("published"),
      countStories("draft"),
      countStories("scheduled"),
      countReportedComments(),
      countUnreadMessages(),
      countSubscribers(),
    ]);
    return { published, drafts, scheduled, reported, unread, subscribers };
  });
  const recent = useAsync("cms:recent", async () => (await cmsStories({}, 8)).items);
  const popular = useAsync("cms:popular", async () =>
    (await latestStories(50)).items.sort((a, b) => b.views - a.views).slice(0, 5),
  );

  const tiles = stats.data
    ? [
        {
          label: "Published",
          value: stats.data.published,
          Icon: FileText,
          to: "/cms/stories?status=published",
        },
        {
          label: "Drafts",
          value: stats.data.drafts,
          Icon: PenLine,
          to: "/cms/stories?status=draft",
        },
        {
          label: "Scheduled",
          value: stats.data.scheduled,
          Icon: Clock,
          to: "/cms/stories?status=scheduled",
        },
        {
          label: "Reported comments",
          value: stats.data.reported,
          Icon: Flag,
          to: "/cms/comments?tab=reported",
          alert: stats.data.reported > 0,
        },
        {
          label: "Unread messages",
          value: stats.data.unread,
          Icon: Inbox,
          to: "/cms/inbox",
          alert: stats.data.unread > 0,
        },
        { label: "Subscribers", value: stats.data.subscribers, Icon: Mail, to: "/cms/subscribers" },
      ]
    : [];

  return (
    <>
      <PageHeader
        title={`Welcome${user?.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}`}
        description="Here's what's happening in the newsroom."
        actions={
          <Link to="/cms/stories/new" className={btnPrimary}>
            <Plus size={16} /> New story
          </Link>
        }
      />

      {stats.loading ? (
        <Spinner className="py-10" />
      ) : stats.error ? (
        <ErrorState onRetry={stats.reload} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {tiles.map(({ label, value, Icon, to, alert }) => (
            <Link
              key={label}
              to={to}
              className={`bg-card border rounded-lg p-4 hover:shadow-sm transition-shadow ${
                alert ? "border-breaking/50" : "border-border"
              }`}
            >
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-semibold">{label}</span>
                <Icon size={16} className={alert ? "text-breaking" : ""} />
              </div>
              <div className="mt-2 text-3xl font-black">{compactNumber(value)}</div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8 grid lg:grid-cols-[2fr_1fr] gap-6">
        <Card title="Recently edited">
          {recent.loading ? (
            <Spinner />
          ) : (
            <ul className="divide-y divide-border -my-2">
              {(recent.data ?? []).map((s) => (
                <li key={s.id} className="py-2.5 flex items-center gap-3">
                  <StatusBadge status={s.status} />
                  <Link
                    to={`/cms/stories/${s.id}`}
                    className="flex-1 min-w-0 truncate text-sm font-semibold hover:text-breaking"
                  >
                    {s.title || "(untitled)"}
                  </Link>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {timeAgo(s.updatedAt)}
                  </span>
                </li>
              ))}
              {recent.data?.length === 0 && (
                <li className="py-2 text-sm text-muted-foreground">No stories yet.</li>
              )}
            </ul>
          )}
        </Card>
        <Card title="Most read (recent stories)">
          {popular.loading ? (
            <Spinner />
          ) : (
            <ol className="space-y-3">
              {(popular.data ?? []).map((s, i) => (
                <li key={s.id} className="flex gap-3 text-sm">
                  <span className="font-black text-breaking w-5">{i + 1}</span>
                  <a
                    href={`/story/${s.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 font-semibold hover:text-breaking line-clamp-2"
                  >
                    {s.title}
                  </a>
                  <span className="text-muted-foreground text-xs whitespace-nowrap">
                    {compactNumber(s.views)} views
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
