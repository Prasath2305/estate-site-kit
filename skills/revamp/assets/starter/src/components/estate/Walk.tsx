"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import EstateCanvas from "./EstateCanvas";
import PlotPanel, { PlotCard } from "./PlotPanel";
import Stroll, { type Near } from "./Stroll";
import ViewBar from "./ViewBar";
import { usePlots } from "./usePlots";
import { scrollToEl } from "@/components/Smooth";
import { walkLines, walkWords } from "@/data/walks";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { controls } from "@/world/controls";
import type { Estate } from "@/world/estate";
import { places } from "@/world/plan";
import { ease, walkFor } from "@/world/story";
import { clock, sunDay } from "@/world/sun";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const wide = (cb: () => void) => {
  const m = window.matchMedia("(min-width: 1024px)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** A project as a walk: over the layout at sunrise, in through the gate, onto a plot, up to its terrace, and back out to choose one. */
export default function Walk({ slug }: { slug: string }) {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const dial = useRef<SVGCircleElement>(null);
  const estate = useRef<Estate | null>(null);
  const [day] = useState(() => sunDay());
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [explore, setExplore] = useState(false);
  const [walking, setWalking] = useState(false);
  const [near, setNear] = useState<Near>({ n: null, on: false });
  const desk = useSyncExternalStore(wide, () => window.matchMedia("(min-width: 1024px)").matches, () => true);
  const p = usePlots(slug);
  const { setPicked, project, closed } = p;
  const [script] = useState(() => walkFor(p.layout, closed));
  const [ctl] = useState(() => controls({ plan: 0, marks: 0, hour: 6.8, spin: 2.45, tilt: 0.62, zoom: 0.96, ...script.over }));
  const words = walkWords[slug];
  const plot = p.layout.plots.find((x) => x.n === script.plot)!;
  const lines = walkLines(slug, { project, plot, price: plot.size * p.rate, count: p.layout.plots.length, sunset: clock(day.set) });
  const title = closed ? project.name : "Stand on your plot before you buy it";
  const choose = closed ? "Look round the layout" : "Choose your plot";
  const list = closed ? "See what's on sale nearby" : p.asking ? `See all ${p.layout.plots.length} plots` : `See the ${p.open.length} open plots`;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const marks = script.hours(day.rise, day.set);
        const xs = marks.map((m) => m[0]), ys = marks.map((m) => m[1]);
        const state = { t: 0 };
        const put = () => {
          const t = state.t;
          ctl.set({
            t,
            build: clamp((t - 3.55) / 0.95),
            plan: clamp((t - 5.9) / 0.8),
            marks: t < 5 ? clamp((t - 2.7) / 0.3) * (1 - clamp((t - 3.7) / 0.4)) : clamp((t - 6.2) / 0.5),
            // Past the end of the walk the clock belongs to whoever is holding the slider.
            hour: t < 6.7 ? ease(xs, ys, t) : ctl.hour > 24 ? ctl.hour - 24 : ctl.hour,
          });
          setExplore(t > 6.6);
        };
        put();
        const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.5 } });
        tl.to(state, { t: script.end, duration: script.end, onUpdate: put }, 0);
        tl.to("[data-opening]", { autoAlpha: 0, y: -50, duration: 0.35, ease: "power1.in" }, 0.22);
        gsap.utils.toArray<HTMLElement>("[data-line]").forEach((l, i) => {
          const s = SplitText.create(l.querySelector("h2"), { type: "lines", mask: "lines", linesClass: "ln" });
          const [from, to] = lines[i].at;
          tl.set(l, { autoAlpha: 1 }, from);
          tl.from(s.lines, { yPercent: 130, duration: 0.2, stagger: 0.04, ease: "power3.out" }, from);
          tl.from(l.querySelectorAll("[data-more]"), { autoAlpha: 0, y: 14, duration: 0.18, ease: "power2.out" }, from + 0.08);
          tl.to(l, { autoAlpha: 0, y: -30, duration: 0.16, ease: "power1.in" }, to - 0.16);
        });
        tl.to("[data-shade]", { autoAlpha: 0, duration: 0.4 }, 5.95);
        tl.to("[data-clock]", { autoAlpha: 0, duration: 0.2 }, 6.3);
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        ctl.set({ plan: 1, marks: 1, hour: 8.2 });
        setExplore(true);
      });
      return () => ScrollTrigger.refresh();
    },
    { scope: root },
  );

  // The model sits to the left of the panel, so tell the camera how much is covered.
  useEffect(() => {
    const el = panel.current;
    if (!el) {
      ctl.set({ cover: 0 });
      return;
    }
    const size = () => ctl.set({ cover: el.offsetWidth + 40 });
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    return () => ro.disconnect();
  }, [desk, ctl]);

  const onLight = useCallback((h: number, alt: number) => {
    if (time.current) time.current.textContent = clock(h);
    if (dial.current) {
      const a = Math.PI * (1 - clamp((((h % 24) + 24) % 24 - day.rise) / (day.set - day.rise)));
      dial.current.setAttribute("cx", String(40 + Math.cos(a) * 32));
      dial.current.setAttribute("cy", String(38 - Math.sin(a) * 32));
      dial.current.style.opacity = alt > -1.5 ? "1" : "0";
    }
  }, [day]);

  const stroll = useCallback((n?: string | null) => {
    estate.current?.stand(n);
    ctl.set({ walking: true });
    setWalking(true);
  }, [ctl]);
  const stop = useCallback(() => {
    ctl.set({ walking: false });
    setWalking(false);
  }, [ctl]);
  return (
    <>
    <section id="walk" ref={root} data-end={script.end} aria-label={`Walk through ${project.name}`} className="relative bg-night motion-safe:h-[980vh]">
      <div className="wrap hidden pb-14 pt-40 text-white motion-reduce:block">
        <h1 className="display max-w-[13ch] text-d1">{title}</h1>
        <p className="mt-6 max-w-[46ch] text-lead">{words.intro} {closed ? "Look round below, or go down and walk the streets." : "Pick a plot below, or go down and walk the streets."}</p>
      </div>
      <span id="plots" className="absolute bottom-[100svh] motion-reduce:bottom-[90svh]" aria-hidden />
      <div className={walking ? "fixed inset-0 z-[60]" : "sticky top-0 h-svh overflow-hidden"}>
        <div className="absolute inset-0">
        <Image src={words.poster} alt={`${project.name} from the air at sunrise, modelled from its layout plan`} fill priority sizes="100vw" className={`object-cover object-[70%_50%] transition-opacity duration-1000 ${ready ? "opacity-0" : ""}`} />
        </div>
        {!failed && (
          <EstateCanvas
            slug={slug}
            ctl={ctl}
            estate={estate}
            live={explore}
            walking={walking}
            picked={p.picked}
            matches={p.matches}
            onPick={setPicked}
            onNear={(n, on) => setNear({ n, on })}
            onLight={onLight}
            onReady={() => setReady(true)}
            onFail={() => setFailed(true)}
          />
        )}

        <div className={`pointer-events-none absolute inset-0 text-white transition-opacity duration-500 motion-reduce:hidden ${walking ? "invisible opacity-0" : ""}`}>
          <div data-shade className="scrim absolute inset-0" />
          <div data-opening className="wrap absolute inset-x-0 bottom-0 pb-[max(2rem,8svh)]">
            <h1 className="display max-w-[13ch] text-d1">{title}</h1>
            <p className="mt-6 max-w-[46ch] text-lead">
              {words.intro} Scroll to go in {places[slug].gates.length ? "through the gate" : "from the road"}, or wander on your own.
            </p>
            <div className={`mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 ${explore ? "" : "[&>*]:pointer-events-auto"}`}>
              {!failed && <button type="button" disabled={!ready} onClick={() => stroll()} className="btn btn-light disabled:opacity-70">{ready ? "Walk around" : "Getting the street ready"}</button>}
              <button type="button" onClick={() => scrollToEl("#plots")} className="link min-h-11">{list}</button>
            </div>
          </div>
          {lines.map(({ title, text }) => (
            <div key={title} data-line className="wrap invisible absolute inset-x-0 bottom-0 pb-[max(2rem,8svh)]">
              <h2 className="display max-w-[14ch] text-d1">{title}</h2>
              <p data-more className="tnum mt-5 max-w-[44ch] text-lead max-sm:pr-16">{text}</p>
            </div>
          ))}
          <div data-clock className="absolute bottom-[max(2rem,8svh)] right-(--gutter) text-right max-sm:bottom-auto max-sm:top-24 max-sm:drop-shadow-[0_0_6px_color-mix(in_srgb,var(--color-night)_70%,transparent)]" aria-hidden>
            <svg viewBox="0 0 80 44" className="ml-auto w-20 overflow-visible">
              <path d="M8 38a32 32 0 0 1 64 0" fill="none" stroke="currentColor" strokeOpacity=".5" />
              <path d="M0 38h80" stroke="currentColor" strokeOpacity=".5" />
              <circle ref={dial} r="4.5" cx="8" cy="38" fill="#ffd9a0" />
            </svg>
            <span ref={time} className="tnum mt-2 block">{clock(day.rise + 0.42)}</span>
          </div>
        </div>

        <div className={`absolute inset-0 transition-opacity duration-500 ${explore && !walking ? "pointer-events-none opacity-100" : "pointer-events-none invisible opacity-0"}`} inert={!explore || walking}>
          {explore && ready && <ViewBar ctl={ctl} onStroll={() => stroll()} className="pointer-events-auto bottom-6 left-(--gutter) max-lg:bottom-auto max-lg:top-24" />}
          {desk ? (
            <div ref={panel} data-lenis-prevent className="no-bar pointer-events-auto absolute right-(--gutter) top-1/2 max-h-[calc(100svh-7.5rem)] w-[25rem] -translate-y-[calc(50%-2.4rem)] overflow-y-auto bg-white px-5 pt-5 text-ink sm:px-6 sm:pt-6">
              <PlotPanel p={p} onStand={ready ? () => stroll(p.picked) : undefined}>
                <h2 className="display mb-4 text-[2rem]">{choose}</h2>
              </PlotPanel>
            </div>
          ) : (
            <div className="pointer-events-auto absolute inset-x-4 bottom-4">
              {p.plot ? (
                <PlotCard p={p} onStand={() => stroll(p.picked)} />
              ) : (
                <div className="bg-white p-5 text-ink">
                  <h2 className="display text-[1.6rem]">{choose}</h2>
                  <p className="mt-1">{closed ? `${project.status}. Tap a plot for its size.` : p.asking ? `${p.open.length} plots are outlined. Tap one, and ask if it's open.` : `${p.open.length} plots are open, marked in brass. Tap one.`}</p>
                </div>
              )}
            </div>
          )}
        </div>
        {walking && <Stroll ctl={ctl} p={p} near={near} onStop={stop} />}
      </div>
    </section>
    {!desk && (
      <section aria-labelledby="list-title" className="bg-white px-(--gutter) pt-16">
        <PlotPanel p={p}>
          <h2 id="list-title" className="display mb-4 text-[2rem]">{closed ? "On sale nearby" : p.asking ? "Plots to ask about" : "Every open plot"}</h2>
        </PlotPanel>
      </section>
    )}
    </>
  );
}
