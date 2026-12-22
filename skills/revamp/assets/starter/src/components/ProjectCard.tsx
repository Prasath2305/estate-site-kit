"use client";
import Image from "next/image";
import Link from "next/link";
import { availableCount, priceLabel, type Project } from "@/data/projects";
import { useStore } from "@/lib/store";

export function SaveButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const { saved, toggleSaved } = useStore();
  const on = saved.includes(slug);
  return (
    <button onClick={() => toggleSaved(slug)} aria-pressed={on} aria-label={`Save ${name}`} className={`inline-flex min-h-11 items-center gap-2 text-[0.95rem] ${className}`}>
      <svg viewBox="0 0 24 24" className="size-[18px]" fill={on ? "var(--color-brass)" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden><path d="M6 21V8a6 6 0 0 1 12 0v13Z" /></svg>
      {on ? "Saved" : "Save"}
    </button>
  );
}

export function CompareButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const { compare, toggleCompare } = useStore();
  const on = compare.includes(slug);
  return (
    <button onClick={() => toggleCompare(slug)} aria-pressed={on} aria-label={`Compare ${name}`} className={`inline-flex min-h-11 items-center gap-2 text-[0.95rem] ${className}`}>
      <svg viewBox="0 0 24 24" className="size-[18px]" fill={on ? "var(--color-brass)" : "none"} stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M3 4h7v16H3zM14 4h7v16h-7z" /></svg>
      {on ? "Comparing" : "Compare"}
    </button>
  );
}

export default function ProjectCard({ p, priority = false }: { p: Project; priority?: boolean }) {
  const left = p.status === "Open" ? availableCount(p) : undefined;
  return (
    <article className="group flex flex-col">
      <Link href={`/projects/${p.slug}`} className="relative block overflow-hidden bg-mist">
        <Image
          src={p.images[0]}
          alt={`${p.name}, ${p.stop}`}
          width={900}
          height={675}
          priority={priority}
          sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
          className={`aspect-4/3 w-full object-cover transition-transform duration-700 ease-(--ease-out-strong) group-hover:scale-[1.03] ${p.status === "Open" ? "" : "saturate-50"}`}
        />
        {p.status !== "Open" && <span className="absolute bottom-4 left-4 bg-white px-3 py-1 text-[0.9rem]">{p.status}</span>}
      </Link>
      <h3 className="display mt-5 text-[1.6rem]">
        <Link href={`/projects/${p.slug}`}>{p.name}</Link>
      </h3>
      <p className="mt-1 text-slate">{p.type} in {p.stop}</p>
      <p className="tnum mt-3">{priceLabel(p)}</p>
      {(p.sizes || left !== undefined) && <p className="text-slate">{[p.sizes, left !== undefined && `${left} open`].filter(Boolean).join(", ")}</p>}
      <div className="mt-2 flex gap-7">
        <SaveButton slug={p.slug} name={p.name} />
        <CompareButton slug={p.slug} name={p.name} />
      </div>
    </article>
  );
}
