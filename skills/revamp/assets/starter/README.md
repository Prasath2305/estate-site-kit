# {{NAME}} website

```
npm ci
npm run dev      # http://localhost:3000
npm run check && npm run build
```

[CLAUDE.md](CLAUDE.md) has the rules and where everything is. [PROGRESS.md](PROGRESS.md) has what is done and what is waiting on the client.

| To change | Edit |
| --- | --- |
| Phone, address, people, awards, FAQs | `src/data/site.ts` |
| Projects and prices | `src/data/projects.ts` |
| Which plots are open | `src/data/plots.json` and the same plots in `src/data/layouts.json` |
| Articles | `src/data/journal.json` |
| Colours and type | `src/app/globals.css`, `src/app/layout.tsx` and `src/data/brand.ts` |
| Words on the home page | `src/components/home/words.ts` |

Plot status is typed in by hand and doesn't update itself. The visit form has no server behind it: it opens WhatsApp with the details filled in.

The site is a preview, hidden from search engines, until `status` in `src/data/site.ts` is changed to `"live"`.
