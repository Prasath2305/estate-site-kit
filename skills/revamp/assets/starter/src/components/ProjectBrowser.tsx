"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { lakhs, projects, startingPrice, stops, type ProjectType } from "@/data/projects";
import { useStore } from "@/lib/store";
import ProjectCard from "./ProjectCard";

const types: ProjectType[] = ["Plots", "Apartments", "Villas"];
const CAPS = [3000000, 4000000, 5000000];
const sel = "field";

export default function ProjectBrowser() {
  const params = useSearchParams();
  const router = useRouter();
  const { saved } = useStore();
  const onlySaved = params.get("saved") === "1";
  const [type, setType] = useState("");
  const [stop, setStop] = useState("");
  const [cap, setCap] = useState(0);
  const [all, setAll] = useState(false);
  const [sort, setSort] = useState("rank");

  const list = useMemo(() => {
    const l = projects.filter(
      (p) =>
        (onlySaved ? saved.includes(p.slug) : all || p.status === "Open") &&
        (!type || p.type === type) &&
        (!stop || p.stop === stop) &&
        (!cap || (startingPrice(p) ?? Infinity) <= cap),
    );
    const price = (p: (typeof l)[number]) => startingPrice(p) ?? 1e12;
    if (sort === "low") return [...l].sort((a, b) => price(a) - price(b));
    if (sort === "near") return [...l].sort((a, b) => stops.indexOf(a.stop) - stops.indexOf(b.stop));
    return l;
  }, [type, stop, cap, all, sort, onlySaved, saved]);

  const reset = () => {
    setType("");
    setStop("");
    setCap(0);
    setAll(true);
    if (onlySaved) router.replace("/projects", { scroll: false });
  };
  const places = stops.filter((s) => projects.some((p) => p.stop === s));

  return (
    <>
      <div className="grid grid-cols-2 items-end gap-x-10 gap-y-6 md:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <label>
          <span className="block text-[0.95rem] text-slate">Type</span>
          <select className={sel} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Any type</option>
            {types.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>
          <span className="block text-[0.95rem] text-slate">Place</span>
          <select className={sel} value={stop} onChange={(e) => setStop(e.target.value)}>
            <option value="">Anywhere</option>
            {places.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>
          <span className="block text-[0.95rem] text-slate">Starting price</span>
          <select className={sel} value={cap} onChange={(e) => setCap(+e.target.value)}>
            <option value={0}>Any price</option>
            {CAPS.map((c) => <option key={c} value={c}>Under {lakhs(c)}</option>)}
          </select>
        </label>
        <label>
          <span className="block text-[0.95rem] text-slate">Sort by</span>
          <select className={sel} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="rank">Featured</option>
            <option value="low">Lowest price</option>
            <option value="near">Nearest the city</option>
          </select>
        </label>
        <label className="flex min-h-12 cursor-pointer items-center gap-2.5 max-lg:col-span-2 md:max-lg:col-span-1">
          <input type="checkbox" className="size-4 accent-ink" checked={all || onlySaved} disabled={onlySaved} onChange={(e) => setAll(e.target.checked)} />
          Show finished projects
        </label>
      </div>
      <p className="mb-8 mt-12 flex flex-wrap items-center gap-x-5 text-slate" aria-live="polite">
        {onlySaved ? "Your saved projects" : `${list.length} ${list.length === 1 ? "project" : "projects"}`}
        {onlySaved && <button className="link" onClick={reset}>Show everything</button>}
      </p>
      {list.length ? (
        <ul className="grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => <li key={p.slug}><ProjectCard p={p} priority={i < 3} /></li>)}
        </ul>
      ) : (
        <div className="bg-mist p-10">
          <p className="display text-d3">{onlySaved ? "You haven't saved a project yet." : "Nothing fits all of that."}</p>
          <p className="mt-1">{onlySaved ? "Tap Save on any project and it will wait for you here." : "Try a higher price or a different place."}</p>
          <button className="btn btn-ink mt-5" onClick={reset}>Show all {projects.length} projects</button>
        </div>
      )}
    </>
  );
}
