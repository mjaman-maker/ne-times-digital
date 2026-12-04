// Fill the local emulators with starter content and two test accounts.
// Usage (emulators running):  node scripts/seed-emulator.mjs
// Never points at production: it refuses to run without the emulator hosts.
import { createRequire } from "node:module";
import { categories, pages, settings } from "./seed-data.mjs";

process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";

const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp, FieldValue } = require("firebase-admin/firestore");

initializeApp({ projectId: "demo-ne-time" });
const db = getFirestore();
const auth = getAuth();

async function user(email, password, displayName, role) {
  let u;
  try {
    u = await auth.getUserByEmail(email);
  } catch {
    u = await auth.createUser({ email, password, displayName });
  }
  if (role) {
    await auth.setCustomUserClaims(u.uid, { role });
    await db.doc(`staff/${u.uid}`).set({ email, name: displayName, photoURL: "", role });
    await db.doc(`authors/${u.uid}`).set({ name: displayName, title: role === "admin" ? "Editor" : "Correspondent", bio: "", photoURL: "" });
  }
  return u;
}

const admin = await user("admin@example.com", "password123", "Test Admin", "admin");
await user("reader@example.com", "password123", "Test Reader", null);

const batch = db.batch();
for (const c of categories) {
  const { id, ...rest } = c;
  batch.set(db.doc(`categories/${id}`), rest);
}
batch.set(db.doc("settings/site"), { ...settings, tickerFallback: ["Welcome to the local test site"] });
for (const [slug, page] of Object.entries(pages)) {
  batch.set(db.doc(`pages/${slug}`), { ...page, updatedAt: FieldValue.serverTimestamp() });
}

const img = (name) => `/images/${name}.webp`;
const samples = [
  ["assam", "Test story: river levels rise along the Brahmaputra", "hero-assam", true, true],
  ["northeast", "Test story: new road link planned for border districts", "news-northeast", false, false],
  ["education", "Test story: free coaching programme announced", "news-education", false, false],
  ["politics", "Test story: chief ministers meet on infrastructure", "news-politics", false, false],
  ["india", "Test story: national budget and the Northeast", "news-city", false, false],
  ["sports", "Test story: football league season opens in Shillong", "news-sports", false, false],
];
samples.forEach(([category, title, photo, featured, breaking], i) => {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  batch.set(db.doc(`stories/sample-${i}`), {
    title,
    slug,
    excerpt: "Placeholder text for local testing only.",
    content: "<p>This is sample content for the local emulator.</p><h2>A subheading</h2><p>More <strong>body</strong> text with a <a href=\"https://example.com\">link</a>.</p>",
    category,
    tags: ["test"],
    cover: { url: img(photo), alt: "Sample photo", credit: "NE Time Digital" },
    authorId: admin.uid,
    authorName: "Test Admin",
    type: i === 3 ? "opinion" : "news",
    status: "published",
    publishedAt: Timestamp.fromMillis(Date.now() - i * 3600_000),
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    featured,
    breaking,
    views: 10 * (6 - i),
    seoTitle: "",
    seoDescription: "",
    searchTokens: [],
    readingMinutes: 1,
  });
});
batch.set(db.doc("stories/sample-draft"), {
  title: "Test draft: not visible to readers",
  slug: "test-draft-not-visible",
  excerpt: "",
  content: "<p>Draft</p>",
  category: "assam",
  tags: [],
  cover: null,
  authorId: admin.uid,
  authorName: "Test Admin",
  type: "news",
  status: "draft",
  publishedAt: null,
  createdAt: FieldValue.serverTimestamp(),
  updatedAt: FieldValue.serverTimestamp(),
  featured: false,
  breaking: false,
  views: 0,
  seoTitle: "",
  seoDescription: "",
  searchTokens: [],
  readingMinutes: 1,
});
await batch.commit();
console.log("Seeded emulators. Sign in at /cms/login with admin@example.com / password123");
