import type { Metadata } from "next";
import VisitForm from "@/components/VisitForm";
import { faqs, site, waLink } from "@/data/site";

export const metadata: Metadata = { title: "Contact and site visits", description: `Call ${site.phone}, message on WhatsApp, or book a site visit. Office: ${site.address}.` };

const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };

export default function Contact() {
  return (
    <>
      <section className="bg-mist pb-24 pt-36 lg:pb-40 lg:pt-48">
        <div className="wrap grid gap-x-[8vw] gap-y-14 lg:grid-cols-2">
          <div>
            <h1 className="display text-d1">Talk to us</h1>
            <ul className="mt-8 space-y-3 text-lead">
              <li><a className="tnum hover:underline" href={`tel:${site.tel}`}>{site.phone}</a></li>
              <li><a className="hover:underline" href={waLink(`Hello ${site.short}, I have a question about your projects.`)} target="_blank" rel="noopener">WhatsApp</a></li>
              <li><a className="break-all hover:underline" href={`mailto:${site.email}`}>{site.email}</a></li>
              <li className="max-w-[34ch] pt-3 text-slate">{site.address}</li>
              <li><a className="btn btn-line mt-4" href={site.maps} target="_blank" rel="noopener">Get directions</a></li>
            </ul>
          </div>
          <VisitForm />
        </div>
      </section>
      {faqs.length > 0 && <section id="questions" aria-labelledby="q-title" className="wrap grid gap-x-[6vw] gap-y-8 py-24 lg:grid-cols-[1fr_1.4fr] lg:py-40">
        <h2 id="q-title" className="display max-w-[10ch] text-d2">What people ask first</h2>
        <div className="border-t border-line">
          {faqs.map(([q, a]) => (
            <details key={q} className="group border-b border-line">
              <summary className="flex list-none items-center justify-between display gap-6 py-6 text-[1.35rem] [&::-webkit-details-marker]:hidden">
                {q}
                <i aria-hidden className="relative size-5 shrink-0 before:absolute before:inset-x-0 before:top-[9.5px] before:h-px before:bg-ink after:absolute after:inset-y-0 after:left-[9.5px] after:w-px after:bg-ink after:transition-transform group-open:after:scale-y-0" />
              </summary>
              <p className="max-w-[62ch] pb-7 text-slate">{a}</p>
            </details>
          ))}
        </div>
      </section>}
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
    </>
  );
}
