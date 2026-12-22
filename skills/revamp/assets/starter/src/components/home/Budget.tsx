"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { lakhs, openProjects, principalFor, rupees, startingPrice } from "@/data/projects";
import { site } from "@/data/site";

const priced = openProjects
  .map((p) => ({ p, price: startingPrice(p) }))
  .filter((x): x is { p: (typeof openProjects)[number]; price: number } => !!x.price)
  .sort((a, b) => a.price - b.price);

function Slider({ label, value, min, max, step, show, set }: { label: string; value: number; min: number; max: number; step: number; show: string; set: (n: number) => void }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-slate">{label}</span>
        <output className="tnum text-[1.15rem]">{show}</output>
      </span>
      <input type="range" className="slider" min={min} max={max} step={step} value={value} aria-valuetext={show} style={{ "--v": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} onChange={(e) => set(+e.target.value)} />
    </label>
  );
}

export default function Budget() {
  const [monthly, setMonthly] = useState(20000);
  const [saved, setSaved] = useState(800000);
  const [rate, setRate] = useState(9);
  const [years, setYears] = useState(20);
  const loan = useMemo(() => principalFor(monthly, rate, years), [monthly, rate, years]);
  const total = loan + saved;
  const within = priced.filter((x) => x.price <= total).length;
  const nextUp = priced[within];
  // With no posted prices there is nothing to work out.
  if (!priced.length) return null;

  return (
    <section id="budget" aria-labelledby="budget-title" className="bg-mist py-24 lg:py-40">
      <div className="wrap grid gap-x-[8vw] gap-y-14 lg:grid-cols-[0.8fr_1fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="budget-title" className="display max-w-[14ch] text-d2">What your monthly budget buys</h2>
          <div className="mt-10 grid gap-4">
            <Slider label="You can pay each month" value={monthly} min={8000} max={80000} step={1000} show={rupees(monthly)} set={setMonthly} />
            <Slider label="You have saved" value={saved} min={0} max={4000000} step={50000} show={saved ? lakhs(saved) : "Nothing yet"} set={setSaved} />
            <div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
              <Slider label="Interest" value={rate} min={7} max={12} step={0.1} show={`${rate.toFixed(1)}%`} set={setRate} />
              <Slider label="Years" value={years} min={5} max={30} step={1} show={`${years}`} set={setYears} />
            </div>
          </div>
          <p className="mt-6 text-lead" aria-live="polite">
            About <strong className="tnum">{lakhs(total)}</strong> in all, which covers the starting price of{" "}
            <strong>{within} of {priced.length}</strong> projects on sale.
            {nextUp && <> {nextUp.p.name} is {lakhs(nextUp.price - total)} away.</>}
          </p>
          <p className="mt-4 max-w-[58ch] text-[0.95rem] text-slate">
            An estimate, not a loan offer. Stamp duty and registration are extra, and banks lend a smaller share on bare land than on a finished flat. {site.banks.length > 0 && `${site.short} works with ${site.banks.slice(0, 4).join(", ")}${site.banks.length > 4 ? " and others" : ""}.`}
          </p>
        </div>
        <ul className="content-start border-t border-line">
          {priced.map(({ p, price }) => {
            const ok = price <= total;
            return (
              <li key={p.slug} className="border-b border-line">
                <Link href={`/projects/${p.slug}`} className="group grid grid-cols-[96px_1fr] items-center gap-x-6 py-4 sm:grid-cols-[124px_1fr_auto]">
                  <span className="block overflow-hidden">
                    <Image src={p.images[0]} alt="" width={264} height={176} className={`aspect-3/2 w-full object-cover transition-[filter,opacity,scale] duration-700 group-hover:scale-105 ${ok ? "" : "opacity-45 grayscale"}`} />
                  </span>
                  <span className={`transition-colors duration-500 ${ok ? "" : "text-slate"}`}>
                    <span className="display block text-[1.35rem]">{p.name}</span>
                    <span className="block text-slate">{p.type} in {p.stop}</span>
                  </span>
                  <span className={`tnum flex items-center gap-3 transition-colors duration-500 max-sm:col-start-2 ${ok ? "" : "text-slate"}`}>
                    <i aria-hidden className={`size-[7px] bg-brass transition-transform duration-500 ${ok ? "" : "scale-0"}`} />
                    <span><span className="sr-only">{ok ? "Within your budget, " : "Above your budget, "}</span>from {lakhs(price)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
