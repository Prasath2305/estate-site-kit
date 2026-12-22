"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { site } from "@/data/site";
import { useStage } from "@/components/estate/useStage";
import { scrollToEl } from "@/components/Smooth";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { FILM } from "@/world/film";
import type { Making as Scene, MakingControls } from "@/world/making";
import Lanterns from "./Lanterns";
import Plain from "./Plain";
import { example, opening, road, scenes } from "./words";

/** Room for a name beside every lantern. Smaller windows get a row of cards. */
const QUERY = "(min-width: 1200px) and (min-height: 660px)";
const watch = (cb: () => void) => {
  const m = window.matchMedia(QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** The opening of the site: open land becomes a street, then the street is one light among every project. */
export default function Making() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const marks = useRef<(HTMLElement | null)[]>([]);
  // Read by the engine on every frame, so it is a plain object and not React state.
  const [ctl] = useState<MakingControls>(() => ({ t: 0, px: 0, py: 0, picked: null, cards: false }));
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [live, setLive] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [sound, setSound] = useState(false);
  const amb = useRef<import("@/lib/ambience").Ambience | null>(null);
  const wide = useSyncExternalStore(watch, () => window.matchMedia(QUERY).matches, () => true);

  const tell = useCallback((c: Partial<MakingControls>) => void Object.assign(ctl, c), [ctl]);
  const pick = useCallback((slug: string | null) => {
    tell({ picked: slug });
    setPicked(slug);
  }, [tell]);

  useEffect(() => tell({ cards: !wide }), [wide, tell]);

  useStage(canvas, scene, "home", {
    extra: ["family", "gate", "cycle", "van"],
    make: async (el, kit, light) => {
      const { Making } = await import("@/world/making");
      return new Making(el, kit, ctl, {
        onPlace: (xy, show) => {
          if (layer.current) layer.current.style.opacity = String(show);
          marks.current.forEach((m, i) => {
            if (m) m.style.transform = `translate3d(${xy[i * 2].toFixed(1)}px,${xy[i * 2 + 1].toFixed(1)}px,0)`;
          });
        },
      }, light);
    },
    onReady: () => setReady(true),
    onFail: () => {
      setFailed(true);
      requestAnimationFrame(() => ScrollTrigger.refresh());
    },
  });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const state = { t: 0 };
        const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.5 } });
        tl.to(state, {
          t: FILM.end,
          duration: FILM.end,
          onUpdate: () => {
            tell({ t: state.t });
            amb.current?.follow(state.t);
            setLive(state.t > FILM.road);
          },
        }, 0);
        // Opacity only, so the words stay within reach of a screen reader at any point of the scroll.
        tl.to("[data-opening]", { autoAlpha: 0, y: -50, duration: 0.26, ease: "power1.in" }, 0.12);
        gsap.utils.toArray<HTMLElement>("[data-line]").forEach((l, i) => {
          const s = SplitText.create(l.querySelector("h2"), { type: "lines", mask: "lines", linesClass: "ln" });
          const [from, to] = scenes[i]?.at ?? [4.85, Infinity];
          tl.fromTo(l, { opacity: 0 }, { opacity: 1, duration: 0.01 }, from);
          tl.from(s.lines, { yPercent: 130, duration: 0.2, stagger: 0.04, ease: "power3.out" }, from);
          tl.from(l.querySelectorAll("[data-more]"), { opacity: 0, y: 14, duration: 0.18, ease: "power2.out" }, from + 0.08);
          if (to < FILM.end) tl.to(l, { opacity: 0, y: -30, duration: 0.14, ease: "power1.in" }, to - 0.14);
        });
        tl.fromTo("[data-example]", { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0.42);
        tl.to("[data-example]", { opacity: 0, duration: 0.15 }, 4.2);
      });
      return () => ScrollTrigger.refresh();
    },
    { scope: root },
  );

  useEffect(() => () => amb.current?.close(), []);
  const hear = async () => {
    if (!amb.current) {
      const { Ambience } = await import("@/lib/ambience");
      amb.current = new Ambience();
      amb.current.follow(ctl.t);
    }
    await amb.current.play(!sound);
    setSound(!sound);
  };

  const go = useCallback(async (slug: string) => {
    setLeaving(true);
    await scene.current?.fly(slug);
  }, []);

  return (
    <section id="walk" data-end={FILM.end} data-dark ref={root} aria-label={`How ${site.short} builds, and where`} className={`relative bg-night ${failed ? "" : "motion-safe:h-[900vh]"}`}>
      <Plain className={failed ? "" : "hidden motion-reduce:block"} />
      {!failed && (
        <>
          <span id="choose" className="absolute bottom-[100svh] motion-reduce:hidden" aria-hidden />
          <div
            className="sticky top-0 h-svh overflow-hidden motion-reduce:hidden"
            onPointerMove={(e) => e.pointerType === "mouse" && tell({ px: (e.clientX / window.innerWidth) * 2 - 1, py: (e.clientY / window.innerHeight) * 2 - 1 })}
          >
            <Image src="/img/home/dawn.jpg" alt="" fill priority sizes="100vw" className={`object-cover transition-opacity duration-1000 ${ready ? "opacity-0" : ""}`} />
            <canvas
              ref={canvas}
              aria-hidden
              className="absolute inset-0 h-full w-full select-none"
              style={{ touchAction: "pan-y" }}
              onClick={(e) => {
                if (wide || !live) return;
                const r = e.currentTarget.getBoundingClientRect();
                const hit = scene.current?.lanternAt(e.clientX - r.left, e.clientY - r.top);
                if (hit) pick(hit);
              }}
            />
            <div aria-hidden className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#ffe6bd,#f0b566_45%,#b3925a)] transition-opacity duration-700 ease-in ${leaving ? "opacity-100 delay-300" : "opacity-0"}`} />
            <div className={`pointer-events-none absolute inset-0 text-white transition-opacity duration-500 ${leaving ? "opacity-0" : ""}`}>
              <div className="scrim absolute inset-0" />
              <div data-opening className="wrap absolute inset-x-0 bottom-0 pb-[max(2rem,8svh)]">
                <h1 className="display max-w-[15ch] text-d1">{opening.title}</h1>
                <p className="mt-6 max-w-[50ch] text-lead">{opening.text}</p>
                <div className="pointer-events-auto mt-8 flex w-fit flex-wrap items-center gap-x-8 gap-y-3">
                  <button type="button" onClick={() => scrollToEl("#choose")} className="btn btn-light">{opening.all}</button>
                  <span>Or scroll to see how a street is made</span>
                </div>
              </div>
              {scenes.map((s) => (
                <div key={s.title} data-line className="wrap absolute inset-x-0 bottom-0 pb-[max(4rem,10svh)] opacity-0">
                  <h2 className="display max-w-[14ch] text-d1">{s.title}</h2>
                  <p data-more className="mt-5 max-w-[46ch] text-lead">{s.text}</p>
                </div>
              ))}
              <p data-example className="wrap absolute inset-x-0 bottom-0 pb-5 text-[0.85rem] leading-snug text-white/80 opacity-0">{example}</p>
              <div data-line className={`wrap absolute inset-x-0 opacity-0 ${wide ? "bottom-0 pb-[max(2rem,7svh)]" : "top-28"}`}>
                <h2 className="display max-w-[11ch] text-d2">{road.title}</h2>
                <p data-more className={`mt-4 ${wide ? "max-w-[38ch]" : "max-w-[46ch] text-[0.95rem] leading-snug"}`}>{road.text} {road.note}</p>
              </div>
              <button type="button" aria-pressed={sound} onClick={hear} className={`pointer-events-auto absolute right-(--gutter) z-10 flex ${wide ? "top-24" : "top-[4.4rem]"} items-center gap-2 text-[0.9rem] text-white/85 hover:text-white`}>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden><path d="M4 9v6h4l5 4V5L8 9H4Z" />{sound ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="m16 9.5 5 5m0-5-5 5" />}</svg>
                {sound ? "Sound on" : "Sound off"}
              </button>
              <div ref={layer} className="absolute inset-0 opacity-0" onFocus={() => !live && scrollToEl("#choose")}>
                <Lanterns wide={wide} live={live && !leaving} picked={picked} onPick={pick} onGo={go} marks={marks} />
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
