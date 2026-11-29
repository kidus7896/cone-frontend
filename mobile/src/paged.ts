import { useCallback, useEffect, useRef, useState } from 'react';
import type { Page } from './types';

/** Loads a paged list from the API, with refresh and "load more". Reloads when `key` changes. */
export function usePaged<T extends { id: string }>(
  load: (page: number) => Promise<Page<T>>,
  key: string,
  enabled = true
) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const reqId = useRef(0);

  const run = useCallback(async (p: number, replace: boolean) => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const r = await loadRef.current(p);
      if (id !== reqId.current) return;
      setItems((prev) => (replace ? r.items : [...prev, ...r.items]));
      setPage(p);
      setTotal(r.total);
    } catch (e) {
      if (id !== reqId.current) return;
      setError(e instanceof Error ? e.message : 'Could not load.');
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setItems([]);
      setTotal(0);
      return;
    }
    setItems([]);
    setTotal(0);
    void run(1, true);
  }, [key, enabled, run]);

  const loadMore = useCallback(() => {
    if (loading || items.length >= total || items.length === 0) return;
    void run(page + 1, false);
  }, [loading, items.length, total, page, run]);

  const refresh = useCallback(() => void run(1, true), [run]);

  return { items, loading, error, loadMore, refresh, total };
}
