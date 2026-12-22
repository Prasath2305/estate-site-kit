"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { lanterns } from "@/data/corridor";
import { stops } from "@/data/projects";
import { brief } from "./words";

type Props = {
  /** Labels hang beside their lanterns on a wide screen. A narrow one gets a row of cards. */
  wide: boolean;
  live: boolean;
  picked: string | null;
  onPick: (slug: string | null) => void;
  /** Called when a project is chosen. Resolves when the page may change. */
  onGo: (slug: string) => Promise<void>;
  /** The engine writes positions straight to these elements on every frame. */
  marks: React.RefObject<(HTMLElement | null)[]>;
};

/** Every project as a link, placed over its lantern in the 3D road. */
export default function Lanterns({ wide, live, picked, onPick, onGo, marks }: Props) {
  const router = useRouter();
  const rail = useRef<HTMLUListElement>(null);
  const byHand = useRef(false);

  // A lantern tapped in the scene brings its card to the middle.
  useEffect(() => {
    const el = rail.current;
    if (wide || !el || !picked || byHand.current) return;
    const card = el.children[lanterns.findIndex((l) => l.p.slug === picked)] as HTMLElement | undefined;
    if (card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.clientWidth) / 2, behavior: "smooth" });
  }, [picked, wide]);

  // With cards, one of them is always in the middle, so its lantern is always the bright one.
  useEffect(() => {
    if (!wide && live && !picked) onPick(lanterns[0].p.slug);
  }, [wide, live, picked, onPick]);

  const slide = () => {
    const el = rail.current!;
    const mid = el.scrollLeft + el.clientWidth / 2;
    const cards = [...el.children] as HTMLElement[];
    const i = cards.reduce((best, c, j) => (Math.abs(c.offsetLeft + c.clientWidth / 2 - mid) < Math.abs(cards[best].offsetLeft + cards[best].clientWidth / 2 - mid) ? j : best), 0);
    if (lanterns[i].p.slug === picked) return;
    byHand.current = true;
    onPick(lanterns[i].p.slug);
    requestAnimationFrame(() => (byHand.current = false));
  };

  const link = (i: number) => {
    const { p } = lanterns[i];
    return {
      href: `/projects/${p.slug}`,
      transitionTypes: ["lantern"],
      onNavigate: (e: { preventDefault: () => void }) => {
        e.preventDefault();
        // So that Back returns to the road, and not to the top of the story.
        window.history.replaceState(null, "", "/#choose");
        onGo(p.slug).then(() => router.push(`/projects/${p.slug}`, { transitionTypes: ["lantern"] }));
      },
      onFocus: () => onPick(p.slug),
    };
  };

  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {stops.map((s, i) => (
          <span key={s} data-mark ref={(el) => void (marks.current[lanterns.length + i] = el)} className="absolute left-0 top-0 whitespace-nowrap text-[0.8rem] text-brass-soft xl:text-[0.9rem]">
            <span className="block translate-y-3 lg:-translate-x-1/2">{s}</span>
          </span>
        ))}
      </div>
      {wide ? (
        <ul aria-label="Every project, from the city end of the road" className="absolute inset-0">
          {lanterns.map(({ p, open }, i) => {
            const b = brief(p), on = picked === p.slug;
            return (
              <li key={p.slug} data-mark ref={(el) => void (marks.current[i] = el)} className={`absolute left-0 top-0 ${on ? "z-10" : ""}`}>
                <Link
                  {...link(i)}
                  onPointerEnter={() => onPick(p.slug)}
                  onPointerLeave={() => onPick(null)}
                  onBlur={() => onPick(null)}
                  className={`relative -ml-4 -mt-4 flex min-h-8 items-center whitespace-nowrap pl-8 pr-2 text-[0.86rem] xl:text-[0.95rem] leading-none [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-night)_90%,transparent)] transition-[color,opacity] duration-300 ${live ? "pointer-events-auto" : "pointer-events-none"} ${on ? "text-white" : open ? "text-white/95" : "text-white/70"}`}
                >
                  {p.name}
                  <span className={`pointer-events-none absolute left-5 top-full block bg-night/90 px-3 pb-2.5 pt-1.5 leading-normal transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`}>
                    {b.where}<span className="sr-only">. </span>
                    <span className="tnum block text-brass-soft">{b.price}{b.walk && ", with a 3D layout to walk"}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul ref={rail} onScroll={slide} aria-label="Every project, from the city end of the road" className={`no-bar absolute inset-x-0 bottom-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[11vw] text-ink ${live ? "pointer-events-auto" : "pointer-events-none"}`}>
          {lanterns.map(({ p }, i) => {
            const b = brief(p);
            return (
              <li key={p.slug} className="w-[78vw] max-w-[22rem] shrink-0 snap-center">
                <Link {...link(i)} className="flex h-full flex-col bg-white p-5">
                  <span className="display text-[1.4rem]">{p.name}</span>
                  <span className="mt-1 text-slate">{b.where}</span>
                  <span className="tnum">{b.price}</span>
                  <span className="link mt-2">{b.walk ? "Walk it in 3D" : "See the project"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
