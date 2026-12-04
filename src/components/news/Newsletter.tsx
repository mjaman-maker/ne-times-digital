import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { subscribe } from "@/lib/data/community";
import { friendlyError } from "@/lib/errors";

export function NewsletterBox() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "sending" | "done" | "already">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setState("sending");
    try {
      const res = await subscribe(email.trim(), website);
      setState(res.already ? "already" : "done");
    } catch (err) {
      setError(friendlyError(err));
      setState("idle");
    }
  };

  return (
    <div className="bg-navy text-white p-5 rounded-md">
      <div className="text-xs uppercase tracking-widest text-white/60 font-semibold">
        Newsletter
      </div>
      <h3 className="mt-1 font-black text-lg leading-tight">The Northeast Brief</h3>
      <p className="mt-1 text-xs text-white/70">
        The most important stories from the region, by email. Join the list.
      </p>
      {state === "done" || state === "already" ? (
        <p className="mt-3 flex items-center gap-2 text-sm font-semibold" role="status">
          <CheckCircle2 size={18} className="text-green-400" />
          {state === "done" ? "You're subscribed. Thank you!" : "You're already on the list."}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3">
          <div className="flex gap-2">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="flex-1 min-w-0 bg-navy-deep border border-white/15 text-sm px-3 py-2 rounded-sm placeholder:text-white/40 focus:outline-none focus:border-breaking"
            />
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
              name="website"
            />
            <button
              disabled={state === "sending"}
              className="bg-breaking text-breaking-foreground px-3 py-2 text-xs font-bold uppercase tracking-wider rounded-sm hover:opacity-90 disabled:opacity-60 inline-flex items-center gap-1"
            >
              {state === "sending" && <Loader2 size={13} className="animate-spin" />} Join
            </button>
          </div>
          {error && (
            <p className="mt-2 text-xs text-red-300" role="alert">
              {error}
            </p>
          )}
          <p className="mt-2 text-[11px] text-white/50">Unsubscribe any time from any email.</p>
        </form>
      )}
    </div>
  );
}
