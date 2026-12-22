"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { priceLabel, projects } from "@/data/projects";
import { journal } from "@/data/journal";
import { useStore } from "@/lib/store";

type Hit = { href: string; title: string; sub: string; img: string };
const all: (Hit & { hay: string })[] = [
  ...projects.map((p) => ({
    href: `/projects/${p.slug}`,
    title: p.name,
    sub: `${p.stop}, ${p.status === "Open" ? priceLabel(p) : p.status.toLowerCase()}`,
    img: p.images[0],
    hay: [p.name, p.stop, p.address, p.type, p.units, p.status, ...p.features, ...(p.nearby ?? []).map((n) => n[0])].join(" ").toLowerCase(),
  })),
  ...journal.map((j) => ({ href: `/journal/${j.slug}`, title: j.title, sub: "Journal", img: j.image, hay: `${j.title} ${j.category} ${j.summary}`.toLowerCase() })),
];

export default function SearchDialog() {
  const { searching, setSearching } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [setSearching]);
  useEffect(() => {
    const d = ref.current;
    if (searching && !d?.open) d?.showModal();
    if (!searching && d?.open) d.close();
  }, [searching]);

  const hits = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((h) => words.every((w) => h.hay.includes(w))).slice(0, 7);
  }, [q]);
  const go = (h?: Hit) => {
    if (!h) return;
    setSearching(false);
    setQ("");
    router.push(h.href);
  };

  return (
    <dialog ref={ref} onClose={() => setSearching(false)} onClick={(e) => e.target === e.currentTarget && setSearching(false)} aria-label="Search" className="mt-[10vh]! w-[min(94vw,42rem)]">
      <div className="bg-white text-ink">
        <input
          autoFocus
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, hits.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
            if (e.key === "Enter") go(hits[at]);
          }}
          role="combobox"
          aria-expanded="true"
          aria-controls="search-hits"
          aria-activedescendant={hits[at] ? `hit-${at}` : undefined}
          aria-label="Search projects and journal"
          placeholder="A place, a project, or 2 BHK"
          className="w-full px-6 pb-4 pt-5 text-[1.35rem] outline-none! [box-shadow:none]! placeholder:text-[#6b7090]"
        />
        <div className="h-px bg-line" />
        <ul id="search-hits" role="listbox" aria-label="Results" data-lenis-prevent className="max-h-[56vh] overflow-y-auto p-2">
          {hits.map((h, i) => (
            <li key={h.href} id={`hit-${i}`} role="option" aria-selected={i === at}>
              <button onClick={() => go(h)} onMouseMove={() => setAt(i)} tabIndex={-1} className={`flex w-full items-center gap-4 p-3 text-left ${i === at ? "bg-mist" : ""}`}>
                <Image src={h.img} alt="" width={84} height={60} className="h-[60px] w-[84px] object-cover" />
                <span>
                  <span className="block display text-[1.15rem]">{h.title}</span>
                  <span className="text-slate">{h.sub}</span>
                </span>
              </button>
            </li>
          ))}
          {!hits.length && <li className="p-5">Nothing matches &ldquo;{q}&rdquo;. Try a place name, or &ldquo;plots&rdquo;, &ldquo;villa&rdquo; or &ldquo;2 BHK&rdquo;.</li>}
        </ul>
      </div>
    </dialog>
  );
}
