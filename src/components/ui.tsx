/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";

export function Spinner({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      className={`flex items-center justify-center gap-2 text-muted-foreground ${className}`}
    >
      <Loader2 size={18} className="animate-spin" aria-hidden="true" />
      <span className="text-sm">{label ?? "Loading…"}</span>
    </div>
  );
}

export function PageLoader({ label }: { label?: string }) {
  return <Spinner label={label} className="min-h-[50vh]" />;
}

export function ErrorState({
  title = "We couldn't load this",
  message = "Please check your connection and try again.",
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="mx-auto max-w-md text-center py-16 px-4">
      <AlertTriangle className="mx-auto text-breaking" size={32} aria-hidden="true" />
      <h2 className="mt-3 text-lg font-bold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 inline-flex items-center bg-navy text-white px-4 py-2 text-sm font-semibold rounded-md hover:bg-navy-deep dark:bg-foreground dark:text-background"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="py-16 text-center text-muted-foreground">{children}</div>;
}

export function SectionTitle({
  children,
  accent,
  as: Tag = "h2",
  right,
}: {
  children: ReactNode;
  accent?: boolean;
  as?: "h1" | "h2";
  right?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div className="flex items-center gap-3">
        <span
          className={`h-7 w-1.5 shrink-0 ${accent ? "bg-breaking" : "bg-navy dark:bg-foreground"}`}
          aria-hidden="true"
        />
        <Tag className="text-2xl sm:text-3xl font-black tracking-tight">{children}</Tag>
      </div>
      {right}
    </div>
  );
}

export function LoadMore({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <div className="mt-10 flex justify-center">
      <button
        onClick={onClick}
        disabled={loading}
        className="inline-flex items-center gap-2 border border-border bg-card px-5 py-2.5 text-sm font-semibold rounded-md hover:border-breaking hover:text-breaking disabled:opacity-60"
      >
        {loading && <Loader2 size={15} className="animate-spin" />} Load more
      </button>
    </div>
  );
}

// ---------- Page metadata ----------

function setMeta(attr: "name" | "property", key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

/** Sets the document title, description, canonical URL and social tags. */
export function useSeo({
  title,
  description,
  image,
  path,
  type = "website",
  noindex = false,
}: {
  title?: string;
  description?: string;
  image?: string;
  path?: string;
  type?: string;
  noindex?: boolean;
}) {
  useEffect(() => {
    const site = "NE Time Digital";
    const fullTitle = title ? `${title} | ${site}` : `${site} — News from Assam & Northeast India`;
    document.title = fullTitle;
    const desc =
      description ||
      "The modern digital voice of Northeast India. Fast, clean, mobile-first journalism from Assam and beyond.";
    const url = `${window.location.origin}${path ?? window.location.pathname}`;
    setMeta("name", "description", desc);
    setMeta("property", "og:title", title || site);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:type", type);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", image || `${window.location.origin}/og-default.png`);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "robots", noindex ? "noindex" : "index, follow");
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = url;
  }, [title, description, image, path, type, noindex]);
}

// ---------- Toasts ----------

type ToastKind = "success" | "error" | "info";
interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

const ToastContext = createContext<(text: string, kind?: ToastKind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

// ---------- Confirm dialog ----------

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
}
const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmContext);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(
    null,
  );

  const toast = useCallback((text: string, kind: ToastKind = "success") => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      kind === "error" ? 7000 : 4000,
    );
  }, []);

  const confirm = useCallback(
    (o: ConfirmOptions) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })),
    [],
  );

  const close = (value: boolean) => {
    dialog?.resolve(value);
    setDialog(null);
  };

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const icon = { success: CheckCircle2, error: AlertTriangle, info: Info };

  return (
    <ToastContext.Provider value={toast}>
      <ConfirmContext.Provider value={confirm}>
        {children}
        <div
          aria-live="polite"
          className="fixed z-[100] bottom-4 right-4 left-4 sm:left-auto flex flex-col gap-2 sm:w-96"
        >
          {toasts.map((t) => {
            const Icon = icon[t.kind];
            return (
              <div
                key={t.id}
                className={`flex items-start gap-3 rounded-md border px-4 py-3 shadow-lg text-sm bg-card ${
                  t.kind === "error" ? "border-breaking" : "border-border"
                }`}
              >
                <Icon
                  size={18}
                  className={
                    t.kind === "error"
                      ? "text-breaking"
                      : t.kind === "success"
                        ? "text-green-600"
                        : "text-muted-foreground"
                  }
                />
                <span className="flex-1">{t.text}</span>
                <button
                  aria-label="Dismiss"
                  onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X size={16} />
                </button>
              </div>
            );
          })}
        </div>
        {dialog && (
          <div
            className="fixed inset-0 z-[90] bg-black/50 flex items-center justify-center p-4"
            onClick={() => close(false)}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="confirm-title"
              className="w-full max-w-sm bg-card border border-border rounded-lg p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="confirm-title" className="text-lg font-bold">
                {dialog.title}
              </h2>
              {dialog.message && (
                <p className="mt-2 text-sm text-muted-foreground">{dialog.message}</p>
              )}
              <div className="mt-6 flex justify-end gap-2">
                <button
                  onClick={() => close(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-md border border-border hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  autoFocus
                  onClick={() => close(true)}
                  className={`px-4 py-2 text-sm font-semibold rounded-md text-white ${
                    dialog.danger ? "bg-breaking hover:opacity-90" : "bg-navy hover:bg-navy-deep"
                  }`}
                >
                  {dialog.confirmLabel ?? "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}
