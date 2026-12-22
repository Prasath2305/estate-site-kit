@AGENTS.md

# {{NAME}} website

A rebuild of {{OLD_URL}} for {{NAME}}. The centre of the site is a 3D estate built in the browser from the company's own layout plans. Visitors walk the streets, pick a plot and see a house rise on it.

**Read [PROGRESS.md](PROGRESS.md) first.** It says what is done, what is next and what is waiting on the client. [DESIGN.md](DESIGN.md) says why the site looks the way it does.

## Commands

```
npm run dev                      # http://localhost:3000
npm run check                    # types, lint, content and layouts, all at once. Must pass before a push
npm run build                    # must pass before a push
npm run stills home              # redraw the home page pictures from the 3D scene
npm run stills <slug>            # redraw a project's poster
npm run look research/look       # photograph the main pages on a desktop and a phone, and report faults
node scripts/look.mjs research/look home --t 0,1.7,3,3.9,5.6    # stops along a scroll story
node models/build.mjs [name]     # rebuild public/models/*.glb from models/*.sculta
```

There is no test suite. Check visual work by looking at it, at desktop size and at 390 px wide.

## Stack

Next.js 16 (App Router, Turbopack), React 19, Tailwind 4 with tokens in `src/app/globals.css`, GSAP with ScrollTrigger and SplitText, Lenis, and plain three.js. The 3D engine is a class that React only mounts. Don't add React Three Fiber.

## Map

| Path | What it holds |
| --- | --- |
| `src/data/site.ts` | Company, contact, region, about, awards, people, reviews, FAQs. An empty list hides its section |
| `src/data/projects.ts` | Stops along the road, every project, and the price and loan maths |
| `src/data/layouts.json`, `plots.json` | Traced plans in feet, and each plot's number, size, facing and status |
| `src/data/parts.ts` | Names of phases, where plot numbers repeat |
| `src/data/walks.ts` | Words on each project's scroll walk |
| `src/data/flats.ts` | Flats traced from a floor plan |
| `src/data/corridor.ts` | Lanterns on the home page road. A sketch, not a map |
| `src/data/brand.ts`, `logo.json` | Colours and logo used by the 3D scene as well as the page |
| `src/data/journal.json`, `redirects.json` | Articles, and old addresses with where they go now |
| `src/components/home/words.ts` | Words on the home page story |
| `src/world/` | The 3D engine, no React |
| `src/components/estate/` | Canvas, plot panel, daylight slider, free walk |
| `models/` | Building models as Sculta source |
| `reference/` | Plans and the scripts that traced them. Not served |
| `research/` | What was read from the old site. `facts.md` holds the source of every fact on this one |

Inside `src/world/`: `stage.ts` has the renderer, sky, light and frame loop that every scene shares. `estate.ts` is a project layout, `making.ts` the home page, with its camera in `film.ts`, its street in `street.ts` and the road of lanterns in `road.ts`. `build.ts` makes everything that stands still, `marks.ts` the plot outlines and numbers, `plan.ts` has plan geometry and each layout's gates, `story.ts` works out each project's walk, `sun.ts` the sun and sky colours, `materials.ts` the shader patches, `planting.ts` trees and grass, `kit.ts` the model loader, `controls.ts` the state shared with React, `post.ts` the quality levels, `air.ts` mist and birds, `block.ts` a block of flats.

## Rules

### Truth about land

People spend their savings on the strength of these pages. These rules come before speed, before a full-looking page and before anyone's deadline.

1. Never invent a plot, size, price, status, approval number, distance, date, award, review or person. If it isn't in `research/facts.md` with a source, it doesn't go on the site.
2. No plan, no plot map. A likely-looking layout would be taken for the land on sale. Use photographs and say what is known.
3. When two sources disagree, show neither as certain. Put it in PROGRESS.md under "Ask the client" and use the safer wording on the page.
4. A plot whose status nobody has confirmed is `"ask"`. It is never shown as open.
5. Plot lists that repeat between projects are placeholders. Never import them.
6. Every 3D layout keeps its note that houses, gates and trees are illustrative.
7. Reviews are word for word. Photographs are the company's own, and an example street is always called an example.
8. Say what a thing is. "Approved" needs the number and who gave it.

### Design

- Follow DESIGN.md. Its choices were made for this client. Change it first if the direction changes, then the code.
- Restrained and well made. One accent colour. Space does more than decoration.
- Sentence case. No small uppercase labels over headings. No gradients on text, no glass cards, no rows of identical icon cards, no counters that tick up.
- Copy is short and factual, in words a home buyer uses. No "dream home", "nestled", "world-class", "luxury living".
- It must not resemble the old site or the last site this team built.

### 3D

- One unit is one foot. On the plan +x is right and +z is down. `up` in a layout is the compass direction at the top of its plan.
- `controls()` returns a plain mutable object. Change it with `ctl.set({...})`. Mutating it directly breaks the lint rules, and React state would re-render on every frame.
- The sky has `toneMapped: false` because fog is applied after tone mapping. Changing one without the other brings back a seam at the horizon.
- Anything that repeats is instanced. Add it through `Builder.many` or `Builder.place`, and push what it allocates onto `own` so it is disposed.
- `roadX` in `corridor.ts` is written out again in the shader in `road.ts`. Change both.
- Sculta is GPL-3.0. It runs only at build time and must never become a dependency of the site.

### Every page must still work

With reduced motion, without WebGL, by keyboard, and at 390 px wide. The plot list beside the model is what makes a layout usable without 3D, so keep it complete.

**Budgets.** Home page at or under 1.5 MB on first load. 60 fps on integrated graphics, 30 on a mid-range phone.

### Shipping

- `site.status` stays `"preview"` until the client approves in writing. Preview keeps every page out of search results.
- Never touch the client's domain, DNS or old site.
- Work on a branch once the first version is up. `npm run check` and `npm run build` pass before every push.
- No secrets, no captured customer details and no unpublished price lists in the repository.

## Skills

- `add-project-layout`: put a project's plan into 3D.
- `estate-scene`: change the camera, light, models, planting or speed of the 3D scene.
