import { randomBytes } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { setGlobalOptions } from "firebase-functions";
import { logger } from "firebase-functions";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { HttpsError, onCall, onRequest, type CallableRequest } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { allow, clientIp, hashKey } from "./rateLimit.js";
import {
  injectHead,
  newsSitemapXml,
  rssXml,
  SITE,
  sitemapXml,
  storyHeadTags,
  storyUrl,
  type FeedStory,
} from "./seo.js";
import { buildSearchTokens, isEmail, readingMinutes, sameArray } from "./text.js";

initializeApp();
const db = getFirestore();

setGlobalOptions({ region: "asia-south1", maxInstances: 10, memory: "256MiB" });

const toDate = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : null);
const MESSAGE_KINDS = ["contact", "tip", "advertise", "reporter"];

function ipOf(req: CallableRequest) {
  return clientIp(req.rawRequest.headers, req.rawRequest.ip);
}

// ---------------------------------------------------------------------------
// Story bookkeeping: search index, reading time, image + comment cleanup.
// ---------------------------------------------------------------------------
export const onStoryWritten = onDocumentWritten("stories/{storyId}", async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  const storyId = event.params.storyId;
  const bucket = getStorage().bucket();

  const deleteFile = async (path: unknown) => {
    if (typeof path !== "string" || !path.startsWith("public/")) return;
    await bucket
      .file(path)
      .delete({ ignoreNotFound: true })
      .catch((err: unknown) => logger.warn("Could not delete file", { path, err }));
  };

  if (!after) {
    await deleteFile(before?.cover?.path);
    // Remove the story's comments in batches.
    for (;;) {
      const snap = await db.collection("comments").where("storyId", "==", storyId).limit(400).get();
      if (snap.empty) break;
      const batch = db.batch();
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    return;
  }

  if (before?.cover?.path && before.cover.path !== after.cover?.path) {
    await deleteFile(before.cover.path);
  }

  const tokens = buildSearchTokens({
    title: after.title,
    excerpt: after.excerpt,
    tags: after.tags,
    category: after.category,
    authorName: after.authorName,
  });
  const minutes = readingMinutes(typeof after.content === "string" ? after.content : "");
  if (!sameArray(after.searchTokens, tokens) || after.readingMinutes !== minutes) {
    // This write re-triggers the function once; the comparison above stops the loop.
    await event.data!.after.ref.update({ searchTokens: tokens, readingMinutes: minutes });
  }
});

// ---------------------------------------------------------------------------
// Scheduled publishing.
// ---------------------------------------------------------------------------
export const publishScheduled = onSchedule(
  { schedule: "every 10 minutes", timeZone: "Asia/Kolkata" },
  async () => {
    const due = await db
      .collection("stories")
      .where("status", "==", "scheduled")
      .where("publishedAt", "<=", Timestamp.now())
      .get();
    if (due.empty) return;
    const batch = db.batch();
    due.docs.forEach((d) =>
      batch.update(d.ref, { status: "published", updatedAt: FieldValue.serverTimestamp() }),
    );
    await batch.commit();
    logger.info(`Published ${due.size} scheduled stories`, { ids: due.docs.map((d) => d.id) });
  },
);

