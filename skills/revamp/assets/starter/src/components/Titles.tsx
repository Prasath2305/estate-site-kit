"use client";
import { usePathname } from "next/navigation";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";

/** Section headings rise once, line by line, the first time they come into view. */
export default function Titles() {
  const path = usePathname();
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>("main h2.display").forEach((h) => {
          if (h.closest("#walk") || h.getBoundingClientRect().top < window.innerHeight) return;
          SplitText.create(h, {
            type: "lines",
            mask: "lines",
            linesClass: "ln",
            autoSplit: true,
            onSplit: (s) => gsap.from(s.lines, { yPercent: 130, duration: 1.1, ease: "expo.out", stagger: 0.09, scrollTrigger: { trigger: h, start: "top 86%", once: true } }),
          });
        });
      });
    },
    { dependencies: [path], revertOnUpdate: true },
  );
  return null;
}
