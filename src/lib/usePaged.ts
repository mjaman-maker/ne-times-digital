import { useState } from "react";
import type { Cursor, PageResult } from "./data/common";
import { useAsync } from "./useAsync";

interface Extra<T> {
  key: string | null;
  items: T[];
  cursor: Cursor;
}

/** First page through the cached loader, then "load more" pages appended. */
export function usePaged<T extends { id: string }>(
  key: string | null,
  load: (cursor?: Cursor) => Promise<PageResult<T>>,
) {
  const first = useAsync(key, () => load());
  const [extraState, setExtra] = useState<Extra<T>>({ key, items: [], cursor: undefined });
  const [loadingMore, setLoadingMore] = useState(false);
  // Extra pages belong to one key; a new key starts from the first page again.
  const extra = extraState.key === key ? extraState : { key, items: [], cursor: undefined };

  const next = extra.cursor === undefined ? (first.data?.cursor ?? null) : extra.cursor;
  const items = [...(first.data?.items ?? []), ...extra.items].filter(
    (x, i, all) => all.findIndex((y) => y.id === x.id) === i,
  );

  const loadMore = async () => {
    if (!next) return;
    setLoadingMore(true);
    try {
      const page = await load(next);
      setExtra({ key, items: [...extra.items, ...page.items], cursor: page.cursor });
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    items,
    loading: first.loading,
    error: first.error,
    reload: () => {
      setExtra({ key, items: [], cursor: undefined });
      first.reload();
    },
    hasMore: !!next,
    loadMore,
    loadingMore,
  };
}
