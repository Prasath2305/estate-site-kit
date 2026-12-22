"use client";
import Image from "next/image";
import Link from "next/link";
import { availableCount, emi, getProject, lakhs, openProjects, priceLabel, rupees, startingPrice, type Project } from "@/data/projects";
import { MAX_COMPARE, useStore } from "@/lib/store";
import VisitButton from "./VisitButton";

const start = (p: Project) => {
  const s = startingPrice(p);
  return s ? lakhs(s) : "Ask";
};
const loan = (p: Project) => {
  const s = startingPrice(p);
  return s ? `about ${rupees(emi(s * 0.75, 9, 15))}` : "Ask";
};
const rows: [string, (p: Project) => React.ReactNode][] = [
  ["Price", (p) => <strong>{priceLabel(p)}</strong>],
  ["Starts at", start],
  ["Loan a month", loan],
  ["Type", (p) => p.type],
  ["Sizes", (p) => p.sizes ?? "Ask"],
  ["On the site", (p) => p.units],
  ["Open today", (p) => (p.status !== "Open" ? p.status : (availableCount(p) ?? "Ask"))],
  ["Where", (p) => p.address],
  ["Approval", (p) => p.approval ?? "Ask for the number"],
  ["Nearby", (p) => (p.nearby ? <ul>{p.nearby.slice(0, 4).map(([a, b]) => <li key={a}>{a}, {b}</li>)}</ul> : "Ask")],
  ["What's there", (p) => <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>],
];

export default function CompareTable() {
  const { compare, toggleCompare } = useStore();
  const list = compare.map(getProject).filter((p): p is Project => !!p);
  const rest = openProjects.filter((p) => !compare.includes(p.slug));
  return (
    <div className="mt-10">
      {list.length === 0 && <p className="mb-5 max-w-[50ch] text-lead">Choose up to {MAX_COMPARE} projects and see price, size and distance in one table.</p>}
      {list.length > 0 && (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison table">
          <table className="w-full min-w-[640px] table-fixed text-left align-top">
            <thead>
              <tr>
                <td className="w-32 lg:w-48" />
                {list.map((p) => (
                  <th key={p.slug} scope="col" className="px-4 pb-6 align-top font-normal">
                    <Image src={p.images[0]} alt="" width={600} height={420} className="aspect-4/3 w-full object-cover" />
                    <Link href={`/projects/${p.slug}`} className="display mt-4 block text-[1.5rem]">{p.name}</Link>
                    <button onClick={() => toggleCompare(p.slug)} aria-label={`Remove ${p.name}`} className="link mt-1">Remove</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, f]) => (
                <tr key={k} className="border-t border-line">
                  <th scope="row" className="py-4 pr-3 align-top font-normal text-slate">{k}</th>
                  {list.map((p) => <td key={p.slug} className="tnum p-4 align-top">{f(p)}</td>)}
                </tr>
              ))}
              <tr>
                <td />
                {list.map((p) => <td key={p.slug} className="p-4">{p.status === "Open" && <VisitButton project={p.slug}>Visit</VisitButton>}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {list.length < MAX_COMPARE && (
        <div className="mt-8">
          <h2 className="display text-d3">Add a project</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {rest.map((p) => (
              <li key={p.slug}><button onClick={() => toggleCompare(p.slug)} className="min-h-11 border border-line px-5 transition-colors hover:border-ink">{p.name}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
