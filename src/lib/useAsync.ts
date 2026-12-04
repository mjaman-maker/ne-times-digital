import { useCallback, useEffect, useRef, useState } from "react";

const cache = new Map<string, { at: number; data: unknown }>();
const TTL = 60_000;

export function clearAsyncCache(prefix = "") {
  for (const key of cache.keys()) if (key.startsWith(prefix)) cache.delete(key);
}

function readFresh(key: string | null) {
  if (!key) return undefined;
  const hit = cache.get(key);
  return hit && Date.now() - hit.at < TTL ? hit : undefined;
}

export interface AsyncState<T> {
  data: T | undefined;
  error: Error | null;
  loading: boolean;
  reload: () => void;
}

interface Result<T> {
  id: string;
  data?: T;
  error: Error | null;
}

/**
 * Run an async loader keyed by `key`. Results are cached for a minute so
 * moving back and forth between pages is instant. Pass key=null to skip.
 */
export function useAsync<T>(key: string | null, loader: () => Promise<T>): AsyncState<T> {
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const id = key ? `${key}#${tick}` : null;
  const own = result && result.id === id ? result : null;
  const cached = own ? undefined : readFresh(key);

  useEffect(() => {
    if (!key || !id || readFresh(key)) return;
    let alive = true;
    loaderRef
      .current()
      .then((data) => {
        cache.set(key, { at: Date.now(), data });
        if (alive) setResult({ id, data, error: null });
      })
      .catch((err: unknown) => {
        console.error(`[load ${key}]`, err);
        if (alive) {
          setResult({ id, error: err instanceof Error ? err : new Error(String(err)) });
        }
      });
    return () => {
      alive = false;
    };
  }, [key, id]);

  const reload = useCallback(() => {
    if (key) cache.delete(key);
    setTick((t) => t + 1);
  }, [key]);

  if (!key) return { data: undefined, error: null, loading: false, reload };
  if (own) return { data: own.data, error: own.error, loading: false, reload };
  if (cached) return { data: cached.data as T, error: null, loading: false, reload };
  return { data: undefined, error: null, loading: true, reload };
}
