import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { journal } from "@/data/journal";
import { site } from "@/data/site";

export const metadata: Metadata = { title: "Journal", description: `Plain guides to buying land, flats and villas ${site.region.where}: approvals, loans, papers and places.` };

export default function Journal() {
  if (!journal.length) notFound();
  return (
    <section className="wrap pb-28 pt-36 lg:pb-40 lg:pt-48">
      <h1 className="display text-d1">Read before you buy</h1>
      <ul className="mt-14 grid gap-x-[5vw] gap-y-20 md:grid-cols-2">
        {journal.map((j, i) => (
          <li key={j.slug}>
            <Link href={`/journal/${j.slug}`} className="group block">
              <Image src={j.image} alt="" width={1376} height={768} priority={i < 2} sizes="(min-width:768px) 50vw, 100vw" className="w-full" />
              <h2 className="display mt-6 text-d3">{j.title}</h2>
              <p className="mt-2 max-w-[60ch] text-slate">{j.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
