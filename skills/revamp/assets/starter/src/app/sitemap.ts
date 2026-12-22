import type { MetadataRoute } from "next";
import { journal } from "@/data/journal";
import { projects } from "@/data/projects";
import { site } from "@/data/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["", "/projects", "/about", ...(journal.length ? ["/journal"] : []), "/contact"].map((p) => ({ url: site.url + p })),
    ...projects.map((p) => ({ url: `${site.url}/projects/${p.slug}` })),
    ...journal.map((j) => ({ url: `${site.url}/journal/${j.slug}`, lastModified: j.date })),
  ];
}
