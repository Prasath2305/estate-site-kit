import Image from "next/image";
import { mark } from "@/data/logo";
import { site } from "@/data/site";

/**
 * The client's own logo, never a redrawn or improved one. src/data/logo.json holds vector paths if
 * there are any, or a picture. With neither, the name is set in the display face.
 */
export default function Logo({ className = "", on = "light" }: { className?: string; /** What it stands on. */ on?: "light" | "dark" }) {
  if (mark.paths.length)
    return (
      <svg viewBox={mark.viewBox} className={className} role="img" aria-label={site.name}>
        {mark.paths.map((p) => <path key={p.d} d={p.d} fill={p.fill ?? "currentColor"} fillRule={p.rule} />)}
      </svg>
    );
  if (mark.image) {
    const { src, light, w, h } = mark.image;
    // Without a version made for dark grounds, it is shown in plain white there.
    return <Image src={on === "dark" && light ? light : src} alt={site.name} width={w} height={h} priority className={`${className} object-contain ${on === "dark" && !light ? "brightness-0 invert" : ""}`} />;
  }
  return <span className={`display flex items-center whitespace-nowrap text-[1.45rem] ${className}`}>{site.name}</span>;
}
