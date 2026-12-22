"use client";
import { useStore } from "@/lib/store";

export default function VisitButton({ project, plot, note, className = "btn btn-ink", children = "Book a site visit" }: { project?: string; plot?: string; note?: string; className?: string; children?: React.ReactNode }) {
  const { askVisit } = useStore();
  return (
    <button type="button" className={className} onClick={() => askVisit({ project, plot, note })}>
      {children}
    </button>
  );
}
