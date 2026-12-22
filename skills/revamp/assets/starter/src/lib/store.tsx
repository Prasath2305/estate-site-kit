"use client";
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";

type VisitAsk = { project?: string; plot?: string; note?: string };
type Store = {
  saved: string[];
  toggleSaved: (slug: string) => void;
  compare: string[];
  toggleCompare: (slug: string) => void;
  clearCompare: () => void;
  visit: VisitAsk | null;
  askVisit: (v?: VisitAsk) => void;
  closeVisit: () => void;
  searching: boolean;
  setSearching: (b: boolean) => void;
};

const Ctx = createContext<Store | null>(null);
export const MAX_COMPARE = 3;

/* Small localStorage-backed list that renders empty on the server. */
const EMPTY: string[] = [];
const cache = new Map<string, { raw: string; list: string[] }>();
const listeners = new Set<() => void>();

function read(key: string): string[] {
  let raw = "[]";
  try {
    raw = localStorage.getItem(key) ?? "[]";
  } catch {}
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.list;
  let list = EMPTY;
  try {
    const v = JSON.parse(raw);
    if (Array.isArray(v)) list = v.filter((x): x is string => typeof x === "string");
  } catch {}
  cache.set(key, { raw, list });
  return list;
}
function write(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
const useList = (key: string) => useSyncExternalStore(subscribe, () => read(key), () => EMPTY);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const saved = useList("saved-projects");
  const compare = useList("compare-projects");
  const [visit, setVisit] = useState<VisitAsk | null>(null);
  const [searching, setSearching] = useState(false);

  const toggleSaved = useCallback((slug: string) => {
    const l = read("saved-projects");
    write("saved-projects", l.includes(slug) ? l.filter((s) => s !== slug) : [...l, slug]);
  }, []);
  const toggleCompare = useCallback((slug: string) => {
    const l = read("compare-projects");
    write("compare-projects", l.includes(slug) ? l.filter((s) => s !== slug) : [...l, slug].slice(-MAX_COMPARE));
  }, []);
  const clearCompare = useCallback(() => write("compare-projects", []), []);
  const askVisit = useCallback((v?: VisitAsk) => setVisit(v ?? {}), []);
  const closeVisit = useCallback(() => setVisit(null), []);

  const value = useMemo(
    () => ({ saved, toggleSaved, compare, toggleCompare, clearCompare, visit, askVisit, closeVisit, searching, setSearching }),
    [saved, toggleSaved, compare, toggleCompare, clearCompare, visit, askVisit, closeVisit, searching],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
