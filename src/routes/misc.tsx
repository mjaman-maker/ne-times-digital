import { Component, useMemo, useState, type ErrorInfo, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, Mail, MapPin, Phone } from "lucide-react";
import { VideoCard, VideoModal } from "@/components/news/VideoStrip";
import { EmptyState, ErrorState, PageLoader, SectionTitle, useSeo } from "@/components/ui";
import { friendlyError } from "@/lib/errors";
import { useSite } from "@/contexts/SiteContext";
import { sendMessage } from "@/lib/data/community";
import { getPage, publishedVideos } from "@/lib/data/content";
import { formatDate } from "@/lib/format";
import { sanitizeHtml } from "@/lib/sanitize";
import { MESSAGE_KINDS, SITE, STATIC_PAGES, type MessageKind } from "@/lib/site";
import { useAsync } from "@/lib/useAsync";
import type { Video } from "@/types";

export function NotFound() {
  useSeo({ title: "Page not found", noindex: true });
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-7xl font-black text-breaking">404</p>
      <h1 className="mt-4 text-2xl font-black">We couldn't find that page</h1>
      <p className="mt-2 text-muted-foreground">
        The link may be broken or the page may have been removed.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          to="/"
          className="bg-navy text-white px-5 py-2.5 rounded-md text-sm font-semibold hover:bg-navy-deep"
        >
          Go to the homepage
        </Link>
        <Link
          to="/latest"
          className="border border-border px-5 py-2.5 rounded-md text-sm font-semibold hover:border-breaking"
        >
          Latest stories
        </Link>
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI error", error, info.componentStack);
  }
  render() {
    if (this.state.failed) {
      return (
        <ErrorState
          title="Something went wrong"
          message="An unexpected error occurred while showing this page."
          onRetry={() => window.location.reload()}
        />
      );
    }
    return this.props.children;
  }
}

export function VideosPage() {
  useSeo({ title: "Video News", description: "Video reports from across Northeast India." });
  const { data, loading, error, reload } = useAsync("list:videos", () => publishedVideos(48));
  const [playing, setPlaying] = useState<Video | null>(null);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8 border-b border-border pb-4">
        <SectionTitle as="h1" accent>
          Video News
        </SectionTitle>
      </div>
      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState>No videos yet. Check back soon.</EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.map((v) => (
            <VideoCard key={v.id} video={v} onPlay={setPlaying} />
          ))}
        </div>
      )}
      <VideoModal video={playing} onClose={() => setPlaying(null)} />
    </div>
  );
}

export function StaticPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data, loading, error, reload } = useAsync(`page:${slug}`, () => getPage(slug));
  const html = useMemo(() => sanitizeHtml(data?.content ?? ""), [data?.content]);
  const fallbackTitle = STATIC_PAGES.find((p) => p.slug === slug)?.title;
  useSeo({ title: data?.title ?? fallbackTitle });
  if (loading) return <PageLoader />;
  if (error) return <ErrorState onRetry={reload} />;
  if (!data) return <NotFound />;
  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{data.title}</h1>
      {data.updatedAt && (
        <p className="mt-2 text-xs text-muted-foreground">
          Last updated {formatDate(data.updatedAt)}
        </p>
      )}
      <div
        className="article-body prose prose-lg dark:prose-invert max-w-none mt-8 prose-a:text-breaking"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  );
}

const inputCls =
  "w-full bg-card border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-breaking";

