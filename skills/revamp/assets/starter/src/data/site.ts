/**
 * Everything the site says about the company. DEMO content: replace all of it.
 * Every fact here needs a source in research/facts.md. Leave a list empty rather than fill it with
 * something plausible. A section with nothing to show hides itself.
 */
export const site = {
  /** "preview" keeps every page out of search results and says so in the footer. "live" only when the client asks. */
  status: "preview" as "preview" | "live",
  name: "Sample Homes",
  /** How the company is named in a sentence. */
  short: "Sample Homes",
  legal: "Sample Homes Pvt Ltd",
  /** The client's own domain, used once the site is live. */
  url: "https://example.com",
  title: "Sample Homes: plots, villas and flats",
  description: "Demo content. Walk an example layout in 3D and see how the starter works.",
  phone: "+91 00000 00000",
  tel: "+910000000000",
  /** WhatsApp number, digits only with the country code. */
  wa: "910000000000",
  email: "hello@example.com",
  address: "1 Sample Street, Sample City 000 000",
  postal: { street: "1 Sample Street", locality: "Sample City", code: "000000", region: "Sample State", country: "IN" },
  founded: "" as string,
  maps: "https://www.google.com/maps/search/?api=1&query=Sample+City",
  /** Name and address of each profile. */
  social: [] as [string, string][],
  banks: [] as string[],
  /** Who passes layout plans where this client builds, such as "DTCP or CMDA" or "BDA or BMRDA". */
  authority: "the planning authority",
  region: {
    city: "Sample City",
    /** Reads after "plots, villas and flats": "along GST Road, south of Chennai". */
    where: "around Sample City",
    /** The road or line the projects hang off. The home page ends on a sketch of it. */
    road: "Sample Road",
    /** A railway runs beside the road. */
    rail: true,
    /** Where the sun is worked out for. The middle of the area they build in. */
    lat: 12.97,
    lon: 77.59,
    /** Hours ahead of UTC. */
    utc: 5.5,
  },
  visit: {
    title: "Come and see the land",
    text: "Pick a day and the sales team will walk you round and show you the papers. Bring your parents, your lawyer, or both.",
    /** Only if the company really offers a free pick-up. Adds the pick-up field to the form. */
    cab: false,
  },
};

export const waLink = (text: string) => `https://wa.me/${site.wa}?text=${encodeURIComponent(text)}`;

export const about: {
  title: string;
  description: string;
  mission: string;
  /** A photograph of theirs, and a short silent video if they have one. */
  hero?: { img: string; video?: string };
  years: [string, string][];
  life: { img: string; caption: string }[];
} = {
  title: "About the company goes here",
  description: "Demo content.",
  mission: "Demo content. One or two sentences on what the company does and why it builds what it builds.",
  years: [],
  life: [],
};

export const awards: { img: string; w: number; h: number; title: string; by: string; year: string }[] = [];

export const people: { img: string; name: string; role: string; note: string }[] = [];

/** Word for word, with the name the customer gave. Never write or improve one. */
export const reviews: { name: string; text: string }[] = [];

/** A customer on film. */
export const story: { video: string; poster: string; alt: string; label: string } | null = null as { video: string; poster: string; alt: string; label: string } | null;

/** The next project, if one has been announced. */
export const upcoming: { name: string; text: string } | null = null as { name: string; text: string } | null;

export const faqs: [string, string][] = [["Is this real?", "No. This is demo content, and the checker won't pass until it is replaced."]];
