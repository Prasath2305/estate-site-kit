import type { Metadata } from "next";
import Image from "next/image";
import BookBand from "@/components/BookBand";
import { Shelf } from "@/components/home/Proof";
import { about, awards, people, site } from "@/data/site";

export const metadata: Metadata = { title: `About ${site.short}`, description: about.description };

export default function About() {
  return (
    <>
      {about.hero ? (
        <section className="relative flex min-h-[86svh] items-end overflow-hidden bg-night text-white">
          <Image src={about.hero.img} alt="" fill priority sizes="100vw" className="object-cover" />
          {about.hero.video && <video className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden" src={about.hero.video} poster={about.hero.img} autoPlay muted loop playsInline aria-hidden />}
          <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--color-night)_82%,transparent),color-mix(in_srgb,var(--color-night)_30%,transparent)_60%,color-mix(in_srgb,var(--color-night)_45%,transparent))]" />
          <div className="wrap relative pb-[9svh] pt-40">
            <h1 className="display max-w-[16ch] text-d1">{about.title}</h1>
          </div>
        </section>
      ) : (
        <section className="wrap pt-36 lg:pt-48">
          <h1 className="display max-w-[16ch] text-d1">{about.title}</h1>
        </section>
      )}
      <section className="wrap grid gap-x-[8vw] gap-y-16 py-24 lg:grid-cols-2 lg:py-40">
        <p className="display max-w-[30ch] text-d3 leading-[1.4]! [text-wrap:pretty]!">
          {about.mission}
        </p>
        {about.years.length > 0 && <ol className="border-t border-line">
          {about.years.map(([y, t]) => (
            <li key={y} className="grid grid-cols-[5.5rem_1fr] border-b border-line py-4"><span className="tnum text-brass-deep">{y}</span><span>{t}</span></li>
          ))}
        </ol>}
      </section>
      {people.length > 0 && <section id="people" aria-labelledby="people-title" className="bg-mist py-24 lg:py-40">
        <div className="wrap">
          <h2 id="people-title" className="display text-d2">Who runs it</h2>
          <ul className="mt-12 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {people.map((p) => (
              <li key={p.name}>
                <div className="overflow-hidden bg-white"><Image src={p.img} alt={p.name} width={900} height={1100} sizes="(min-width:1024px) 33vw, 100vw" className="aspect-4/5 w-full object-cover object-top" /></div>
                <h3 className="display mt-5 text-[1.6rem]">{p.name}</h3>
                <p className="text-brass-deep">{p.role}</p>
                <p className="mt-1 max-w-[40ch] text-slate">{p.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>}
      {awards.length > 0 && <section id="awards" aria-labelledby="awards-title" className="overflow-hidden bg-white py-24 lg:py-40">
        <div className="wrap"><h2 id="awards-title" className="display text-d2">Awards</h2></div>
        <div className="mt-12"><Shelf /></div>
      </section>}
      {about.life.length > 0 && <section id="life" aria-labelledby="life-title" className="wrap pb-24 lg:pb-36">
        <h2 id="life-title" className="display text-d2">Off site</h2>
        <ul className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {about.life.map((l) => (
            <li key={l.img}>
              <Image src={l.img} alt={l.caption} width={1000} height={750} sizes="(min-width:1024px) 33vw, 100vw" className="aspect-4/3 w-full object-cover" />
              <p className="mt-3 text-slate">{l.caption}</p>
            </li>
          ))}
        </ul>
      </section>}
      <BookBand />
    </>
  );
}
