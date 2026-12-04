import type { Category } from "@/types";

/** Used until Firestore answers (or if it can't), so navigation always works. */
export const DEFAULT_CATEGORIES: Category[] = [
  { id: "assam", name: "Assam", description: "", order: 1, inNav: true, onHome: true },
  { id: "northeast", name: "Northeast", description: "", order: 2, inNav: true, onHome: true },
  { id: "india", name: "India", description: "", order: 3, inNav: true, onHome: true },
  { id: "politics", name: "Politics", description: "", order: 4, inNav: true, onHome: false },
  { id: "education", name: "Education", description: "", order: 5, inNav: true, onHome: true },
  { id: "sports", name: "Sports", description: "", order: 6, inNav: true, onHome: false },
  { id: "business", name: "Business", description: "", order: 7, inNav: false, onHome: false },
];
