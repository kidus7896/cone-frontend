import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import type { Area, Category } from './types';

interface Lookups {
  categories: Category[];
  areas: Area[];
  ready: boolean;
  error: string | null;
  reload: () => void;
  /** Parent category and (optionally) subcategory for any category id. */
  findCategory: (id: string) => { parent?: Category; leaf?: Category };
  areaName: (id: string) => string;
}

const Ctx = createContext<Lookups | null>(null);

export function LookupsProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [c, a] = await Promise.all([api.categories(), api.areas()]);
      setCategories(c);
      setAreas(a);
      setReady(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load Cone.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const value = useMemo<Lookups>(
    () => ({
      categories,
      areas,
      ready,
      error,
      reload: () => void load(),
      findCategory: (id) => {
        for (const p of categories) {
          if (p.id === id) return { parent: p };
          const child = (p.children ?? []).find((c) => c.id === id);
          if (child) return { parent: p, leaf: child };
        }
        return {};
      },
      areaName: (id) => areas.find((a) => a.id === id)?.name ?? '',
    }),
    [categories, areas, ready, error, load]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLookups(): Lookups {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLookups must be used inside LookupsProvider');
  return v;
}
