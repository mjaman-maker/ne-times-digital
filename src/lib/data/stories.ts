import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCount,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type DocumentSnapshot,
  type QueryConstraint,
} from "firebase/firestore/lite";
import { db } from "../firebase";
import { searchTerms } from "../search";
import { SITE } from "../site";
import type { Story, StoryStatus } from "@/types";
import { bool, num, str, toDate, type Cursor, type PageResult } from "./common";

const storiesCol = collection(db, "stories");

export function storyFromDoc(snap: DocumentSnapshot<DocumentData>): Story {
  const d = snap.data() ?? {};
  const cover = d.cover && typeof d.cover === "object" && d.cover.url ? d.cover : null;
  return {
    id: snap.id,
    title: str(d.title),
    slug: str(d.slug, snap.id),
    excerpt: str(d.excerpt),
    content: str(d.content),
    category: str(d.category),
    tags: Array.isArray(d.tags) ? d.tags.filter((t: unknown) => typeof t === "string") : [],
    cover: cover
      ? {
          url: str(cover.url),
          path: str(cover.path),
          alt: str(cover.alt),
          credit: str(cover.credit),
        }
      : null,
    authorId: str(d.authorId),
    authorName: str(d.authorName, SITE.defaultAuthor),
    type: d.type === "opinion" ? "opinion" : "news",
    status: (["draft", "scheduled", "published"].includes(d.status)
      ? d.status
      : "draft") as StoryStatus,
    publishedAt: toDate(d.publishedAt),
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
    featured: bool(d.featured),
    breaking: bool(d.breaking),
    views: num(d.views),
    seoTitle: str(d.seoTitle),
    seoDescription: str(d.seoDescription),
    readingMinutes: num(d.readingMinutes, 1),
  };
}

const published = where("status", "==", "published");
const newestFirst = orderBy("publishedAt", "desc");

async function pageOf(constraints: QueryConstraint[], size: number, cursor?: Cursor) {
  const parts = [...constraints, limit(size)];
  if (cursor) parts.push(startAfter(cursor));
  const snap = await getDocs(query(storiesCol, ...parts));
  return {
    items: snap.docs.map(storyFromDoc),
    cursor: snap.docs.length === size ? snap.docs[snap.docs.length - 1] : null,
  } satisfies PageResult<Story>;
}

// ---------- Public reads ----------

export const latestStories = (size = 12, cursor?: Cursor) =>
  pageOf([published, newestFirst], size, cursor);

export const storiesByCategory = (category: string, size = 12, cursor?: Cursor) =>
  pageOf([where("category", "==", category), published, newestFirst], size, cursor);

export const storiesByType = (type: "news" | "opinion", size = 12, cursor?: Cursor) =>
  pageOf([where("type", "==", type), published, newestFirst], size, cursor);

export const storiesByAuthor = (authorId: string, size = 12, cursor?: Cursor) =>
  pageOf([where("authorId", "==", authorId), published, newestFirst], size, cursor);

export async function featuredStories(size = 4): Promise<Story[]> {
  return (await pageOf([where("featured", "==", true), published, newestFirst], size)).items;
}

export async function breakingStories(): Promise<Story[]> {
  const since = Date.now() - 48 * 3600 * 1000;
  const { items } = await pageOf([where("breaking", "==", true), published, newestFirst], 10);
  return items.filter((s) => (s.publishedAt?.getTime() ?? 0) >= since);
}

/** Most viewed among the most recent published stories. */
export async function trendingStories(size = 6): Promise<Story[]> {
  const { items } = await pageOf([published, newestFirst], 60);
  return [...items].sort((a, b) => b.views - a.views).slice(0, size);
}

export async function getStoryBySlug(
  slug: string,
  includeUnpublished = false,
): Promise<Story | null> {
  const constraints = [where("slug", "==", slug)];
  if (!includeUnpublished) constraints.push(published);
  const snap = await getDocs(query(storiesCol, ...constraints, limit(1)));
  return snap.empty ? null : storyFromDoc(snap.docs[0]);
}

