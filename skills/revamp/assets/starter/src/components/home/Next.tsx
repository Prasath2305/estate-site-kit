import Link from "next/link";
import VisitButton from "@/components/VisitButton";
import { projects } from "@/data/projects";
import { site, upcoming } from "@/data/site";

/** What is coming, if anything has been announced, and the way to the full list. */
export default function Next() {
  const list = <>To compare sizes and prices side by side, <Link href="/projects" className="link text-ink">see all {projects.length} projects in a list</Link>.</>;
  if (!upcoming) return <p className="wrap bg-white pt-24 text-lead text-slate lg:pt-36">{list}</p>;
  return (
    <section aria-labelledby="next-title" className="bg-white py-24 lg:py-36">
      <div className="wrap grid items-end gap-x-[6vw] gap-y-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h2 id="next-title" className="display max-w-[16ch] text-d2">Next up, {upcoming.name}</h2>
          <p className="mt-5 max-w-[50ch] text-lead text-slate">{upcoming.text} Leave your number and {site.short} will call you first.</p>
          <VisitButton note={`Please call me when ${upcoming.name} opens for booking.`} className="btn btn-ink mt-8">Register interest</VisitButton>
        </div>
        <p className="max-w-[44ch] border-l border-brass pl-6 text-slate">{list}</p>
      </div>
    </section>
  );
}
