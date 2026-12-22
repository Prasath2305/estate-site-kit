"use client";
import Image from "next/image";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/** A picture that settles slowly inside its frame as you scroll past. */
export default function Drift({ src, alt, sizes, className = "", position = "" }: { src: string; alt: string; sizes: string; className?: string; position?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo("[data-im]", { scale: 1.1, yPercent: -3 }, { scale: 1.02, yPercent: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
      });
    },
    { scope: root },
  );
  return (
    <div ref={root} className={`relative overflow-hidden ${className}`}>
      <div data-im className="absolute inset-0">
        <Image src={src} alt={alt} fill sizes={sizes} quality={85} className={`object-cover ${position}`} />
      </div>
    </div>
  );
}
