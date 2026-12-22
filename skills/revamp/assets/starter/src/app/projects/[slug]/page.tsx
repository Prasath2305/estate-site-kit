import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import BookBand from "@/components/BookBand";
import Building from "@/components/estate/Building";
import PlotGrid from "@/components/PlotGrid";
import ProjectCard from "@/components/ProjectCard";
import ProjectHero, { ProjectFacts } from "@/components/ProjectHero";
import ReelButton from "@/components/ReelButton";
import Walk from "@/components/estate/Walk";
import { blocks } from "@/data/flats";
import { getProject, mapped, openProjects, plotRecords, priceLabel, projects, startingPrice } from "@/data/projects";
import { site } from "@/data/site";
import { base } from "@/lib/base";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  return { title: `${p.name}, ${p.stop}`, description: `${p.line} ${p.type} in ${p.stop}. ${priceLabel(p)}.`, openGraph: { images: [p.images[0]] } };
}

export default async function ProjectPage({ params }: Props) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const rest = openProjects.filter((x) => x.slug !== p.slug);
  const others = [...rest.filter((x) => x.type === p.type), ...rest.filter((x) => x.type !== p.type)].slice(0, 3);
  const price = startingPrice(p);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.about,
    image: p.images.map((i) => base + i),
    brand: { "@type": "Brand", name: site.name },
    ...(price && p.status === "Open" ? { offers: { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: price, availability: "https://schema.org/InStock" } } : {}),
  };
  return (
    <ViewTransition enter={{ lantern: "lantern", default: "none" }} default="none">
      <div>
      {mapped.includes(p.slug) ? (
        <>
          <Walk slug={p.slug} />
          <section className="wrap pt-24 lg:pt-36">
            <h2 className="display max-w-[16ch] text-d2">{p.name}</h2>
            <p className="mt-4 max-w-[48ch] text-lead text-slate">{p.line}</p>
            <div className="mt-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-7 border-t border-line pt-7">
              <ProjectFacts p={p} />
            </div>
            <p className="mt-8 max-w-[90ch] text-[0.95rem] text-slate">
              In the 3D model, plot shapes are traced from the layout plan. The gate, houses and trees are there to give you the scale and are not pictures of real ones. {p.status === "Open" ? "Check the plan and current status with the sales team before you book." : "Nothing here is on sale."}
            </p>
          </section>
        </>
      ) : (
        <ProjectHero p={p} />
      )}
      {blocks[p.slug] && <Building slug={p.slug} />}
      <section className="wrap grid gap-x-[8vw] gap-y-16 py-24 lg:grid-cols-[1.1fr_1fr] lg:py-36">
        <div>
          <p className="display max-w-[34ch] text-d3 leading-[1.4]! [text-wrap:pretty]!">{p.about}</p>
          {p.approval && <p className="mt-10 max-w-[60ch] border-l border-brass pl-6"><span className="block text-slate">Approval</span>{p.approval}</p>}
          {p.video && <div className="mt-12"><ReelButton {...p.video} label={`${p.name} reel`} /></div>}
        </div>
        <div className="grid content-start gap-12">
          <div>
            <h2 className="display text-[1.6rem]">What&rsquo;s there</h2>
            <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {p.features.map((f) => (
                <li key={f} className="flex items-baseline gap-3.5"><i className="size-[5px] shrink-0 -translate-y-[3px] bg-brass" />{f}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="display text-[1.6rem]">Getting around</h2>
            {p.nearby ? (
              <dl className="mt-3">
                {p.nearby.map(([n, d]) => (
                  <div key={n} className="flex justify-between gap-6 border-b border-line py-2.5">
                    <dt>{n}</dt>
                    <dd className="tnum">{d}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-4">{p.address}. Ask for travel times from your office or your child&rsquo;s school when you call.</p>
            )}
            <a className="link mt-6 inline-block" target="_blank" rel="noopener" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.short} ${p.name} ${p.address} ${site.region.city}`)}`}>Open in Google Maps</a>
          </div>
        </div>
      </section>
      {p.images.length > 1 && (
        <section aria-label="Photographs" tabIndex={0} className="no-bar flex snap-x snap-mandatory gap-4 overflow-x-auto px-(--gutter) pb-20 lg:pb-28">
          {p.images.slice(1).map((s, i) => (
            <Image key={s} src={s} alt={`${p.name}, view ${i + 2}`} width={1400} height={1000} sizes="(min-width:1024px) 60vw, 88vw" className="h-[46svh] w-auto max-w-none snap-center object-cover lg:h-[70svh]" />
          ))}
        </section>
      )}
      {!mapped.includes(p.slug) && plotRecords[p.slug] ? (
        <PlotGrid project={p} plots={plotRecords[p.slug]} />
      ) : null}
      <section aria-labelledby="more" className="wrap py-24 lg:py-36">
        <h2 id="more" className="display text-d2">{p.status === "Open" ? "Also worth a look" : "On sale now"}</h2>
        <ul className="mt-10 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((o) => <li key={o.slug}><ProjectCard p={o} /></li>)}
        </ul>
      </section>
      <BookBand project={p.status === "Open" ? p.slug : undefined} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      </div>
    </ViewTransition>
  );
}
