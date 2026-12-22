"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { useStore } from "@/lib/store";
import { journal } from "@/data/journal";
import { site } from "@/data/site";

const nav = [
  ["/projects", "Projects"],
  ["/#choose", "Where we build"],
  ["/about", "About"],
  ["/journal", "Journal"],
  ["/contact", "Contact"],
].filter(([href]) => href !== "/journal" || journal.length);

export default function Header() {
  const path = usePathname();
  const { askVisit, setSearching, saved } = useStore();
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const last = useRef(0);
  const dark = path === "/" || /^\/projects\/.+/.test(path);

  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      const walk = document.getElementById("walk");
      const edge = walk ? walk.offsetTop + walk.offsetHeight - window.innerHeight * ("dark" in walk.dataset ? 0.1 : 1.6) : window.innerHeight * 0.55;
      setSolid(y > edge);
      setHidden(y > last.current && y > 400);
      if (Math.abs(y - last.current) > 6) last.current = y;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [path]);

  const [seen, setSeen] = useState(path);
  if (seen !== path) {
    setSeen(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open]);

  const light = dark && !solid && !open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,color] duration-500 ease-(--ease-out-strong) focus-within:translate-y-0 ${
        hidden && !open ? "-translate-y-full" : ""
      } ${light ? "text-white" : "bg-white/95 text-ink backdrop-blur-sm"}`}
    >
      <div className="wrap flex h-[84px] items-center justify-between gap-6">
        <Link href="/" aria-label={`${site.name}, home`} className="shrink-0">
          <Logo className="h-11 w-auto" on={light ? "dark" : "light"} />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-10 text-[0.97rem] lg:flex">
          {nav.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="relative py-2 after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-brass after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <button onClick={() => setSearching(true)} className="grid size-11 place-items-center transition-opacity hover:opacity-65" aria-label="Search projects" title="Search (Ctrl K)">
            <svg viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          </button>
          {saved.length > 0 && (
            <Link href="/projects?saved=1" className="plot min-h-9! min-w-9! max-sm:hidden!" aria-label={`${saved.length} saved projects`}>
              {saved.length}
            </Link>
          )}
          <button onClick={() => askVisit()} className="btn btn-line min-h-11! px-6! max-sm:hidden!">
            Book a site visit
          </button>
          <button
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu"
            className="grid size-11 place-items-center lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <span className="relative block h-4 w-7">
              <i className={`absolute left-0 top-0 h-[1.5px] w-full bg-current transition-transform duration-300 ${open ? "translate-y-[7.25px] rotate-45" : ""}`} />
              <i className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-current transition-transform duration-300 ${open ? "-translate-y-[7.25px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </div>
      <div
        id="menu"
        inert={!open}
        className={`absolute inset-x-0 top-full h-[calc(100dvh-84px)] overflow-y-auto bg-white text-ink transition-[clip-path,visibility] duration-500 ease-(--ease-out-strong) lg:hidden ${
          open ? "visible [clip-path:inset(0)]" : "invisible [clip-path:inset(0_0_100%_0)]"
        }`}
      >
        <nav aria-label="Mobile" className="wrap flex flex-col py-8">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="display py-3 text-[2.4rem]">
              {label}
            </Link>
          ))}
          <button onClick={() => { setOpen(false); askVisit(); }} className="btn btn-ink mt-8">
            Book a site visit
          </button>
          <a href={`tel:${site.tel}`} className="btn btn-line mt-3">Call {site.phone}</a>
        </nav>
      </div>
    </header>
  );
}
