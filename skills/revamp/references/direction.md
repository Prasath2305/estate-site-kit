# Choosing the direction

The starter looks finished, and that is the danger. Change only its colours and you have made the same site twice. Give this step real thought before touching a file.

If the `frontend-design` skill is available, load it now. What follows still decides where the two differ.

## 1. Find what is only true here

From the facts, write down five things that are true of this company and not of the one down the road. Look at: the land (lake, hills, tank, coconut groves, red soil, coast), the road or rail line they build along, how they work (they build the villas themselves, they sell only approved plots, three generations of one family), who buys, their real photographs, their signboards and gates, the history of the place.

Then write one sentence that could steer every choice. "The site is a surveyor's field book." "The site is one day on the East Coast Road." "The site is the family's own album of streets." If the sentence would suit any builder, it isn't done.

## 2. Settle the look

**Colour.** One dark, one paper, a pale tint, and a single accent. Take them from something real: the soil in their photographs, the gate they paint on every project, the logo if it is good. If the logo is loud, use its hue quietly, or let the logo be the only loud thing. Yellow and heavy black, red bursts and gradients are what these clients are trying to leave.

Tokens in `globals.css` keep the starter's names (`ink`, `night`, `mist`, `paper`, `brass`, `slate`, `haze`, `line`) whatever their values, because the components use them. `brass` is simply the accent. Ink on paper and on mist, and white on night, need a contrast of 4.5 or more. `ink` and `night` are written again in `src/data/brand.ts` for the 3D scene.

**Type.** Two faces, both free to use and loaded through `next/font`. A display face with a character that fits the sentence, and a plain text face that is easy to read at 16 px. Check that both have the rupee sign, and the script of the local language if any is shown. Not the starter's pair. Avoid the ones every generated site has: Inter, Poppins, Playfair Display, Space Grotesk.

**Space and line.** Decide the corner radius, the line weight and the width of text once, and use them everywhere. Leave more space than feels needed.

## 3. Make the home page theirs

The engine can show open land, survey stones, a layout being built, a house rising, a street with a family, and the projects as lanterns along a road at night. That is a set of parts, not a script. Choose at least four differences from the starter, and write them in DESIGN.md. For example:

- **The story.** Start with a house and go back to the land. Or a single street through one day. Or no story: open on their best real layout, already walkable.
- **The hours.** Each stop in `film.ts` has a clock time. A coast at dawn, a dry plain at noon and a hill town in evening mist are three different sites.
- **The camera.** Low and slow at walking pace, a high view that looks straight down like a drawing, or one long unbroken line.
- **The land.** Trees, ground colour, haze, water and planting in `planting.ts`, `sun.ts` and `build.ts`.
- **The houses.** Model one the company really builds, in `models/`. It changes the feel more than any other single thing. Work from their photographs, and keep the note that it is illustrative.
- **The ending.** The lantern road suits companies strung along one highway. For one in a single town, end on a view over one layout, or on photographs.
- **The page.** Where the text sits, whether projects come as a list, large photographs or a table, and what comes after the story.
- **What carries it.** If their photographs are excellent, let them lead and keep the 3D for the layouts.

A company with few facts and one project needs a small, exact site. Don't stretch it to fit the starter's sections.

## 4. Things to avoid

Generated sites share habits. A buyer may not name them, but the client will feel it: small uppercase labels above headings, three equal cards with line icons, statistics that count up, gradient text, frosted glass, everything fading up as you scroll, a badge above the headline, "Your journey home begins here", and dark mode for its own sake.

## 5. Test it before building

Set the heading, one paragraph, a button and a project card in the new type and colours, on paper and over night. Photograph it at both sizes. Then ask: would this company put it on a signboard? Would I know it from the last three? Could I say why each colour is there? If any answer is no, change DESIGN.md now, while it costs nothing.
