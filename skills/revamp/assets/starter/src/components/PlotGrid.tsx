"use client";
import { useState } from "react";
import { rupees, type Plot, type Project } from "@/data/projects";
import { site, waLink } from "@/data/site";
import { useStore } from "@/lib/store";

const look = {
  available: "border border-brass bg-brass-soft/50 hover:bg-brass-soft",
  booked: "bg-[#e3e5ec] text-slate",
  sold: "border border-line bg-white text-[#767a94]",
  ask: "border border-line bg-white",
};

/** For layouts without a traced plan: every plot in number order, with its record. */
export default function PlotGrid({ project, plots }: { project: Project; plots: Plot[] }) {
  const { askVisit } = useStore();
  const [picked, setPicked] = useState<Plot | null>(() => plots.find((p) => p.status === "available") ?? null);
  const open = plots.filter((p) => p.status === "available");
  return (
    <section id="plots" aria-labelledby="grid-title" className="bg-mist py-24 lg:py-36">
      <div className="wrap grid gap-x-[5vw] gap-y-10 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <h2 id="grid-title" className="display text-d2">{open.length === 1 ? "One plot left" : `${open.length} plots left`} of {plots.length}</h2>
          <ul className="mt-5 flex flex-wrap gap-x-6 text-slate">
            <li className="flex items-center gap-2"><i className="size-3 border border-brass bg-brass-soft" /> Open</li>
            <li className="flex items-center gap-2"><i className="size-3 bg-[#d3d6e0]" /> Booked</li>
            <li className="flex items-center gap-2"><i className="size-3 border border-line bg-white" /> Sold</li>
          </ul>
          <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(3.6rem,1fr))] gap-1.5">
            {plots.map((p) => (
              <li key={p.n}>
                <button
                  type="button"
                  onClick={() => setPicked(p)}
                  aria-pressed={picked?.n === p.n}
                  aria-label={`Plot ${p.n}, ${p.size} square feet, facing ${p.facing}, ${p.status === "available" ? "open" : p.status}`}
                  className={`tnum h-11 w-full text-[0.92rem] transition-colors aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white ${look[p.status]}`}
                >
                  {p.n.replace("P-II-", "II-").replace("P-I-", "I-")}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-slate">Shown in number order, not as they lie on the ground. Ask for the approved layout plan to see positions.</p>
        </div>
        <div aria-live="polite" className="lg:sticky lg:top-28 lg:self-start">
          {picked && (
            <div className="corners bg-white p-8">
              <i /><i /><i /><i />
              <p className="text-[1.5rem] leading-tight">Plot {picked.n}</p>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
                <dt className="text-slate">Status</dt>
                <dd>{picked.status === "available" ? "Open" : picked.status === "sold" ? "Sold" : "Booked"}</dd>
                <dt className="text-slate">Size</dt>
                <dd className="tnum">{picked.size.toLocaleString("en-IN")} sq ft</dd>
                <dt className="text-slate">Facing</dt>
                <dd>{picked.facing}</dd>
                {picked.status === "available" && project.rate && (
                  <>
                    <dt className="text-slate">Price</dt>
                    <dd className="tnum">{rupees(picked.size * project.rate)}</dd>
                  </>
                )}
              </dl>
              {picked.status === "available" ? (
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => askVisit({ project: project.slug, plot: picked.n })} className="btn btn-ink">Visit this plot</button>
                  <a className="btn btn-line" target="_blank" rel="noopener" href={waLink(`Hello ${site.short}, is plot ${picked.n} at ${project.name} (${picked.size} sq ft, ${picked.facing} facing) still open? Please send me the price sheet.`)}>Ask for price</a>
                </div>
              ) : (
                <p className="mt-4">Pick a brass plot to see its price.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
