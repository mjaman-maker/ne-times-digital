// Categories, authors, videos, static pages and site settings.
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type DocumentSnapshot,
} from "firebase/firestore/lite";
import { db } from "../firebase";
import type { Author, Category, Page, SiteSettings, Video } from "@/types";
import { bool, num, str, toDate } from "./common";

// ---------- Categories ----------

const categoriesCol = collection(db, "categories");

function categoryFromDoc(snap: DocumentSnapshot<DocumentData>): Category {
  const d = snap.data() ?? {};
  return {
    id: snap.id,
    name: str(d.name, snap.id),
    description: str(d.description),
    order: num(d.order, 99),
    inNav: bool(d.inNav),
    onHome: bool(d.onHome),
  };
}

export async function listCategories(): Promise<Category[]> {
  const snap = await getDocs(query(categoriesCol, orderBy("order", "asc")));
  return snap.docs.map(categoryFromDoc);
}

export async function saveCategory(c: Category) {
  const { id, ...rest } = c;
  await setDoc(doc(categoriesCol, id), rest);
}

export async function deleteCategory(id: string) {
  await deleteDoc(doc(categoriesCol, id));
}

// ---------- Authors ----------

const authorsCol = collection(db, "authors");

function authorFromDoc(snap: DocumentSnapshot<DocumentData>): Author {
  const d = snap.data() ?? {};
  return {
    id: snap.id,
    name: str(d.name),
    title: str(d.title),
    bio: str(d.bio),
    photoURL: str(d.photoURL),
  };
}

export async function getAuthor(id: string): Promise<Author | null> {
  const snap = await getDoc(doc(authorsCol, id));
  return snap.exists() ? authorFromDoc(snap) : null;
}

export async function listAuthors(): Promise<Author[]> {
  const snap = await getDocs(query(authorsCol, orderBy("name", "asc")));
  return snap.docs.map(authorFromDoc);
}

export async function saveAuthor(a: Author) {
  const { id, ...rest } = a;
  await setDoc(doc(authorsCol, id), { ...rest, updatedAt: serverTimestamp() }, { merge: true });
}

// ---------- Videos ----------

const videosCol = collection(db, "videos");

function videoFromDoc(snap: DocumentSnapshot<DocumentData>): Video {
  const d = snap.data() ?? {};
  return {
    id: snap.id,
    title: str(d.title),
    youtubeId: str(d.youtubeId),
    duration: str(d.duration),
    category: str(d.category),
    live: bool(d.live),
    status: d.status === "published" ? "published" : "draft",
    publishedAt: toDate(d.publishedAt),
  };
}

export async function publishedVideos(size = 12): Promise<Video[]> {
  const snap = await getDocs(
    query(
      videosCol,
      where("status", "==", "published"),
      orderBy("publishedAt", "desc"),
      limit(size),
    ),
  );
  return snap.docs.map(videoFromDoc);
}

export async function allVideos(): Promise<Video[]> {
  const snap = await getDocs(query(videosCol, orderBy("publishedAt", "desc"), limit(200)));
  return snap.docs.map(videoFromDoc);
}

export async function saveVideo(v: Omit<Video, "id"> & { id?: string }) {
  const { id, ...rest } = v;
  const data = {
    ...rest,
    publishedAt: rest.publishedAt ? Timestamp.fromDate(rest.publishedAt) : serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (id) await updateDoc(doc(videosCol, id), data);
  else await addDoc(videosCol, data);
}

export async function deleteVideo(id: string) {
  await deleteDoc(doc(videosCol, id));
}

// ---------- Static pages ----------

const pagesCol = collection(db, "pages");

export async function getPage(slug: string): Promise<Page | null> {
  const snap = await getDoc(doc(pagesCol, slug));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    id: snap.id,
    title: str(d.title),
    content: str(d.content),
    updatedAt: toDate(d.updatedAt),
  };
}

export async function savePage(p: Omit<Page, "updatedAt">) {
  const { id, ...rest } = p;
  await setDoc(doc(pagesCol, id), { ...rest, updatedAt: serverTimestamp() });
}

// ---------- Site settings ----------

export const DEFAULT_SETTINGS: SiteSettings = {
  socials: { facebook: "", x: "", youtube: "", instagram: "", whatsapp: "" },
  liveTvUrl: "",
  contactEmail: "",
  contactPhone: "",
  address: "Guwahati, Assam, India",
  tickerFallback: [],
};

export async function getSettings(): Promise<SiteSettings> {
  const snap = await getDoc(doc(db, "settings", "site"));
  const d = snap.data() ?? {};
  return {
    socials: { ...DEFAULT_SETTINGS.socials, ...(d.socials ?? {}) },
    liveTvUrl: str(d.liveTvUrl),
    contactEmail: str(d.contactEmail),
    contactPhone: str(d.contactPhone),
    address: str(d.address, DEFAULT_SETTINGS.address),
    tickerFallback: Array.isArray(d.tickerFallback) ? d.tickerFallback : [],
  };
}

export async function saveSettings(s: SiteSettings) {
  await setDoc(doc(db, "settings", "site"), { ...s, updatedAt: serverTimestamp() });
}
