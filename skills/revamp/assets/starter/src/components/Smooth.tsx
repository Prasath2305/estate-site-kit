"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useStore } from "@/lib/store";

let lenis: Lenis | null = null;
export const scrollToEl = (target: string | number) => {
  if (lenis) lenis.scrollTo(target, { offset: -80, duration: 1.4 });
  else if (typeof target === "string") document.querySelector(target)?.scrollIntoView();
  else window.scrollTo(0, target);
};


/** Pins the page while someone is walking about in a layout. */
let held = false;
export const hold = (on: boolean) => {
  held = on;
  document.documentElement.classList.toggle("held", on);
  if (on) lenis?.stop();
  else lenis?.start();
};

export default function Smooth() {
  const path = usePathname();
  const { visit, searching } = useStore();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = new Lenis({ lerp: 0.1, anchors: { offset: -80 } });
    lenis = l;
    l.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      l.destroy();
      lenis = null;
    };
  }, []);

  useEffect(() => {
    lenis?.resize();
    if (!window.location.hash) lenis?.scrollTo(0, { immediate: true, force: true });
    const id = setTimeout(() => ScrollTrigger.refresh(), 300);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => clearTimeout(id);
  }, [path]);

  useEffect(() => {
    if (visit || searching || held) lenis?.stop();
    else lenis?.start();
  }, [visit, searching]);

  return null;
}
