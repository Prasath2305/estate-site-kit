import type { Metadata } from "next";
import CompareTable from "@/components/CompareTable";

export const metadata: Metadata = { title: "Compare projects", description: "Put up to three projects side by side: price, sizes, availability and distances." };

export default function Compare() {
  return (
    <section className="wrap min-h-[80svh] pb-28 pt-36 lg:pt-48">
      <h1 className="display text-d1">Side by side</h1>
      <CompareTable />
    </section>
  );
}
