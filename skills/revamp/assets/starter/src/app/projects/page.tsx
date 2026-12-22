import type { Metadata } from "next";
import { Suspense } from "react";
import ProjectBrowser from "@/components/ProjectBrowser";
import BookBand from "@/components/BookBand";
import { site } from "@/data/site";

export const metadata: Metadata = {
  title: "Plots, villas and flats",
  description: `Every ${site.short} project ${site.region.where}. Filter by type, place and starting price.`,
};

export default function Projects() {
  return (
    <>
      <section className="wrap pb-28 pt-36 lg:pb-40 lg:pt-48">
        <h1 className="display max-w-[16ch] text-d1">Find your piece of it</h1>
        <div className="mt-14">
          <Suspense fallback={<div className="h-[60vh] bg-mist" />}>
            <ProjectBrowser />
          </Suspense>
        </div>
      </section>
      <BookBand />
    </>
  );
}