/**
 * Search: Firestore finds stories containing the rarest-looking (longest) term,
 * then the remaining terms are matched in the browser.
 */
export async function searchStories(text: string, size = 20, cursor?: Cursor) {
  const terms = searchTerms(text);
  if (terms.length === 0) return { items: [], cursor: null } as PageResult<Story>;
  const [first, ...rest] = [...terms].sort((a, b) => b.length - a.length);
  const page = await pageOf(
    [where("searchTokens", "array-contains", first), published, newestFirst],
    size,
    cursor,
  );
  if (rest.length === 0) return page;
  const items = page.items.filter((s) => {
    const hay = searchTerms(`${s.title} ${s.excerpt} ${s.tags.join(" ")} ${s.category}`);
    return rest.every((t) => hay.some((h) => h.startsWith(t)));
  });
  return { items, cursor: page.cursor };
}

const VIEWED_KEY = "net:viewed";

/** Count one view per browser session. Fails silently (e.g. offline). */
export async function recordView(storyId: string) {
  try {
    const seen = new Set<string>(JSON.parse(sessionStorage.getItem(VIEWED_KEY) || "[]"));
    if (seen.has(storyId)) return;
    seen.add(storyId);
    sessionStorage.setItem(VIEWED_KEY, JSON.stringify([...seen]));
    await updateDoc(doc(storiesCol, storyId), { views: increment(1) });
  } catch {
    // views are best-effort
  }
}

// ---------- CMS ----------

export interface StoryFilters {
  status?: StoryStatus | "";
  category?: string;
}

export function cmsStories(filters: StoryFilters, size = 25, cursor?: Cursor) {
  const c: QueryConstraint[] = [];
  if (filters.category) c.push(where("category", "==", filters.category));
  if (filters.status) c.push(where("status", "==", filters.status));
  c.push(orderBy("updatedAt", "desc"));
  return pageOf(c, size, cursor);
}

export async function getStoryById(id: string): Promise<Story | null> {
  const snap = await getDoc(doc(storiesCol, id));
  return snap.exists() ? storyFromDoc(snap) : null;
}

export async function slugTaken(slug: string, exceptId?: string): Promise<boolean> {
  const snap = await getDocs(query(storiesCol, where("slug", "==", slug), limit(2)));
  return snap.docs.some((d) => d.id !== exceptId);
}

export type StoryInput = Omit<
  Story,
  "id" | "createdAt" | "updatedAt" | "views" | "readingMinutes" | "publishedAt"
> & { publishedAt: Date | null };

function toFirestore(input: StoryInput) {
  return {
    ...input,
    // A story being published "now" gets the server time.
    publishedAt:
      input.publishedAt instanceof Date
        ? Timestamp.fromDate(input.publishedAt)
        : input.status === "published"
          ? serverTimestamp()
          : null,
    updatedAt: serverTimestamp(),
  };
}

export async function createStory(input: StoryInput): Promise<string> {
  const ref = await addDoc(storiesCol, {
    ...toFirestore(input),
    views: 0,
    readingMinutes: 1,
    searchTokens: [],
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateStory(id: string, input: StoryInput) {
  await updateDoc(doc(storiesCol, id), toFirestore(input));
}

export async function setStoryFlags(
  id: string,
  flags: Partial<Pick<Story, "featured" | "breaking">>,
) {
  await updateDoc(doc(storiesCol, id), { ...flags, updatedAt: serverTimestamp() });
}

export async function deleteStory(id: string) {
  // The onStoryWritten function removes the cover image and the comments.
  await deleteDoc(doc(storiesCol, id));
}

export async function countStories(status?: StoryStatus): Promise<number> {
  const q = status ? query(storiesCol, where("status", "==", status)) : storiesCol;
  return (await getCount(q)).data().count;
}
