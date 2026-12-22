import Link from "next/link";
import Logo from "./Logo";
import { journal } from "@/data/journal";
import { openProjects, startingPrice } from "@/data/projects";
import { site, waLink } from "@/data/site";
import VisitButton from "./VisitButton";

const pages = [
  ["/projects", "Projects"],
  ["/#choose", "Where we build"],
  ["/#budget", "Budget finder"],
  ["/compare", "Compare projects"],
  ["/about", `About ${site.short}`],
  ["/journal", "Journal"],
  ["/contact", "Contact"],
].filter(([h]) => (h !== "/journal" || journal.length) && (h !== "/#budget" || openProjects.some(startingPrice)));
const hover = "transition-colors hover:text-brass-soft";

export default function Footer() {
  return (
    <footer className="bg-night text-white">
      <div className="wrap grid gap-x-12 gap-y-14 py-20 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_0.7fr] lg:py-28">
        <div>
          <Logo className="h-14 w-auto" on="dark" />
          <address className="mt-8 max-w-[34ch] not-italic text-haze">{site.address}</address>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
            <a className="link" href={site.maps} target="_blank" rel="noopener">Get directions</a>
            <VisitButton className="link">Book a site visit</VisitButton>
          </div>
        </div>
        <ul className="space-y-2.5">
          {pages.map(([h, l]) => <li key={h}><Link className={hover} href={h}>{l}</Link></li>)}
        </ul>
        <ul className="space-y-2.5">
          <li><a className={`tnum ${hover}`} href={`tel:${site.tel}`}>{site.phone}</a></li>
          <li><a className={`break-all ${hover}`} href={`mailto:${site.email}`}>{site.email}</a></li>
          <li><a className={hover} href={waLink(`Hello ${site.short}, I have a question about your projects.`)} target="_blank" rel="noopener">WhatsApp</a></li>
        </ul>
        <ul className="space-y-2.5">
          {site.social.map(([n, u]) => <li key={n}><a className={hover} href={u} target="_blank" rel="noopener">{n}</a></li>)}
        </ul>
      </div>
      <p className="wrap pb-10 text-[0.92rem] text-haze">© {new Date().getFullYear()} {site.legal}. Prices and availability can change. Confirm both with the sales team before you pay.{site.status === "preview" && ` This is a design preview, not ${site.short}'s live website.`}</p>
    </footer>
  );
}