export function ContactPage() {
  const [params] = useSearchParams();
  const { settings } = useSite();
  const initialKind = (params.get("kind") ?? "contact") as MessageKind;
  const [form, setForm] = useState({
    kind: initialKind in MESSAGE_KINDS ? initialKind : "contact",
    name: "",
    email: "",
    phone: "",
    subject: "",
    body: "",
    website: "",
  });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const isTip = form.kind === "tip";
  useSeo({
    title: isTip ? "Send a News Tip" : "Contact Us",
    description: `Get in touch with the ${SITE.name} newsroom.`,
  });

  const set =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setState("sending");
    try {
      await sendMessage(form);
      setState("sent");
    } catch (err) {
      setError(friendlyError(err));
      setState("idle");
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 grid md:grid-cols-[1fr_280px] gap-10">
      <div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
          {isTip ? "Send us a news tip" : "Contact the newsroom"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {isTip
            ? "Seen something we should report? Tell us. We protect our sources and never publish your details without permission."
            : "Questions, corrections, partnerships or feedback: we read every message."}
        </p>
        {state === "sent" ? (
          <div className="mt-8 bg-muted rounded-md p-6 flex gap-3" role="status">
            <CheckCircle2 className="text-green-600 shrink-0" />
            <div>
              <p className="font-bold">Thank you, your message has reached our team.</p>
              <p className="text-sm text-muted-foreground mt-1">
                We'll reply to {form.email} if we need more details.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label htmlFor="c-kind" className="block text-sm font-semibold mb-1">
                What is this about?
              </label>
              <select id="c-kind" value={form.kind} onChange={set("kind")} className={inputCls}>
                {Object.entries(MESSAGE_KINDS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-name" className="block text-sm font-semibold mb-1">
                  Your name
                </label>
                <input
                  id="c-name"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={form.name}
                  onChange={set("name")}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="c-email" className="block text-sm font-semibold mb-1">
                  Email
                </label>
                <input
                  id="c-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={set("email")}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-phone" className="block text-sm font-semibold mb-1">
                  Phone <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="c-phone"
                  type="tel"
                  maxLength={30}
                  autoComplete="tel"
                  value={form.phone}
                  onChange={set("phone")}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="c-subject" className="block text-sm font-semibold mb-1">
                  Subject
                </label>
                <input
                  id="c-subject"
                  maxLength={200}
                  value={form.subject}
                  onChange={set("subject")}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label htmlFor="c-body" className="block text-sm font-semibold mb-1">
                {isTip ? "What happened? Where and when?" : "Message"}
              </label>
              <textarea
                id="c-body"
                required
                minLength={10}
                maxLength={5000}
                rows={7}
                value={form.body}
                onChange={set("body")}
                className={inputCls}
              />
            </div>
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
              value={form.website}
              onChange={set("website")}
            />
            {error && (
              <p className="text-sm text-breaking" role="alert">
                {error}
              </p>
            )}
            <button
              disabled={state === "sending"}
              className="bg-navy text-white dark:bg-foreground dark:text-background px-6 py-2.5 rounded-md text-sm font-bold hover:opacity-90 disabled:opacity-60 inline-flex items-center gap-2"
            >
              {state === "sending" && <Loader2 size={15} className="animate-spin" />} Send message
            </button>
            <p className="text-xs text-muted-foreground">
              By sending this you agree to our{" "}
              <Link to="/page/privacy" className="underline">
                privacy policy
              </Link>
              .
            </p>
          </form>
        )}
      </div>
      <aside className="space-y-5 text-sm">
        <div className="bg-muted rounded-md p-5 space-y-3">
          <h2 className="font-bold">Newsroom</h2>
          {settings.contactEmail && (
            <p className="flex gap-2">
              <Mail size={16} className="shrink-0 mt-0.5" />
              <a href={`mailto:${settings.contactEmail}`} className="hover:text-breaking break-all">
                {settings.contactEmail}
              </a>
            </p>
          )}
          {settings.contactPhone && (
            <p className="flex gap-2">
              <Phone size={16} className="shrink-0 mt-0.5" />
              <a href={`tel:${settings.contactPhone}`} className="hover:text-breaking">
                {settings.contactPhone}
              </a>
            </p>
          )}
          <p className="flex gap-2">
            <MapPin size={16} className="shrink-0 mt-0.5" /> {settings.address}
          </p>
        </div>
        <div className="rounded-md border border-border p-5">
          <h2 className="font-bold">Corrections</h2>
          <p className="mt-1 text-muted-foreground">
            Spotted an error? Choose “General enquiry” and include the story link. See our{" "}
            <Link to="/page/editorial-standards" className="underline">
              editorial standards
            </Link>
            .
          </p>
        </div>
      </aside>
    </div>
  );
}

export function UnsubscribedPage() {
  const [params] = useSearchParams();
  const failed = params.get("error") === "1";
  useSeo({ title: "Newsletter", noindex: true });
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-black">
        {failed ? "That unsubscribe link didn't work" : "You've been unsubscribed"}
      </h1>
      <p className="mt-3 text-muted-foreground">
        {failed
          ? "It may have expired or already been used. Contact us and we'll remove you by hand."
          : "You won't receive the Northeast Brief any more. You can rejoin from the homepage at any time."}
      </p>
      <Link
        to={failed ? "/contact" : "/"}
        className="mt-8 inline-block text-breaking font-semibold hover:underline"
      >
        {failed ? "Contact us" : "Back to the homepage"}
      </Link>
    </div>
  );
}
