"use client";
import Link from "next/link";
import { emi, lakhs, priceLabel, rupees } from "@/data/projects";
import { bare } from "@/data/parts";
import { site, waLink } from "@/data/site";
import { useStore } from "@/lib/store";
import { doubtful, FACINGS, plotName, standing, type Plots } from "./usePlots";

/** What there is to know about one plot, and what to do about it. */
export function PlotCard({ p, onStand }: { p: Plots; onStand?: () => void }) {
  const { askVisit } = useStore();
  const { plot, project, rate, slug } = p;
  if (!plot) return null;
  const name = plotName(plot.n);
  const size = `${plot.size.toLocaleString("en-IN")} sq ft, facing ${plot.facing.toLowerCase()}`;
  const ask = waLink(`Hello ${site.short}, is ${name.toLowerCase()} at ${project.name} (${plot.size} sq ft, ${plot.facing} facing) still open? Please send me the price sheet.`);
  const forSale = p.open.includes(plot);
  return (
    <div className="bg-white p-5 text-ink sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <p className="display text-[1.6rem]">{name}</p>
        <button type="button" className="link -my-2 py-2 text-slate" onClick={() => p.setPicked(null)}>Close</button>
      </div>
      {forSale ? (
        <>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-0.5">
            <dt className="text-slate">Size</dt><dd className="tnum">{size}</dd>
            <dt className="text-slate">Price</dt><dd className="tnum">{p.priced ? rupees(plot.size * rate) : "On request"}</dd>
            {p.priced && <><dt className="text-slate">Loan</dt><dd className="tnum">about {rupees(emi(plot.size * rate * 0.75, 9, 15))} a month</dd></>}
          </dl>
          {doubtful(plot) && <p className="mt-2 border-l border-brass pl-3 leading-snug">The plan and the list of sizes differ for this plot. Have the size confirmed before you go by it.</p>}
          <p className="mt-2 text-[0.9rem] leading-snug text-slate">
            {p.asking && "This site doesn't have today's status for this plot, so ask if it's still open. "}{p.priced && "Price is size times the listed rate. Loan is 75% of that at 9% over 15 years."}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {p.asking ? (
              <a className="btn btn-ink px-3!" target="_blank" rel="noopener" href={ask}>Ask if it&rsquo;s open</a>
            ) : (
              <button type="button" onClick={() => askVisit({ project: slug, plot: plot.n })} className="btn btn-ink px-3!">Visit this plot</button>
            )}
            {onStand ? (
              <button type="button" onClick={onStand} className="btn btn-line px-3!">Stand here</button>
            ) : null}
            {p.asking ? (
              <button type="button" onClick={() => askVisit({ project: slug, plot: plot.n })} className={onStand ? "link col-span-2 py-2 text-center" : "btn btn-line px-3!"}>Book a site visit</button>
            ) : (
              <a className={onStand ? "link col-span-2 py-2 text-center" : "btn btn-line px-3!"} target="_blank" rel="noopener" href={ask}>Ask for the price sheet</a>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="tnum mt-2">
            {size}.{" "}
            {p.closed ? `${project.name} is ${project.status.toLowerCase()}.` : plot.status === "ask" ? `It's ${standing(plot, p.closed)}. Ask for its status today.` : `This one is ${plot.status}. Plots marked in brass are still for sale.`}
          </p>
          {onStand && <button type="button" onClick={onStand} className="btn btn-line mt-4">Stand here</button>}
        </>
      )}
    </div>
  );
}

/** Where to look instead, once everything here has gone. */
function Elsewhere({ p }: { p: Plots }) {
  return (
    <div className="mb-5">
      <p>{p.project.status === "Sold out" ? `All ${p.layout.plots.length} plots are sold.` : "This project is completed, and nothing here is on sale."} Plots you can still buy, nearest first:</p>
      <ul className="mt-3 border-t border-line">
        {p.nearby.map((x) => (
          <li key={x.slug} className="border-b border-line">
            <Link href={`/projects/${x.slug}`} className="group flex items-baseline justify-between gap-4 py-2.5">
              <span><span className="link">{x.name}</span><span className="block text-[0.92rem] text-slate">{x.stop}</span></span>
              <span className="tnum shrink-0 text-[0.95rem]">{priceLabel(x)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Choice({ legend, options, value, onPick }: { legend: string; options: { id: string; name: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <fieldset className="mb-2">
      <legend className="text-slate">{legend}</legend>
      <div className="flex flex-wrap gap-x-5">
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onPick(o.id)} className="min-h-10 border-b border-transparent text-slate transition-colors hover:text-ink aria-pressed:border-brass aria-pressed:text-ink">
            {o.name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function PlotPanel({ p, onStand, children }: { p: Plots; onStand?: () => void; children?: React.ReactNode }) {
  const { lo, hi, budget, shown, closed, asking } = p;
  const count = (s: string) => p.layout.plots.filter((x) => x.status === s).length;
  const seen = (...s: string[]) => p.layout.plots.filter((x) => s.includes(x.seen ?? "")).length;
  const many = shown.length === 1 ? "plot" : "plots";
  return (
    <>
      {children}
      {closed && <Elsewhere p={p} />}
      {!closed && !asking && (
        <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-slate">
          <li className="flex items-center gap-2"><i className="size-3 bg-[#d8b877]" /> Open, {p.open.length}</li>
          <li className="flex items-center gap-2"><i className="size-3 bg-[#a98662]" /> Booked, {count("booked")}</li>
          <li className="flex items-center gap-2"><i className="size-3 border border-haze bg-white" /> Sold, {count("sold")}</li>
        </ul>
      )}
      {asking && (
        <p className="mb-4 text-slate">
          The printed plan has {p.layout.plots.length} plots and marks {seen("registered")} registered and {seen("booked")} booked. The {p.open.length} others are outlined here. The plan isn&rsquo;t dated, so ask which are open today.
        </p>
      )}
      {p.parts.length > 0 && <Choice legend="Part of the layout" options={[{ id: "", name: "All" }, ...p.parts]} value={p.part} onPick={p.setPart} />}
      <Choice legend="Facing" options={FACINGS.map((f) => ({ id: f, name: f }))} value={p.facing} onPick={p.setFacing} />
      {!closed && p.priced && (
        <label className="block">
          <span className="flex justify-between"><span className="text-slate">Plot price up to</span><output className="tnum">{lakhs(budget)}</output></span>
          <input type="range" className="slider" min={lo} max={hi} step={50000} value={budget} style={{ "--v": `${((budget - lo) / (hi - lo)) * 100}%` } as React.CSSProperties} onChange={(e) => p.setCap(+e.target.value)} aria-valuetext={lakhs(budget)} />
        </label>
      )}
      <p className="mb-3 mt-1" aria-live="polite">
        {closed
          ? `${shown.length} ${many}. Pick one to see its size.`
          : shown.length
            ? `${shown.length} ${asking ? `${many} to ask about` : `open ${many}`}. Pick one${onStand ? " to see a house on it" : ""}.`
            : `No ${asking ? "" : "open "}plot fits. Change ${p.priced ? "the price or " : ""}the facing.`}
      </p>
      <div className={`flex flex-wrap gap-1.5 ${shown.length > 60 ? "no-bar max-h-64 overflow-y-auto" : ""}`} {...(shown.length > 60 ? { tabIndex: 0, role: "group", "aria-label": "Plots" } : {})}>
        {shown.map((x) => (
          <button key={x.n} type="button" onClick={() => p.setPicked(x.n === p.picked ? null : x.n)} aria-pressed={x.n === p.picked} aria-label={`${plotName(x.n)}, ${x.size} square feet, facing ${x.facing}`} className="plot text-[0.95rem]">
            {p.part ? bare(x.n) : x.n}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="-mx-5 mt-4 border-t border-line sm:-mx-6">
        <PlotCard p={p} onStand={onStand} />
      </div>
    </>
  );
}
