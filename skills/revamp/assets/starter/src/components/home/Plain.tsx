import Image from "next/image";
import Link from "next/link";
import { projects, stops } from "@/data/projects";
import { brief, example, opening, road, scenes } from "./words";

/** The same story in stills and a list, for anyone with motion turned down or without WebGL. */
export default function Plain({ className = "" }: { className?: string }) {
  return (
    <div className={`text-white ${className}`}>
      <div className="wrap pb-16 pt-40">
        <h1 className="display max-w-[15ch] text-d1">{opening.title}</h1>
        <p className="mt-6 max-w-[50ch] text-lead">{opening.text}</p>
        <a href="#every-project" className="btn btn-light mt-8">{opening.all}</a>
      </div>
      <ol className="wrap grid gap-x-10 gap-y-14 pb-6 md:grid-cols-2">
        {scenes.map((s) => (
          <li key={s.title}>
            <Image src={`/img/home/${s.still}.jpg`} alt={s.alt} width={1440} height={900} sizes="(min-width:768px) 45vw, 100vw" className="w-full" />
            <h2 className="display mt-6 text-d3">{s.title}</h2>
            <p className="mt-2 max-w-[52ch] text-haze">{s.text}</p>
          </li>
        ))}
      </ol>
      <p className="wrap text-[0.95rem] text-haze">{example}</p>
      <div id="every-project" className="wrap pb-24 pt-24">
        <h2 className="display max-w-[16ch] text-d2">{road.title}</h2>
        <p className="mt-5 max-w-[50ch] text-lead text-haze">{road.plain}</p>
        <ol className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {stops.map((s) => {
            const here = projects.filter((p) => p.stop === s).sort((a, b) => +(b.status === "Open") - +(a.status === "Open"));
            if (!here.length) return null;
            return (
              <li key={s} className="border-t border-white/25 pt-4">
                <h3 className="display text-[1.4rem] text-brass-soft">{s}</h3>
                <ul className="mt-3 space-y-3">
                  {here.map((p) => {
                    const b = brief(p);
                    return (
                      <li key={p.slug} className="leading-snug">
                        <Link href={`/projects/${p.slug}`} className="link inline-block py-1">{p.name}</Link>
                        <span className="tnum block text-haze">{p.type}. {b.price}</span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
