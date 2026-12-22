"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Daylight from "./Daylight";
import { useStage } from "./useStage";
import { blocks, floorName } from "@/data/flats";
import { getProject } from "@/data/projects";
import { site, waLink } from "@/data/site";
import type { BlockScene } from "@/world/block";
import { controls } from "@/world/controls";

const num = (n: number) => n.toLocaleString("en-IN");

/** A block of flats in 3D, with its typical floor plan beside it. Pick a floor, then a flat. */
export default function Building({ slug }: { slug: string }) {
  const plan = blocks[slug], p = getProject(slug)!;
  const [floor, setFloor] = useState<number | null>(null);
  const [letter, setLetter] = useState<string | null>(null);
  const [state, setState] = useState<"wait" | "ready" | "fail">("wait");
  const [over, setOver] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const [ctl] = useState(() => controls({ hour: 16.4, spin: 2.55, tilt: 0.2, zoom: 1 }));
  const canvas = useRef<HTMLCanvasElement>(null);
  const block = useRef<BlockScene | null>(null);
  const drag = useRef<{ x: number; y: number; spin: number; tilt: number; far: number } | null>(null);
  const id = floor && letter ? `${floor}${letter}` : null;
  const flat = plan.flats.find((f) => f.letter === letter);

  useStage(canvas, block, `block-${slug}`, {
    models: ["lamp", "car"],
    make: async (el, kit, light) => {
      const { BlockScene } = await import("@/world/block");
      return new BlockScene(el, plan, kit, { onHover: setOver }, { ctl, light });
    },
    onReady: () => setState("ready"),
    onFail: () => setState("fail"),
  });
  useEffect(() => block.current?.show(floor, id), [floor, id, state]);

  const pick = (f: number | null, l: string | null) => {
    setFloor(f);
    setLetter(l);
    if (f && l) block.current?.turnTo(`${f}${l}`);
  };

  // Outline of the plan for the drawing, with room round the balconies.
  const pts = [...plan.outline, ...plan.flats.flatMap((f) => f.decks.flat())];
  const x0 = Math.min(...pts.map((q) => q[0])) - 2, x1 = Math.max(...pts.map((q) => q[0])) + 2;
  const z0 = Math.min(...pts.map((q) => q[1])) - 2, z1 = Math.max(...pts.map((q) => q[1])) + 2;
  const path = (poly: number[][]) => `M${poly.map((q) => q.join(" ")).join("L")}Z`;
  const mid = (poly: number[][]) => [poly.reduce((s, q) => s + q[0], 0) / poly.length, poly.reduce((s, q) => s + q[1], 0) / poly.length];

  return (
    <section aria-labelledby="flats" className="wrap py-24 lg:py-36">
      <h2 id="flats" className="display text-d2">Pick a flat</h2>
      <p className="mt-4 max-w-[56ch] text-lead text-slate">
        {plan.flats.length * plan.floors} flats on {plan.floors} floors{plan.stilt > 0 && " over a parking stilt"}, built in 3D from the floor plan. Choose a floor and the ones above lift away.
      </p>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
        <div className="relative h-[62svh] min-h-[22rem] overflow-hidden bg-night lg:h-[78svh]">
          <Image src={p.images[0]} alt={`${p.name}, the architect's picture of the building`} fill sizes="(min-width:1024px) 60vw, 100vw" className={`object-cover transition-opacity duration-1000 ${state === "ready" ? "opacity-0" : ""}`} />
          {state !== "fail" && (
            <canvas
              ref={canvas}
              aria-hidden
              className="absolute inset-0 h-full w-full select-none"
              style={{ touchAction: "pan-y", cursor: held ? "grabbing" : over ? "pointer" : "grab" }}
              onPointerDown={(e) => {
                drag.current = { x: e.clientX, y: e.clientY, spin: ctl.spin, tilt: ctl.tilt, far: 0 };
                e.currentTarget.setPointerCapture(e.pointerId);
                setHeld(true);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) {
                  if (e.pointerType === "mouse") block.current?.point(block.current.flatAt(e.clientX, e.clientY));
                  return;
                }
                const dx = e.clientX - d.x, dy = e.clientY - d.y;
                d.far = Math.max(d.far, Math.hypot(dx, dy));
                ctl.set({ spin: d.spin - dx * 0.007, tilt: e.pointerType === "mouse" ? Math.min(1, Math.max(0, d.tilt + dy * 0.003)) : ctl.tilt });
              }}
              onPointerUp={(e) => {
                const d = drag.current;
                drag.current = null;
                setHeld(false);
                if (!d || d.far > 6) return;
                const hit = block.current?.flatAt(e.clientX, e.clientY);
                if (hit) pick(+hit[0], hit.slice(1));
              }}
              onPointerCancel={() => {
                drag.current = null;
                setHeld(false);
              }}
              onPointerLeave={() => block.current?.point(null)}
            />
          )}
          {state === "ready" && <Daylight ctl={ctl} className="absolute bottom-4 left-4 w-60" />}
        </div>

        <div>
          <div role="group" aria-label="Floor" className="flex flex-wrap items-baseline gap-x-5 gap-y-2 max-sm:gap-x-3.5 border-b border-line pb-3">
            <span className="text-slate">Floor</span>
            {[null, ...Array.from({ length: plan.floors }, (_, i) => i + 1)].map((f) => (
              <button key={f ?? 0} type="button" aria-pressed={floor === f} onClick={() => pick(f, f && letter ? letter : null)} className={`py-1 ${floor === f ? "border-b border-ink" : "text-slate hover:text-ink"}`}>
                {f ? floorName(f) : "All"}
              </button>
            ))}
          </div>

          <svg viewBox={`${x0} ${z0} ${x1 - x0} ${z1 - z0}`} className="mt-6 max-h-[24rem] w-full" aria-hidden>
            <path d={path(plan.outline)} fill="#f4f2ec" stroke="var(--color-ink)" strokeWidth={0.5} />
            {plan.flats.flatMap((f) => f.decks).map((d, i) => <path key={i} d={path(d)} fill="#e9e4d8" stroke="var(--color-ink)" strokeWidth={0.25} />)}
            <path d={path(plan.lift)} fill="#d6d3cc" />
            <path d={path(plan.stair)} fill="#d6d3cc" />
            {plan.flats.map((f) => {
              const on = letter === f.letter, [cx, cz] = mid(f.poly);
              return (
                <g key={f.letter} className="cursor-pointer" onClick={() => pick(floor ?? 1, f.letter)}>
                  <path d={path(f.poly)} fill={on ? "#c9a961" : over?.slice(1) === f.letter ? "#ece2c8" : "transparent"} fillOpacity={on ? 0.75 : 1} stroke="var(--color-ink)" strokeWidth={0.5} />
                  <text x={cx} y={cz} textAnchor="middle" dominantBaseline="middle" fontSize={4.2} fill="var(--color-ink)">{(floor ?? "") + f.letter}</text>
                </g>
              );
            })}
          </svg>

          <p className="mt-2 text-center text-[0.85rem] text-slate">Typical floor. {plan.up} is at the top.</p>

          <ul className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {plan.flats.map((f) => (
              <li key={f.letter}>
                <button type="button" aria-pressed={letter === f.letter} onClick={() => pick(floor ?? 1, f.letter)} className={`tnum flex w-full justify-between border px-3 py-2 text-left ${letter === f.letter ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>
                  <span>{floor ? `${floor}${f.letter}` : `Flat ${f.letter}`}</span>
                  <span className={letter === f.letter ? "text-white/80" : "text-slate"}>{f.bhk} BHK, {num(f.size)} sq ft</span>
                </button>
              </li>
            ))}
          </ul>

          <div aria-live="polite" className="mt-8 min-h-[12rem] border-t border-line pt-6">
            {flat && floor ? (
              <>
                <h3 className="display text-[1.6rem]">Flat {floor}{flat.letter}</h3>
                <dl className="tnum mt-4 grid grid-cols-2 gap-x-6 gap-y-3 [&_dt]:text-[0.92rem] [&_dt]:text-slate">
                  <div><dt>Type</dt><dd>{flat.bhk} BHK</dd></div>
                  <div><dt>Floor</dt><dd>{floorName(floor)}</dd></div>
                  <div><dt>Saleable area</dt><dd>{num(flat.size)} sq ft</dd></div>
                  {flat.uds && <div><dt>Share of the land (UDS)</dt><dd>{num(flat.uds)} sq ft</dd></div>}
                  <div className="col-span-2"><dt>Where</dt><dd>On the {flat.corner} of the building</dd></div>
                </dl>
                <p className="mt-5 text-slate">The site doesn&rsquo;t list a price or status for each flat. Ask the sales team for both.</p>
                <a className="btn btn-ink mt-5" target="_blank" rel="noopener" href={waLink(`Hello ${site.short}, is flat ${floor}${flat.letter} at ${p.name} still open, and what is its price?`)}>Ask about {floor}{flat.letter}</a>
              </>
            ) : (
              <p className="text-slate">Pick a floor, then a flat, for its size and where it sits. Every floor has the same {plan.flats.length} flats, {plan.flats[0].letter} to {plan.flats.at(-1)!.letter}.</p>
            )}
          </div>
        </div>
      </div>
      <p className="mt-8 max-w-[90ch] text-[0.95rem] text-slate">The flats are traced from the typical floor plan. Heights, colours, trees and cars in the model are there to give you the scale and are not pictures of the real ones.</p>
    </section>
  );
}
