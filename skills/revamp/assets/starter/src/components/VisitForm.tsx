"use client";
import { useId, useState } from "react";
import { openProjects } from "@/data/projects";
import { site, waLink } from "@/data/site";

type Props = { project?: string; plot?: string; note?: string };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function VisitForm({ project = "", plot = "", note = "" }: Props) {
  const id = useId();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<{ url: string; date: string; place: string } | null>(null);
  const [slug, setSlug] = useState(project);
  const [min] = useState(() => iso(new Date(Date.now() + 864e5)));

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const err: Record<string, string> = {};
    if (!v("name")) err.name = "Enter your name so the team knows who to ask for.";
    if (v("phone").replace(/\D/g, "").length < 10) err.phone = "Enter a phone number with at least 10 digits.";
    if (!v("date")) err.date = "Pick the day you want to visit.";
    setErrors(err);
    const first = Object.keys(err)[0];
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    const p = openProjects.find((x) => x.slug === v("project"));
    const day = new Date(`${v("date")}T00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
    const lines = [
      `Hello ${site.short}, I would like to visit ${p ? p.name : "your projects"}.`,
      plot && p?.slug === project ? `Plot: ${plot}` : "",
      `Name: ${v("name")}`,
      `Phone: ${v("phone")}`,
      `Day: ${day}, ${v("time")}`,
      v("pickup") ? `Pick me up from: ${v("pickup")}` : site.visit.cab ? "I will come on my own." : "",
      v("note") ? `Note: ${v("note")}` : "",
    ].filter(Boolean);
    const url = waLink(lines.join("\n"));
    setSent({ url, date: v("date"), place: p ? `${p.name}, ${p.address}` : site.address });
    window.open(url, "_blank", "noopener");
  }

  function calendar() {
    if (!sent) return;
    const d = sent.date.replace(/-/g, "");
    const next = iso(new Date(new Date(`${sent.date}T12:00`).getTime() + 864e5)).replace(/-/g, "");
    const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${site.name}//Site visit//EN`, "BEGIN:VEVENT", `UID:${d}-visit@${new URL(site.url).host}`, `DTSTAMP:${d}T000000Z`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:${esc(site.short)} site visit`, `LOCATION:${esc(sent.place)}`, `DESCRIPTION:${esc(`Call ${site.phone} if your plans change.`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "site-visit.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  if (sent)
    return (
      <div role="status" className="flex flex-col items-start gap-5">
        <p className="display text-d3">Now press send in WhatsApp.</p>
        <p>Your visit details are filled in there. The sales team will reply to confirm the time{site.visit.cab && " and the cab"}.</p>
        <div className="flex flex-wrap gap-3">
          <a href={sent.url} target="_blank" rel="noopener" className="btn btn-ink">Open WhatsApp again</a>
          <button type="button" onClick={calendar} className="btn btn-line">Add to calendar</button>
          <button type="button" onClick={() => setSent(null)} className="btn">Change the details</button>
        </div>
      </div>
    );

  const field = (name: string, label: string, el: React.ReactNode, wide = false) => (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={`${id}-${name}`} className="block text-[0.95rem] text-slate">{label}</label>
      {el}
      {errors[name] && <p id={`${id}-${name}-e`} className="mt-1.5 text-[0.95rem] text-red">{errors[name]}</p>}
    </div>
  );
  const a = (name: string) => ({ id: `${id}-${name}`, name, className: "field", "aria-invalid": !!errors[name], "aria-describedby": errors[name] ? `${id}-${name}-e` : undefined });

  return (
    <form onSubmit={submit} noValidate className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
      {field("name", "Your name", <input {...a("name")} autoComplete="name" />)}
      {field("phone", "Phone number", <input {...a("phone")} type="tel" inputMode="tel" autoComplete="tel" />)}
      {field(
        "project",
        "Project",
        <select {...a("project")} value={slug} onChange={(e) => setSlug(e.target.value)}>
          <option value="">Help me choose</option>
          {openProjects.map((p) => (
            <option key={p.slug} value={p.slug}>{p.name}</option>
          ))}
        </select>,
        true,
      )}
      {plot && slug === project && (
        <p className="flex items-center gap-3 sm:col-span-2"><span className="plot">{plot}</span> You&rsquo;re asking about this plot.</p>
      )}
      {field("date", "Day", <input {...a("date")} type="date" min={min} />)}
      {field(
        "time",
        "Time",
        <select {...a("time")}>
          <option>Morning</option>
          <option>Afternoon</option>
          <option>Evening</option>
        </select>,
      )}
      {site.visit.cab && field("pickup", "Where should the free cab pick you up?", <input {...a("pickup")} placeholder="Area or landmark. Leave empty if you'll drive." />, true)}
      {field("note", "Anything else (optional)", <textarea {...a("note")} rows={1} defaultValue={note} />, true)}
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
        <button className="btn btn-ink">Send on WhatsApp</button>
        <a href={`tel:${site.tel}`} className="link">Call {site.phone}</a>
      </div>
    </form>
  );
}
