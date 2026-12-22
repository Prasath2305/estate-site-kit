import Drift from "./Drift";
import VisitForm from "./VisitForm";
import { site } from "@/data/site";

export default function BookBand({ project }: { project?: string }) {
  return (
    <section id="visit" aria-labelledby="visit-band" className="grid bg-mist lg:grid-cols-2">
      <Drift src="/img/home/street.jpg" alt="An example street at dusk, from the 3D model" sizes="(min-width:1024px) 50vw, 100vw" className="h-[46svh] lg:sticky lg:top-0 lg:h-svh" position="object-[42%_50%]" />
      <div className="px-(--gutter) py-20 lg:pl-[6vw] lg:py-28">
        <h2 id="visit-band" className="display text-d2">{site.visit.title}</h2>
        <p className="mb-10 mt-5 max-w-[46ch] text-lead text-slate">
          {site.visit.text}
        </p>
        <VisitForm project={project} />
      </div>
    </section>
  );
}
