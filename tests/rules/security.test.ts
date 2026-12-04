import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { ref, uploadBytes, getBytes } from "firebase/storage";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;

const story = (over: Record<string, unknown> = {}) => ({
  title: "Floods in Majuli",
  slug: "floods-in-majuli",
  excerpt: "Water rises",
  content: "<p>Body</p>",
  category: "assam",
  tags: ["floods"],
  cover: null,
  authorId: "",
  authorName: "Desk",
  type: "news",
  status: "published",
  publishedAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  featured: false,
  breaking: false,
  views: 0,
  seoTitle: "",
  seoDescription: "",
  searchTokens: [],
  readingMinutes: 1,
  ...over,
});

const comment = (uid: string, over: Record<string, unknown> = {}) => ({
  storyId: "pub",
  storySlug: "floods-in-majuli",
  storyTitle: "Floods",
  uid,
  name: "Reader",
  photoURL: "",
  text: "Great report",
  status: "visible",
  reportCount: 0,
  createdAt: serverTimestamp(),
  ...over,
});

const anon = () => env.unauthenticatedContext().firestore();
const reader = (uid = "reader1") => env.authenticatedContext(uid).firestore();
const editor = () => env.authenticatedContext("ed1", { role: "editor" }).firestore();
const admin = () => env.authenticatedContext("ad1", { role: "admin" }).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-ne-time",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
    storage: { rules: readFileSync("storage.rules", "utf8"), host: "127.0.0.1", port: 9199 },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "stories/pub"), story());
    await setDoc(doc(db, "stories/draft"), story({ slug: "a-draft", status: "draft" }));
    await setDoc(doc(db, "comments/c1"), {
      ...comment("someone"),
      createdAt: new Date(),
    });
    await setDoc(doc(db, "subscribers/s1"), { email: "a@b.in", status: "active", token: "t" });
    await setDoc(doc(db, "users/reader1"), { role: "user" });
  });
});

describe("stories", () => {
  it("anyone reads published stories but not drafts", async () => {
    await assertSucceeds(getDoc(doc(anon(), "stories/pub")));
    await assertFails(getDoc(doc(anon(), "stories/draft")));
    await assertSucceeds(getDoc(doc(editor(), "stories/draft")));
  });

  it("only staff can write, and only valid stories", async () => {
    await assertFails(setDoc(doc(anon(), "stories/x"), story()));
    await assertFails(setDoc(doc(reader(), "stories/x"), story()));
    await assertSucceeds(setDoc(doc(editor(), "stories/x"), story()));
    await assertFails(setDoc(doc(editor(), "stories/y"), story({ slug: "Bad Slug!" })));
    await assertFails(setDoc(doc(editor(), "stories/z"), story({ status: "live" })));
  });

  it("readers may only add exactly one view", async () => {
    await assertSucceeds(updateDoc(doc(anon(), "stories/pub"), { views: increment(1) }));
    await assertFails(updateDoc(doc(anon(), "stories/pub"), { views: increment(5) }));
    await assertFails(updateDoc(doc(anon(), "stories/pub"), { title: "Hacked" }));
    await assertFails(updateDoc(doc(anon(), "stories/draft"), { views: increment(1) }));
  });
});

describe("roles cannot be self-granted", () => {
  it("users and staff docs are closed to browsers", async () => {
    await assertFails(setDoc(doc(reader(), "users/reader1"), { role: "admin" }));
    await assertFails(setDoc(doc(reader(), "staff/reader1"), { role: "admin" }));
    await assertFails(setDoc(doc(admin(), "staff/someone"), { role: "admin" }));
  });

  it("settings and categories are admin-only", async () => {
    await assertFails(setDoc(doc(editor(), "settings/site"), { liveTvUrl: "" }));
    await assertSucceeds(setDoc(doc(admin(), "settings/site"), { liveTvUrl: "" }));
    await assertFails(setDoc(doc(editor(), "categories/x"), { name: "X" }));
    await assertSucceeds(getDoc(doc(anon(), "settings/site")));
  });
});

describe("comments", () => {
  it("signed-in readers post valid comments as themselves", async () => {
    await assertFails(setDoc(doc(anon(), "comments/n1"), comment("reader1")));
    await assertSucceeds(setDoc(doc(reader(), "comments/n1"), comment("reader1")));
    await assertFails(setDoc(doc(reader(), "comments/n2"), comment("someone-else")));
    await assertFails(
      setDoc(doc(reader(), "comments/n3"), comment("reader1", { status: "hidden" })),
    );
    await assertFails(
      setDoc(doc(reader(), "comments/n4"), comment("reader1", { text: "x".repeat(2001) })),
    );
    await assertFails(
      setDoc(doc(reader(), "comments/n5"), comment("reader1", { storyId: "draft" })),
    );
    await assertFails(setDoc(doc(reader(), "comments/n6"), comment("reader1", { reportCount: 3 })));
  });

  it("only staff can hide comments", async () => {
    await assertFails(updateDoc(doc(reader(), "comments/c1"), { status: "hidden" }));
    await assertSucceeds(updateDoc(doc(editor(), "comments/c1"), { status: "hidden" }));
  });

  it("each reader can report a comment once", async () => {
    const report = () => {
      const db = reader();
      const b = writeBatch(db);
      b.set(doc(db, "reports/c1_reader1"), {
        commentId: "c1",
        uid: "reader1",
        createdAt: serverTimestamp(),
      });
      b.update(doc(db, "comments/c1"), { reportCount: increment(1) });
      return b.commit();
    };
    await assertSucceeds(report());
    await assertFails(report());
    // A bare counter bump without a report doc is refused.
    await assertFails(updateDoc(doc(reader("r2"), "comments/c1"), { reportCount: increment(1) }));
  });
});

describe("function-only collections", () => {
  it("subscribers and messages cannot be written from browsers", async () => {
    await assertFails(setDoc(doc(anon(), "subscribers/x"), { email: "a@b.in" }));
    await assertFails(getDoc(doc(anon(), "subscribers/s1")));
    await assertSucceeds(getDoc(doc(editor(), "subscribers/s1")));
    await assertFails(setDoc(doc(reader(), "messages/x"), { body: "hi" }));
    await assertFails(setDoc(doc(admin(), "rateLimits/x"), { count: 0 }));
  });
});

describe("storage", () => {
  const png = new Uint8Array([137, 80, 78, 71]);

  it("only staff upload images, anyone reads them", async () => {
    const anonStorage = env.unauthenticatedContext().storage();
    const readerStorage = env.authenticatedContext("reader1").storage();
    const editorStorage = env.authenticatedContext("ed1", { role: "editor" }).storage();
    await assertFails(
      uploadBytes(ref(readerStorage, "public/stories/a.png"), png, { contentType: "image/png" }),
    );
    await assertSucceeds(
      uploadBytes(ref(editorStorage, "public/stories/a.png"), png, { contentType: "image/png" }),
    );
    await assertFails(
      uploadBytes(ref(editorStorage, "public/stories/a.html"), png, { contentType: "text/html" }),
    );
    await assertFails(
      uploadBytes(ref(editorStorage, "private/a.png"), png, { contentType: "image/png" }),
    );
    await assertSucceeds(getBytes(ref(anonStorage, "public/stories/a.png")));
  });
});
