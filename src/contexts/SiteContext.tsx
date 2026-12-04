import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SETTINGS, getSettings, listCategories } from "@/lib/data/content";
import { useAsync } from "@/lib/useAsync";
import type { Category, SiteSettings } from "@/types";
import { DEFAULT_CATEGORIES } from "@/lib/defaults";

interface SiteContextValue {
  categories: Category[];
  settings: SiteSettings;
  categoryName: (slug: string) => string;
  reload: () => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside <SiteProvider>");
  return ctx;
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const cats = useAsync("site:categories", listCategories);
  const settings = useAsync("site:settings", getSettings);
  const categories = cats.data && cats.data.length > 0 ? cats.data : DEFAULT_CATEGORIES;

  const categoryName = (slug: string) =>
    categories.find((c) => c.id === slug)?.name ??
    slug.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

  return (
    <SiteContext.Provider
      value={{
        categories,
        settings: settings.data ?? DEFAULT_SETTINGS,
        categoryName,
        reload: () => {
          cats.reload();
          settings.reload();
        },
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}
