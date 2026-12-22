"use client";
import { useEffect, useRef, useState } from "react";
import { hold } from "@/components/Smooth";
import { lakhs } from "@/data/projects";
import { useStore } from "@/lib/store";
import type { Controls } from "@/world/controls";
import Daylight from "./Daylight";
import { plotName, standing, type Plots } from "./usePlots";

const KEYS: Record<string, ["ahead" | "aside", number]> = {
  KeyW: ["ahead", 1], ArrowUp: ["ahead", 1], KeyS: ["ahead", -1], ArrowDown: ["ahead", -1],
  KeyA: ["aside", -1], KeyD: ["aside", 1],
};

export type Near = { n: string | null; on: boolean };

/** On foot in the layout: keys or the pad to move, drag to look, and the plot in front of you named. */
export default function Stroll({ ctl, p, near, onStop }: { ctl: Controls; p: Plots; near: Near; onStop: () => void }) {
  const { askVisit, visit } = useStore();
  const pad = useRef<HTMLDivElement>(null);
  const stop = useRef<HTMLButtonElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const plot = p.layout.plots.find((x) => x.n === near.n);

  useEffect(() => {
    const down = new Set<string>();
    const set = () => {
      const go = { ahead: 0, aside: 0 };
      for (const k of down) if (KEYS[k]) go[KEYS[k][0]] += KEYS[k][1];
      ctl.set(go);
      turning = (down.has("ArrowLeft") ? 1 : 0) - (down.has("ArrowRight") ? 1 : 0);
    };
    let turning = 0, raf = 0, last = performance.now();
    const spin = (t: number) => {
      raf = requestAnimationFrame(spin);
      if (turning) ctl.set({ yaw: ctl.yaw + turning * Math.min(0.05, (t - last) / 1000) * 1.6 });
      last = t;
    };
    raf = requestAnimationFrame(spin);
    const on = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") return onStop();
      ctl.set({ quick: e.shiftKey });
      const el = e.target as HTMLElement;
      if (el instanceof HTMLInputElement) return;
      if (!KEYS[e.code] && e.code !== "ArrowLeft" && e.code !== "ArrowRight") return;
      e.preventDefault();
      down.add(e.code);
      set();
    };
    const off = (e: KeyboardEvent) => {
      ctl.set({ quick: e.shiftKey });
      down.delete(e.code);
      set();
    };
    const drop = () => {
      down.clear();
      set();
    };
    window.addEventListener("keydown", on);
    window.addEventListener("keyup", off);
    window.addEventListener("blur", drop);
    const before = document.activeElement as HTMLElement | null;
    stop.current?.focus({ preventScroll: true });
    hold(true);
    document.documentElement.dataset.strolling = "";
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", on);
      window.removeEventListener("keyup", off);
      window.removeEventListener("blur", drop);
      ctl.set({ ahead: 0, aside: 0 });
      hold(false);
      requestAnimationFrame(() => before?.focus({ preventScroll: true }));
      delete document.documentElement.dataset.strolling;
    };
  }, [ctl, onStop]);

  // Stop moving when the booking form opens over the top.
  useEffect(() => {
    if (visit) ctl.set({ ahead: 0, aside: 0 });
  }, [visit, ctl]);

  const push = (e: React.PointerEvent) => {
    const r = pad.current!.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const l = Math.max(1, Math.hypot(dx, dy));
    const x = dx / l, y = dy / l;
    setKnob({ x, y });
    ctl.set({ aside: x, ahead: -y });
  };
  const rest = () => {
    setKnob({ x: 0, y: 0 });
    ctl.set({ ahead: 0, aside: 0 });
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 text-ink sm:p-8 [&>*>*]:pointer-events-auto">
      <div className="flex items-start justify-between gap-4">
        <p className="bg-white px-5 py-3 pointer-fine:block pointer-coarse:hidden">W A S D or the arrow keys to walk, drag to look, Shift to go faster</p>
        <p className="bg-white px-4 py-3 text-[0.95rem] pointer-fine:hidden">Use the pad to walk, drag to look</p>
        <button ref={stop} type="button" onClick={onStop} className="btn btn-ink shrink-0">Stop walking</button>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div
          ref={pad}
          role="presentation"
          className="relative size-32 touch-none rounded-full border border-white/70 bg-night/35 pointer-fine:hidden"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            push(e);
          }}
          onPointerMove={(e) => e.buttons > 0 && push(e)}
          onPointerUp={rest}
          onPointerCancel={rest}
        >
          <i className="absolute left-1/2 top-1/2 size-12 rounded-full bg-white" style={{ transform: `translate(calc(-50% + ${knob.x * 40}px), calc(-50% + ${knob.y * 40}px))` }} />
        </div>
        <Daylight ctl={ctl} className="w-72 max-sm:hidden" />
        <div aria-live="polite" className="min-w-56 max-w-sm bg-white px-5 py-4">
          {plot ? (
            <>
              <p className="text-slate">{near.on ? "You're standing on" : "In front of you"}</p>
              <p className="display text-[1.4rem]">{plotName(plot.n)}</p>
              <p className="tnum">{plot.size.toLocaleString("en-IN")} sq ft, {plot.status === "available" && !p.closed ? p.priced ? `open at ${lakhs(plot.size * p.rate)}` : "open" : standing(plot, p.closed)}</p>
              {p.open.includes(plot) && <button type="button" className="link mt-1 min-h-10" onClick={() => askVisit({ project: p.slug, plot: plot.n })}>Visit this plot</button>}
            </>
          ) : (
            <p>Face a plot to see its size{p.closed || !p.priced ? "" : " and price"}.</p>
          )}
        </div>
      </div>
    </div>
  );
}
