"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getProject } from "@/data/projects";
import { MAX_COMPARE, useStore } from "@/lib/store";

export default function CompareTray() {
  const { compare, toggleCompare, clearCompare } = useStore();
  const path = usePathname();
  if (!compare.length || path === "/compare") return null;
  return (
    <aside aria-label="Projects to compare" className="fixed inset-x-0 bottom-0 z-40 bg-night text-white">
      <div className="wrap flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
        <ul className="flex flex-1 flex-wrap gap-2">
          {compare.map((s) => (
            <li key={s} className="flex items-center gap-1 border border-white/25 pl-4">
              {getProject(s)?.name}
              <button onClick={() => toggleCompare(s)} aria-label={`Remove ${getProject(s)?.name}`} className="grid size-10 place-items-center text-xl hover:bg-white/15">×</button>
            </li>
          ))}
          {compare.length === 1 && <li className="self-center text-haze">Add up to {MAX_COMPARE - 1} more</li>}
        </ul>
        <button onClick={clearCompare} className="link">Clear</button>
        <Link href="/compare" className="btn btn-light min-h-11!">Compare {compare.length}</Link>
      </div>
    </aside>
  );
}
