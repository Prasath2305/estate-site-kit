"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { awards, reviews, story } from "@/data/site";
import { DESKTOP, gsap, useGSAP } from "@/lib/gsap";
import VideoDialog from "@/components/VideoDialog";

export function Shelf() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(DESKTOP, () => {
        const row = root.current!.querySelector<HTMLElement>("[data-row]")!;
        gsap.fromTo(row, { x: 0 }, { x: () => -(row.scrollWidth - root.current!.clientWidth), ease: "none", scrollTrigger: { trigger: root.current, start: "top 85%", end: "bottom 10%", scrub: 0.6, invalidateOnRefresh: true } });
      });
    },
    { scope: root },
  );
  return (
    <div ref={root} className="no-bar relative overflow-x-auto lg:motion-safe:overflow-hidden" tabIndex={0} role="region" aria-label="Awards shelf">
      <ul data-row className="flex w-max gap-16 px-(--gutter) lg:gap-28">
        {awards.map((a) => (
          <li key={a.img} className="flex flex-col">
            <div className="flex h-[200px] items-end justify-center lg:h-[260px]">
              <Image src={a.img} alt={`${a.title}, ${a.by}`} width={a.w} height={a.h} className="max-h-full w-auto drop-shadow-[0_8px_16px_color-mix(in_srgb,var(--color-ink)_16%,transparent)]" style={{ height: a.h * 0.65 }} />
            </div>
            <div className="-mx-8 h-px bg-brass lg:-mx-14" />
            <p className="mt-5 max-w-[15rem] leading-snug">{a.title}</p>
            <p className="mt-1 max-w-[15rem] text-[0.95rem] leading-snug text-slate">{a.by}{a.year && `, ${a.year}`}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Proof() {
  const [play, setPlay] = useState(false);
  // Nothing to show means no section, not a made-up one.
  if (!awards.length && !reviews.length && !story) return null;
  return (
    <section id="customers" aria-labelledby="proof-title" className="overflow-hidden bg-white py-24 lg:py-40">
      <div className="wrap">
        <h2 id="proof-title" className="display max-w-[20ch] text-d2">{awards.length ? "Awards, and what buyers say" : "What buyers say"}</h2>
      </div>
      {awards.length > 0 && <div className="mt-12 lg:mt-16"><Shelf /></div>}
      {(story || reviews.length > 0) && <div className={`wrap mt-20 grid items-center gap-x-[7vw] gap-y-14 lg:mt-32 ${story ? "lg:grid-cols-[1.1fr_1fr]" : ""}`}>
        {story && <button type="button" onClick={() => setPlay(true)} className="group relative block w-full overflow-hidden text-left" aria-label="Play a customer's story">
          <Image src={story.poster} alt={story.alt} width={848} height={480} sizes="(min-width:1024px) 50vw, 100vw" className="w-full transition-transform duration-700 ease-(--ease-out-strong) group-hover:scale-[1.03]" />
          <span className="btn btn-light absolute bottom-6 left-6">
            <svg viewBox="0 0 16 16" className="size-3" fill="currentColor" aria-hidden><path d="M3 1.5v13l11-6.5z" /></svg>
            {story.label}
          </span>
        </button>}
        <div className={`grid gap-12 ${story ? "" : "lg:grid-cols-2"}`}>
          {reviews.map((r) => (
            <figure key={r.name}>
              <blockquote className="display text-[clamp(1.3rem,1.65vw,1.75rem)] leading-[1.4]! [text-wrap:pretty]!">&ldquo;{r.text}&rdquo;</blockquote>
              <figcaption className="mt-4 text-slate">{r.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>}
      {story && <VideoDialog open={play} onClose={() => setPlay(false)} src={story.video} poster={story.poster} label={story.label} />}
    </section>
  );
}
