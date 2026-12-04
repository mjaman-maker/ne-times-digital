import { Timestamp, type DocumentData, type QueryDocumentSnapshot } from "firebase/firestore/lite";

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "object" && value && "seconds" in value) {
    return new Date((value as { seconds: number }).seconds * 1000);
  }
  return null;
}

export const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
export const num = (v: unknown, fallback = 0): number => (typeof v === "number" ? v : fallback);
export const bool = (v: unknown): boolean => v === true;

export interface PageResult<T> {
  items: T[];
  /** Pass back to load the next page; null when there are no more. */
  cursor: QueryDocumentSnapshot<DocumentData> | null;
}

export type Cursor = QueryDocumentSnapshot<DocumentData> | null | undefined;
