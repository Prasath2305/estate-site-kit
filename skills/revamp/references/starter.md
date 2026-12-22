# Filling in the starter

Everything in `src/data/` is demo content, with a made-up company and three made-up projects. All of it goes. Work in this order, because each file leans on the one before.

1. **`site.ts`**: name, phone, addresses, social links, `authority` (who passes plans there: DTCP or CMDA, BDA, HMDA, TSRERA and so on), and `region`. Latitude and longitude set the sun, so use the middle of the area they build in. `region.where` must read well after "plots, villas and flats". Leave `status` as `"preview"`. An empty list hides its section, so never pad one. Set `visit.cab` only if they offer a free pick-up.
2. **`projects.ts`**: `stops` in order from the city outwards, then every project. Leave out `rate`, `from`, `approval`, `nearby` or `brochure` when there is no source. The page adjusts.
3. **`plots.json` and `layouts.json`**: set both to `{}`, and `mapped` to `[]`. Step 6 fills them.
4. **`flats.ts` and `walks.ts`**: empty the demo entries. Flats are drawn only from a real floor plan.
5. **`brand.ts` and `logo.json`**: the logo as traced paths if there is a clean SVG, or as `image` with a dark and a light version and its true size. Redraw a poor logo faithfully or use the picture. Don't redesign it. Replace `src/app/icon.svg` as well.
6. **`journal.json`**: articles worth keeping, corrected. Many old blogs are copied or generated filler. Leave those out, and redirect their addresses.
7. **`redirects.json`**: `[old, new]` for every address in `research/pages.json` that has no page now. `npm run check` lists those still missing. `:slug*` covers a whole folder. People have these links saved, and search engines rank them.
8. **Pictures**: into `public/img/projects/`, 2,000 px at most, JPEG or WebP, with names that say what they show. Brochures go into `public/brochures/`. Delete `public/img/demo/`.
9. **`src/world/plan.ts`**: remove `sample-gardens` from `places` once a real layout is in. Keep `example-street`: the home page uses it.

Then run `npm run check`. Errors about the design, DESIGN.md and pictures belong to later steps.

## Where to change what

| To change | File |
| --- | --- |
| Menu | `src/components/Header.tsx`, `Footer.tsx` |
| Home page order | `src/app/page.tsx`, `src/components/home/` |
| Project page | `src/app/projects/[slug]/page.tsx`, `src/components/ProjectHero.tsx` |
| Words over the home story | `src/components/home/words.ts` |
| Visit form | `src/components/VisitForm.tsx`. It opens WhatsApp with the details filled in, so nothing is stored |
| Page titles for search | `metadata` in each `page.tsx` |

Next.js 16 differs from older versions. The project's AGENTS.md says where its own guides are. Read the one you need before changing routing, metadata, images or caching.

## Limits to know about

- Prices are in rupees and lakhs, areas in square feet. A company elsewhere needs `lakhs`, `rupees` and `priceLabel` in `projects.ts` rewritten, and the loan panel checked.
- Plot status is typed in by hand. If the client wants it live, that is a separate piece of work. Put it in the handover.
- The site is in one language.
