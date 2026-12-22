"use client";
import Image from "next/image";
import { useRef } from "react";
import { priceLabel, type Project } from "@/data/projects";
import { site, waLink } from "@/data/site";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";
import { CompareButton, SaveButton } from "./ProjectCard";
import VisitButton from "./VisitButton";

/** Price, sizes and place, with everything a visitor can do next. */
export function ProjectFacts({ p, light = false }: { p: Project; light?: boolean }) {
  const open = p.status === "Open";
  return (
    <>
      <dl className={`flex flex-wrap gap-x-12 gap-y-4 [&_dt]:text-[0.92rem] ${light ? "[&_dt]:text-white/75" : "[&_dt]:text-slate"}`}>
        <div><dt>{open ? "Price" : "Status"}</dt><dd className="tnum">{open ? priceLabel(p) : p.status}</dd></div>
        {p.sizes && <div><dt>Sizes</dt><dd className="tnum">{p.sizes}</dd></div>}
        <div><dt>On this site</dt><dd>{p.units}</dd></div>
        <div><dt>Where</dt><dd>{p.address}</dd></div>
      </dl>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {open ? (
          <VisitButton project={p.slug} className={`btn ${light ? "btn-light" : "btn-ink"}`} />
        ) : (
          <a className={`btn ${light ? "btn-light" : "btn-ink"}`} target="_blank" rel="noopener" href={waLink(`Hello ${site.short}, ${p.name} is ${p.status.toLowerCase()}. What do you have on sale like it?`)}>Ask for something similar</a>
        )}
        {p.brochure && <a href={p.brochure} download className="btn btn-line">Download brochure</a>}
        <SaveButton slug={p.slug} name={p.name} />
        <CompareButton slug={p.slug} name={p.name} />
      </div>
    </>
  );
}

export default function ProjectHero({ p }: { p: Project }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const s = SplitText.create(root.current!.querySelector("h1")!, { type: "lines", mask: "lines", linesClass: "ln" });
        gsap.from(s.lines, { yPercent: 130, duration: 1, ease: "expo.out", stagger: 0.08 });
        gsap.to("[data-pic]", { yPercent: 14, scale: 1.08, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
      });
    },
    { scope: root },
  );
  return (
    <section ref={root} className="relative flex min-h-svh items-end overflow-hidden bg-night text-white">
      <div data-pic className="absolute inset-0">
        <Image src={p.images[0]} alt={`${p.name}, ${p.stop}`} fill priority quality={85} sizes="100vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--color-night)_86%,transparent),color-mix(in_srgb,var(--color-night)_62%,transparent)_42%,color-mix(in_srgb,var(--color-night)_5%,transparent)_72%,color-mix(in_srgb,var(--color-night)_40%,transparent))]" />
      <div className="wrap relative pb-[7svh] pt-40">
        <h1 className="display max-w-[16ch] text-d1">{p.name}</h1>
        <p className="mt-4 max-w-[48ch] text-lead">{p.line}</p>
        <div className="mt-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-7 border-t border-white/25 pt-7">
          <ProjectFacts p={p} light />
        </div>
      </div>
    </section>
  );
}