// ---------------------------------------------------------------------------
// Newsletter.
// ---------------------------------------------------------------------------
export const subscribe = onCall<{ email?: unknown; website?: unknown }>(async (req) => {
  // Honeypot: real people never fill the hidden "website" field.
  if (typeof req.data?.website === "string" && req.data.website.trim() !== "") {
    return { already: false };
  }
  const email = typeof req.data?.email === "string" ? req.data.email.trim().toLowerCase() : "";
  if (!isEmail(email))
    throw new HttpsError("invalid-argument", "Please enter a valid email address.");
  if (!(await allow(db, "subscribe", ipOf(req), 10, 3600_000))) {
    throw new HttpsError("resource-exhausted", "Too many attempts. Please try again later.");
  }
  const ref = db.collection("subscribers").doc(hashKey("email", email));
  const snap = await ref.get();
  if (snap.exists && snap.get("status") === "active") return { already: true };
  await ref.set(
    {
      email,
      status: "active",
      token: snap.get("token") || randomBytes(24).toString("hex"),
      createdAt: snap.exists ? snap.get("createdAt") : FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  return { already: false };
});

export const unsubscribe = onRequest(async (req, res) => {
  const token = typeof req.query.token === "string" ? req.query.token : "";
  let ok = false;
  if (/^[a-f0-9]{48}$/.test(token)) {
    const snap = await db.collection("subscribers").where("token", "==", token).limit(1).get();
    if (!snap.empty) {
      await snap.docs[0].ref.update({
        status: "unsubscribed",
        updatedAt: FieldValue.serverTimestamp(),
      });
      ok = true;
    }
  }
  res.redirect(302, ok ? "/newsletter/unsubscribed" : "/newsletter/unsubscribed?error=1");
});

// ---------------------------------------------------------------------------
// Contact / tips / advertising messages.
// ---------------------------------------------------------------------------
const field = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const submitMessage = onCall<Record<string, unknown>>(async (req) => {
  const d = req.data ?? {};
  if (field(d.website, 200) !== "") return { ok: true }; // honeypot
  const kind = MESSAGE_KINDS.includes(String(d.kind)) ? String(d.kind) : "contact";
  const name = field(d.name, 100);
  const email = field(d.email, 254).toLowerCase();
  const phone = field(d.phone, 30);
  const subject = field(d.subject, 200);
  const body = field(d.body, 5000);
  if (!name) throw new HttpsError("invalid-argument", "Please tell us your name.");
  if (!isEmail(email))
    throw new HttpsError("invalid-argument", "Please enter a valid email address.");
  if (body.length < 10) throw new HttpsError("invalid-argument", "Your message is too short.");
  if (!(await allow(db, "message", ipOf(req), 5, 600_000))) {
    throw new HttpsError(
      "resource-exhausted",
      "Too many messages. Please try again in a few minutes.",
    );
  }
  await db.collection("messages").add({
    kind,
    name,
    email,
    phone,
    subject,
    body,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  });
  return { ok: true };
});

// ---------------------------------------------------------------------------
// Staff roles (admin only).
// ---------------------------------------------------------------------------
export const setStaffRole = onCall<{ email?: unknown; role?: unknown }>(async (req) => {
  if (req.auth?.token.role !== "admin") {
    throw new HttpsError("permission-denied", "Only admins can manage the team.");
  }
  const email = typeof req.data?.email === "string" ? req.data.email.trim().toLowerCase() : "";
  const role = req.data?.role === "admin" || req.data?.role === "editor" ? req.data.role : null;
  if (!isEmail(email)) throw new HttpsError("invalid-argument", "Enter a valid email address.");

  const auth = getAuth();
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch {
    throw new HttpsError(
      "not-found",
      "No account with that email yet. Ask them to sign in once at /cms/login, then try again.",
    );
  }
  if (user.uid === req.auth.uid && role !== "admin") {
    throw new HttpsError("failed-precondition", "You can't remove your own admin access.");
  }

  const claims = { ...(user.customClaims ?? {}) };
  if (role) claims.role = role;
  else delete claims.role;
  await auth.setCustomUserClaims(user.uid, claims);

  const name = user.displayName || email.split("@")[0];
  const staffRef = db.collection("staff").doc(user.uid);
  if (role) {
    await staffRef.set({
      email,
      name,
      photoURL: user.photoURL ?? "",
      role,
      updatedAt: FieldValue.serverTimestamp(),
    });
    const authorRef = db.collection("authors").doc(user.uid);
    if (!(await authorRef.get()).exists) {
      await authorRef.set({
        name,
        title: role === "admin" ? "Editor" : "Correspondent",
        bio: "",
        photoURL: user.photoURL ?? "",
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  } else {
    await staffRef.delete();
  }
  logger.info("Staff role changed", { by: req.auth.uid, uid: user.uid, role });
  return { uid: user.uid, name };
});

// ---------------------------------------------------------------------------
// Server-rendered <head> for story pages (link previews + SEO).
// ---------------------------------------------------------------------------
let indexCache: { html: string; at: number } | null = null;

async function indexHtml(): Promise<string> {
  if (indexCache && Date.now() - indexCache.at < 60_000) return indexCache.html;
  const res = await fetch(`${SITE.url}/index.html`, { headers: { "cache-control": "no-cache" } });
  if (!res.ok) throw new Error(`index.html fetch failed: ${res.status}`);
  indexCache = { html: await res.text(), at: Date.now() };
  return indexCache.html;
}

export const renderStory = onRequest({ minInstances: 0 }, async (req, res) => {
  let html: string;
  try {
    html = await indexHtml();
  } catch (err) {
    logger.error(err);
    res.status(503).send("Temporarily unavailable");
    return;
  }
  const slug = decodeURIComponent(req.path.replace(/^\/story\//, "").split("/")[0] || "");
  const snap = slug
    ? await db
        .collection("stories")
        .where("slug", "==", slug)
        .where("status", "==", "published")
        .limit(1)
        .get()
    : null;
  res.set("Content-Type", "text/html; charset=utf-8");
  if (!snap || snap.empty) {
    res.set("Cache-Control", "public, max-age=60, s-maxage=60");
    res.status(404).send(html);
    return;
  }
  const s = snap.docs[0].data();
  const tags = storyHeadTags({
    title: s.title ?? "",
    slug,
    excerpt: s.excerpt ?? "",
    content: s.content ?? "",
    seoTitle: s.seoTitle,
    seoDescription: s.seoDescription,
    coverUrl: s.cover?.url,
    coverAlt: s.cover?.alt,
    authorName: s.authorName || "NE Time Desk",
    authorId: s.authorId || undefined,
    category: s.category,
    tags: s.tags,
    publishedAt: toDate(s.publishedAt),
    updatedAt: toDate(s.updatedAt),
  });
  res.set("Cache-Control", "public, max-age=60, s-maxage=300");
  res.status(200).send(injectHead(html, tags));
});

// ---------------------------------------------------------------------------
// sitemap.xml, news-sitemap.xml, rss.xml
// ---------------------------------------------------------------------------
async function recentStories(max: number, since?: Date): Promise<FeedStory[]> {
  let q = db
    .collection("stories")
    .where("status", "==", "published")
    .orderBy("publishedAt", "desc");
  if (since) q = q.where("publishedAt", ">=", Timestamp.fromDate(since));
  const snap = await q.limit(max).get();
  return snap.docs
    .map((d) => {
      const s = d.data();
      return {
        slug: s.slug,
        title: s.title,
        excerpt: s.excerpt ?? "",
        coverUrl: s.cover?.url,
        authorName: s.authorName || "NE Time Desk",
        category: s.category,
        publishedAt: toDate(s.publishedAt) ?? new Date(),
        updatedAt: toDate(s.updatedAt),
      } as FeedStory;
    })
    .filter((s) => typeof s.slug === "string" && s.slug);
}

export const feeds = onRequest(async (req, res) => {
  try {
    if (req.path === "/rss.xml") {
      res.set("Content-Type", "application/rss+xml; charset=utf-8");
      res.set("Cache-Control", "public, max-age=300, s-maxage=600");
      res.send(rssXml(await recentStories(50)));
      return;
    }
    if (req.path === "/news-sitemap.xml") {
      const since = new Date(Date.now() - 48 * 3600 * 1000);
      res.set("Content-Type", "application/xml; charset=utf-8");
      res.set("Cache-Control", "public, max-age=300, s-maxage=600");
      res.send(newsSitemapXml(await recentStories(1000, since)));
      return;
    }
    const [stories, categories, pages, authors] = await Promise.all([
      recentStories(5000),
      db.collection("categories").get(),
      db.collection("pages").get(),
      db.collection("authors").get(),
    ]);
    const fixed = ["", "/latest", "/trending", "/opinion", "/videos", "/contact"].map((p) => ({
      loc: `${SITE.url}${p}`,
    }));
    res.set("Content-Type", "application/xml; charset=utf-8");
    res.set("Cache-Control", "public, max-age=600, s-maxage=3600");
    res.send(
      sitemapXml([
        ...fixed,
        ...categories.docs.map((d) => ({ loc: `${SITE.url}/category/${d.id}` })),
        ...pages.docs.map((d) => ({ loc: `${SITE.url}/page/${d.id}` })),
        ...authors.docs.map((d) => ({ loc: `${SITE.url}/author/${d.id}` })),
        ...stories.map((s) => ({ loc: storyUrl(s.slug), lastmod: s.updatedAt ?? s.publishedAt })),
      ]),
    );
  } catch (err) {
    logger.error(err);
    res.status(500).send("Feed unavailable");
  }
});
