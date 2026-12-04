export type StoryStatus = "draft" | "scheduled" | "published";
export type StoryType = "news" | "opinion";

export interface Cover {
  url: string;
  path?: string;
  alt?: string;
  credit?: string;
}

export interface Story {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  cover: Cover | null;
  authorId: string;
  authorName: string;
  type: StoryType;
  status: StoryStatus;
  publishedAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  featured: boolean;
  breaking: boolean;
  views: number;
  seoTitle: string;
  seoDescription: string;
  readingMinutes: number;
}

export interface Category {
  id: string; // slug
  name: string;
  description: string;
  order: number;
  inNav: boolean;
  onHome: boolean;
}

export interface Author {
  id: string; // uid
  name: string;
  title: string;
  bio: string;
  photoURL: string;
}

export interface Video {
  id: string;
  title: string;
  youtubeId: string;
  duration: string;
  category: string;
  live: boolean;
  status: "draft" | "published";
  publishedAt: Date | null;
}

export interface Comment {
  id: string;
  storyId: string;
  storySlug: string;
  storyTitle: string;
  uid: string;
  name: string;
  photoURL: string;
  text: string;
  status: "visible" | "hidden";
  reportCount: number;
  createdAt: Date | null;
}

export interface Page {
  id: string; // slug
  title: string;
  content: string;
  updatedAt: Date | null;
}

export interface SiteSettings {
  socials: { facebook: string; x: string; youtube: string; instagram: string; whatsapp: string };
  liveTvUrl: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  tickerFallback: string[];
}

export interface Message {
  id: string;
  kind: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  body: string;
  read: boolean;
  createdAt: Date | null;
}

export interface Subscriber {
  id: string;
  email: string;
  status: "active" | "unsubscribed";
  token: string;
  createdAt: Date | null;
}

export interface StaffMember {
  id: string; // uid
  email: string;
  name: string;
  photoURL: string;
  role: "admin" | "editor";
}
