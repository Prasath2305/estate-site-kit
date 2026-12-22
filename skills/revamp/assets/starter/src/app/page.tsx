import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import Making from "@/components/home/Making";
import Next from "@/components/home/Next";
import Budget from "@/components/home/Budget";
import Proof from "@/components/home/Proof";
import BookBand from "@/components/BookBand";
import { journal } from "@/data/journal";

export default function Home() {
  return (
    <ViewTransition exit={{ lantern: "lantern", default: "none" }} default="none">
      <div>
      <Making />
      <Next />
      <Budget />
      <Proof />
      {journal.length > 0 && <section aria-labelledby="journal-title" className="bg-white py-24 lg:py-40">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="journal-title" className="display text-d2">Read before you buy</h2>
            <Link href="/journal" className="link">All articles</Link>
          </div>
          <div className="mt-12 grid gap-x-[6vw] gap-y-12 lg:grid-cols-[1.4fr_1fr]">
            {journal.slice(0, 1).map((j) => (
              <Link key={j.slug} href={`/journal/${j.slug}`} className="group block">
                <Image src={j.image} alt="" width={1376} height={768} sizes="(min-width:1024px) 58vw, 100vw" className="w-full" />
                <h3 className="display mt-6 text-d3">{j.title}</h3>
                <p className="mt-2 max-w-[60ch] text-slate">{j.summary}</p>
              </Link>
            ))}
            <ul className="grid content-start gap-8 border-line [&>li+li]:border-t [&>li+li]:border-line [&>li+li]:pt-8">
              {journal.slice(1, 4).map((j) => (
                <li key={j.slug}>
                  <Link href={`/journal/${j.slug}`} className="group grid grid-cols-[132px_1fr] items-center gap-6">
                    <Image src={j.image} alt="" width={264} height={176} className="h-24 w-full object-cover" />
                    <h3 className="display text-[1.3rem] leading-snug!">{j.title}</h3>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>}
      <BookBand />
      </div>
    </ViewTransition>
  );
}
