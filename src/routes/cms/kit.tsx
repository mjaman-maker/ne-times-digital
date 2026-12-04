import type { ReactNode } from "react";

export const inputCls =
  "w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-breaking/60 disabled:opacity-60";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 bg-navy text-white hover:bg-navy-deep dark:bg-foreground dark:text-background px-4 py-2 rounded-md text-sm font-semibold transition-colors disabled:opacity-60";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 border border-border bg-background hover:bg-muted px-4 py-2 rounded-md text-sm font-semibold transition-colors disabled:opacity-60";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 border border-breaking/40 text-breaking hover:bg-breaking hover:text-white px-3 py-2 rounded-md text-sm font-semibold transition-colors disabled:opacity-60";
export const iconBtn =
  "inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  children,
  className = "",
}: {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-card border border-border rounded-lg ${className}`}>
      {title && <h2 className="px-5 py-3 border-b border-border text-sm font-bold">{title}</h2>}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5"
      >
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`mt-0.5 relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
          checked ? "bg-breaking" : "bg-muted-foreground/30"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </button>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
    </label>
  );
}

const statusStyles: Record<string, string> = {
  published: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  visible: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  active: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  hidden: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  unsubscribed: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
        statusStyles[status] ?? "bg-muted"
      }`}
    >
      {status}
    </span>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-lg overflow-x-auto">
      <table className="w-full text-sm text-left">{children}</table>
    </div>
  );
}

export const th =
  "px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground bg-muted/40 border-b border-border whitespace-nowrap";
export const td = "px-4 py-3 border-b border-border align-middle";
