// Comments, reader reports, newsletter, contact messages, staff (callable functions).
import {
  collection,
  deleteDoc,
  doc,
  getCount,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type QueryConstraint,
} from "firebase/firestore/lite";
import { callFunction, db } from "../firebase";
import type { Comment, Message, StaffMember, Subscriber } from "@/types";
import type { MessageKind } from "../site";
import { bool, num, str, toDate, type Cursor, type PageResult } from "./common";

// ---------- Comments ----------

const commentsCol = collection(db, "comments");

export function commentFromDoc(snap: DocumentSnapshot<DocumentData>): Comment {
  const d = snap.data() ?? {};
  return {
    id: snap.id,
    storyId: str(d.storyId),
    storySlug: str(d.storySlug),
    storyTitle: str(d.storyTitle),
    uid: str(d.uid),
    name: str(d.name, "Reader"),
    photoURL: str(d.photoURL),
    text: str(d.text),
    status: d.status === "hidden" ? "hidden" : "visible",
    reportCount: num(d.reportCount),
    createdAt: toDate(d.createdAt),
  };
}

async function commentPage(c: QueryConstraint[], size: number, cursor?: Cursor) {
  const parts = [...c, limit(size)];
  if (cursor) parts.push(startAfter(cursor));
  const snap = await getDocs(query(commentsCol, ...parts));
  return {
    items: snap.docs.map(commentFromDoc),
    cursor: snap.docs.length === size ? snap.docs[snap.docs.length - 1] : null,
  } satisfies PageResult<Comment>;
}

export const storyComments = (storyId: string, size = 20, cursor?: Cursor) =>
  commentPage(
    [
      where("storyId", "==", storyId),
      where("status", "==", "visible"),
      orderBy("createdAt", "desc"),
    ],
    size,
    cursor,
  );

export const COMMENT_MAX = 2000;

export async function postComment(input: {
  storyId: string;
  storySlug: string;
  storyTitle: string;
  uid: string;
  name: string;
  photoURL: string;
  text: string;
}) {
  const ref = doc(commentsCol);
  await setDoc(ref, {
    ...input,
    text: input.text.trim().slice(0, COMMENT_MAX),
    name: input.name.slice(0, 100) || "Reader",
    photoURL: input.photoURL.slice(0, 500),
    status: "visible",
    reportCount: 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteComment(id: string) {
  await deleteDoc(doc(commentsCol, id));
}

/** One report per reader per comment: the report doc id enforces it in the rules. */
export async function reportComment(commentId: string, uid: string) {
  const batch = writeBatch(db);
  batch.set(doc(db, "reports", `${commentId}_${uid}`), {
    commentId,
    uid,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(commentsCol, commentId), { reportCount: increment(1) });
  await batch.commit();
}

export type CommentTab = "recent" | "reported" | "hidden";

export function cmsComments(tab: CommentTab, size = 30, cursor?: Cursor) {
  const c: QueryConstraint[] =
    tab === "reported"
      ? [where("reportCount", ">", 0), orderBy("reportCount", "desc")]
      : tab === "hidden"
        ? [where("status", "==", "hidden"), orderBy("createdAt", "desc")]
        : [orderBy("createdAt", "desc")];
  return commentPage(c, size, cursor);
}

export async function setCommentStatus(id: string, status: "visible" | "hidden") {
  await updateDoc(doc(commentsCol, id), { status });
}

export async function countReportedComments(): Promise<number> {
  return (await getCount(query(commentsCol, where("reportCount", ">", 0)))).data().count;
}

// ---------- Newsletter & contact (Cloud Functions) ----------

export function subscribe(email: string, website = ""): Promise<{ already: boolean }> {
  return callFunction("subscribe", { email, website });
}

export interface MessageInput {
  kind: MessageKind;
  name: string;
  email: string;
  phone: string;
  subject: string;
  body: string;
  website: string; // honeypot, must stay empty
}

export function sendMessage(input: MessageInput): Promise<{ ok: boolean }> {
  return callFunction("submitMessage", input);
}

// ---------- Inbox ----------

const messagesCol = collection(db, "messages");

function messageFromDoc(snap: DocumentSnapshot<DocumentData>): Message {
  const d = snap.data() ?? {};
  return {
    id: snap.id,
    kind: str(d.kind, "contact"),
    name: str(d.name),
    email: str(d.email),
    phone: str(d.phone),
    subject: str(d.subject),
    body: str(d.body),
    read: bool(d.read),
    createdAt: toDate(d.createdAt),
  };
}

export async function listMessages(size = 30, cursor?: Cursor) {
  const parts: QueryConstraint[] = [orderBy("createdAt", "desc"), limit(size)];
  if (cursor) parts.push(startAfter(cursor));
  const snap = await getDocs(query(messagesCol, ...parts));
  return {
    items: snap.docs.map(messageFromDoc),
    cursor: snap.docs.length === size ? snap.docs[snap.docs.length - 1] : null,
  } satisfies PageResult<Message>;
}

export async function setMessageRead(id: string, read: boolean) {
  await updateDoc(doc(messagesCol, id), { read });
}

export async function deleteMessage(id: string) {
  await deleteDoc(doc(messagesCol, id));
}

export async function countUnreadMessages(): Promise<number> {
  return (await getCount(query(messagesCol, where("read", "==", false)))).data().count;
}

// ---------- Subscribers ----------

const subscribersCol = collection(db, "subscribers");

export async function listSubscribers(): Promise<Subscriber[]> {
  const snap = await getDocs(query(subscribersCol, orderBy("createdAt", "desc"), limit(5000)));
  return snap.docs.map((s) => {
    const d = s.data();
    return {
      id: s.id,
      email: str(d.email),
      status: d.status === "unsubscribed" ? "unsubscribed" : "active",
      token: str(d.token),
      createdAt: toDate(d.createdAt),
    };
  });
}

export async function deleteSubscriber(id: string) {
  await deleteDoc(doc(subscribersCol, id));
}

export async function countSubscribers(): Promise<number> {
  return (await getCount(query(subscribersCol, where("status", "==", "active")))).data().count;
}

// ---------- Staff ----------

export async function listStaff(): Promise<StaffMember[]> {
  const snap = await getDocs(query(collection(db, "staff"), orderBy("name", "asc")));
  return snap.docs.map((s) => {
    const d = s.data();
    return {
      id: s.id,
      email: str(d.email),
      name: str(d.name),
      photoURL: str(d.photoURL),
      role: d.role === "admin" ? "admin" : "editor",
    };
  });
}

export function setStaffRole(
  email: string,
  role: "admin" | "editor" | null,
): Promise<{ uid: string; name: string }> {
  return callFunction("setStaffRole", { email, role });
}
