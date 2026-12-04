import { useState } from "react";
import { Loader2, Pencil, Plus, Save, UserMinus } from "lucide-react";
import { ErrorState, PageLoader, Spinner, useConfirm, useToast } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { friendlyError } from "@/lib/errors";
import { useSite } from "@/contexts/SiteContext";
import { listStaff, setStaffRole } from "@/lib/data/community";
import { getAuthor, listAuthors, saveAuthor, saveSettings } from "@/lib/data/content";
import { uploadImage } from "@/lib/images";
import { clearAsyncCache, useAsync } from "@/lib/useAsync";
import type { Author, SiteSettings } from "@/types";
import {
  btnPrimary,
  btnSecondary,
  Card,
  Field,
  iconBtn,
  inputCls,
  PageHeader,
  TableWrap,
  td,
  th,
} from "./kit";

// ---------------------------------------------------------------- Author profile form

function AuthorForm({
  author,
  onSaved,
  onCancel,
}: {
  author: Author;
  onSaved: (a: Author) => void;
  onCancel?: () => void;
}) {
  const toast = useToast();
  const [a, setA] = useState(author);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const photo = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadImage(file, `authors/${a.id}`);
      setA((x) => ({ ...x, photoURL: url }));
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveAuthor({ ...a, name: a.name.trim() });
      clearAsyncCache();
      toast("Profile saved.");
      onSaved(a);
    } catch (err) {
      toast(friendlyError(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="grid sm:grid-cols-[120px_1fr] gap-5">
      <div className="flex flex-col items-center gap-2">
        {a.photoURL ? (
          <img
            src={a.photoURL}
            alt=""
            className="h-24 w-24 rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="h-24 w-24 rounded-full bg-navy text-white text-3xl font-black inline-flex items-center justify-center">
            {a.name.charAt(0) || "?"}
          </span>
        )}
        <label className="text-xs font-semibold text-breaking cursor-pointer">
          {uploading ? "Uploading…" : "Change photo"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => photo(e.target.files?.[0])}
          />
        </label>
      </div>
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name (byline)" htmlFor={`an-${a.id}`}>
            <input
              id={`an-${a.id}`}
              required
              maxLength={100}
              value={a.name}
              onChange={(e) => setA({ ...a, name: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Title" htmlFor={`at-${a.id}`} hint="e.g. Senior Correspondent, Guwahati">
            <input
              id={`at-${a.id}`}
              maxLength={100}
              value={a.title}
              onChange={(e) => setA({ ...a, title: e.target.value })}
              className={inputCls}
            />
          </Field>
        </div>
        <Field label="Short bio" htmlFor={`ab-${a.id}`}>
          <textarea
            id={`ab-${a.id}`}
            rows={3}
            maxLength={800}
            value={a.bio}
            onChange={(e) => setA({ ...a, bio: e.target.value })}
            className={inputCls}
          />
        </Field>
        <div className="flex gap-2">
          <button className={btnPrimary} disabled={busy || uploading}>
            {busy && <Loader2 size={16} className="animate-spin" />} Save profile
          </button>
          {onCancel && (
            <button type="button" className={btnSecondary} onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

/** /cms/profile: every staff member edits their own byline. */
export function CmsProfile() {
  const { user } = useAuth();
  const author = useAsync(user ? `cms:author:${user.uid}` : null, () => getAuthor(user!.uid));
  if (author.loading) return <PageLoader />;
  if (author.error) return <ErrorState onRetry={author.reload} />;
  const a = author.data ?? {
    id: user!.uid,
    name: user!.displayName ?? "",
    title: "",
    bio: "",
    photoURL: user!.photoURL ?? "",
  };
  return (
    <>
      <PageHeader
        title="My profile"
        description="This is how your byline and author page appear to readers."
      />
      <Card className="max-w-3xl">
        <AuthorForm author={a} onSaved={() => author.reload()} />
      </Card>
    </>
  );
}

// ---------------------------------------------------------------- Team

export function CmsTeam() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const staff = useAsync("cms:staff", listStaff);
  const authors = useAsync("cms:authors", listAuthors);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "admin">("editor");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await setStaffRole(email.trim(), role);
      toast(
        `${res.name} is now ${role === "admin" ? "an admin" : "an editor"}. They may need to reload the CMS.`,
      );
      setEmail("");
      staff.reload();
      authors.reload();
    } catch (err) {
      toast(friendlyError(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const change = async (memberEmail: string, name: string, next: "editor" | "admin" | null) => {
    if (
      next === null &&
      !(await confirm({
        title: `Remove ${name}'s CMS access?`,
        message: "Their stories and author page stay on the site.",
        confirmLabel: "Remove access",
        danger: true,
      }))
    )
      return;
    try {
      await setStaffRole(memberEmail, next);
      staff.reload();
      toast(
        next
          ? `${name} is now ${next === "admin" ? "an admin" : "an editor"}.`
          : `${name} no longer has CMS access.`,
      );
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Team"
        description="Admins manage everything. Editors write, publish and moderate."
      />
      <Card title="Add a team member" className="mb-6">
        <form onSubmit={add} className="grid sm:grid-cols-[1fr_160px_auto] gap-3 items-end">
          <Field
            label="Email"
            htmlFor="team-email"
            hint="They must sign in once at /cms/login first (Google or email), then add them here."
          >
            <input
              id="team-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
              placeholder="reporter@example.com"
            />
          </Field>
          <Field label="Role" htmlFor="team-role">
            <select
              id="team-role"
              value={role}
              onChange={(e) => setRole(e.target.value as "editor" | "admin")}
              className={inputCls}
            >
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <button className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Add
          </button>
        </form>
      </Card>

      {staff.loading ? (
        <Spinner className="py-8" />
      ) : staff.error ? (
        <ErrorState onRetry={staff.reload} />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={th}>Member</th>
              <th className={th}>Role</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {staff.data?.map((m) => {
              const self = m.id === user?.uid;
              return (
                <tr key={m.id}>
                  <td className={td}>
                    <div className="font-semibold">
                      {m.name}{" "}
                      {self && <span className="text-xs text-muted-foreground">(you)</span>}
                    </div>
                    <div className="text-xs text-muted-foreground">{m.email}</div>
                  </td>
                  <td className={td}>
                    <select
                      value={m.role}
                      disabled={self}
                      onChange={(e) =>
                        change(m.email, m.name, e.target.value as "editor" | "admin")
                      }
                      className={`${inputCls} !w-32`}
                      aria-label={`Role for ${m.name}`}
                    >
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className={`${td} text-right`}>
                    {!self && (
                      <button
                        className={`${iconBtn} hover:!text-breaking`}
                        title="Remove access"
                        onClick={() => change(m.email, m.name, null)}
                      >
                        <UserMinus size={16} />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}

      <h2 className="text-lg font-black mt-10 mb-4">Author profiles</h2>
      {authors.loading ? (
        <Spinner />
      ) : (
        <div className="space-y-3">
          {authors.data?.map((a) =>
            editing === a.id ? (
              <Card key={a.id}>
                <AuthorForm
                  author={a}
                  onSaved={() => {
                    setEditing(null);
                    authors.reload();
                  }}
                  onCancel={() => setEditing(null)}
                />
              </Card>
            ) : (
              <div
                key={a.id}
                className="bg-card border border-border rounded-lg p-4 flex items-center gap-4"
              >
                {a.photoURL ? (
                  <img
                    src={a.photoURL}
                    alt=""
                    className="h-10 w-10 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="h-10 w-10 rounded-full bg-navy text-white font-bold inline-flex items-center justify-center">
                    {a.name.charAt(0)}
                  </span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold">{a.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {a.title || "No title"} ·{" "}
                    <a
                      href={`/author/${a.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-breaking"
                    >
                      /author/{a.id.slice(0, 6)}…
                    </a>
                  </div>
                </div>
                <button
                  className={iconBtn}
                  aria-label={`Edit ${a.name}`}
                  onClick={() => setEditing(a.id)}
                >
                  <Pencil size={16} />
                </button>
              </div>
            ),
          )}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------- Settings

export function CmsSettings() {
  const { settings } = useSite();
  // Remount the form when the stored settings change (e.g. after they load).
  return <SettingsForm key={JSON.stringify(settings)} settings={settings} />;
}

function SettingsForm({ settings }: { settings: SiteSettings }) {
  const { reload } = useSite();
  const toast = useToast();
  const [s, setS] = useState<SiteSettings>(settings);
  const [ticker, setTicker] = useState(settings.tickerFallback.join("\n"));
  const [busy, setBusy] = useState(false);

  const social = (k: keyof SiteSettings["socials"]) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setS({ ...s, socials: { ...s.socials, [k]: e.target.value.trim() } });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const urls = [s.liveTvUrl, ...Object.values(s.socials)].filter(Boolean);
    if (urls.some((u) => !/^https:\/\//.test(u))) {
      toast("Links must start with https://", "error");
      return;
    }
    setBusy(true);
    try {
      await saveSettings({
        ...s,
        tickerFallback: ticker
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 12),
      });
      clearAsyncCache();
      reload();
      toast("Settings saved.");
    } catch (err) {
      toast(friendlyError(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save}>
      <PageHeader
        title="Site settings"
        description="Links and contact details shown across the site. Empty items are hidden."
        actions={
          <button className={btnPrimary} disabled={busy}>
            <Save size={16} /> Save settings
          </button>
        }
      />
      <div className="grid lg:grid-cols-2 gap-6 max-w-5xl">
        <Card title="Social media">
          <div className="space-y-4">
            {(
              [
                ["facebook", "Facebook page", "https://facebook.com/…"],
                ["x", "X (Twitter)", "https://x.com/…"],
                ["youtube", "YouTube channel", "https://youtube.com/@…"],
                ["instagram", "Instagram", "https://instagram.com/…"],
                ["whatsapp", "WhatsApp channel", "https://whatsapp.com/channel/…"],
              ] as const
            ).map(([k, label, ph]) => (
              <Field key={k} label={label} htmlFor={`soc-${k}`}>
                <input
                  id={`soc-${k}`}
                  type="url"
                  value={s.socials[k]}
                  onChange={social(k)}
                  placeholder={ph}
                  className={inputCls}
                />
              </Field>
            ))}
          </div>
        </Card>
        <div className="space-y-6">
          <Card title="Contact">
            <div className="space-y-4">
              <Field label="Public email" htmlFor="set-email">
                <input
                  id="set-email"
                  type="email"
                  value={s.contactEmail}
                  onChange={(e) => setS({ ...s, contactEmail: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Phone" htmlFor="set-phone">
                <input
                  id="set-phone"
                  value={s.contactPhone}
                  onChange={(e) => setS({ ...s, contactPhone: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Address" htmlFor="set-addr">
                <input
                  id="set-addr"
                  value={s.address}
                  onChange={(e) => setS({ ...s, address: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>
          </Card>
          <Card title="Header">
            <div className="space-y-4">
              <Field
                label="Live TV link"
                htmlFor="set-live"
                hint="Shows a red “Live TV” button in the header. Leave empty to hide it."
              >
                <input
                  id="set-live"
                  type="url"
                  value={s.liveTvUrl}
                  onChange={(e) => setS({ ...s, liveTvUrl: e.target.value.trim() })}
                  placeholder="https://youtube.com/live/…"
                  className={inputCls}
                />
              </Field>
              <Field
                label="Ticker messages"
                htmlFor="set-ticker"
                hint="One per line. Shown when no story is marked Breaking; otherwise the latest headlines are shown."
              >
                <textarea
                  id="set-ticker"
                  rows={4}
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
