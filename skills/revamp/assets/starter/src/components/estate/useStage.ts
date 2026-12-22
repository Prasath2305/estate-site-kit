"use client";
import { useEffect, useRef } from "react";
import type { Kit } from "@/world/kit";
import type { Stage } from "@/world/stage";

const kits = new Map<string, Promise<Kit>>();
/** Models are fetched once and shared by every scene on the site. */
async function load(extra: string[], only?: string[]) {
  const { loadKit, MODELS } = await import("@/world/kit");
  const names = only ?? [...MODELS, ...extra];
  const key = names.join();
  if (!kits.has(key))
    kits.set(key, loadKit(names).catch((e) => {
      kits.delete(key);
      throw e;
    }));
  return kits.get(key)!;
}

type Options<S> = {
  make: (canvas: HTMLCanvasElement, kit: Kit, light: boolean) => Promise<S>;
  /** Models this scene needs on top of the usual ones. */
  extra?: string[];
  /** Load only these, in place of the usual ones. */
  models?: string[];
  onReady?: () => void;
  onFail?: () => void;
};

/** Starts a scene when its canvas is near the screen, draws it only while it can be seen, and clears it away after. */
export function useStage<S extends Stage>(canvas: React.RefObject<HTMLCanvasElement | null>, stage: React.RefObject<S | null>, key: string, options: Options<S>) {
  const opts = useRef(options);
  useEffect(() => {
    opts.current = options;
  });
  useEffect(() => {
    const el = canvas.current!;
    const hold = stage;
    let gone = false, seen = false, ready = false;
    let made: S | null = null;
    const run = () => made?.play(ready && seen && !document.hidden);
    const start = async () => {
      try {
        const kit = await load(opts.current.extra ?? [], opts.current.models);
        if (gone) return;
        const s = await opts.current.make(el, kit, window.matchMedia("(max-width: 1023px), (pointer: coarse)").matches);
        if (gone) return s.dispose();
        made = hold.current = s;
        await s.warm();
        if (gone) return;
        ready = true;
        opts.current.onReady?.();
        run();
      } catch (e) {
        console.error("The 3D scene could not start", e);
        if (!gone) opts.current.onFail?.();
      }
    };
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      start();
    }, { rootMargin: "900px" });
    const on = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      run();
    });
    const size = new ResizeObserver(() => made?.resize());
    near.observe(el);
    on.observe(el);
    size.observe(el);
    document.addEventListener("visibilitychange", run);
    return () => {
      gone = true;
      near.disconnect();
      on.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", run);
      made?.dispose();
      hold.current = null;
    };
  }, [canvas, stage, key]);
}
