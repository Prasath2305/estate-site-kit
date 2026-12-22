# The home page

Read `.claude/skills/estate-scene/SKILL.md` in the project first. It says how a frame is made and where each part lives.

## How the starter's story runs

It is one long section, 0 to about 7 on its own scale, called `t`. Scrolling moves `t`, and everything reads it.

| `t` | On screen | Set in |
| --- | --- | --- |
| 0 | Open land at first light, and the headline | `film.ts`, `opening` in `words.ts` |
| 0.4 to 1 | Survey stones and string | `stageSet` in `making.ts` |
| 1.3 to 2.1 | Roads, plots and wall go in | the same |
| 2.4 to 3.1 | A house rises | the same |
| 3.5 to 4.3 | The street, years later, at dusk | the same |
| 5 on | Up over the road at night, a lantern for each project | `road.ts`, `corridor.ts`, `Lanterns.tsx` |

Move a camera stop, and move the words with it: `at` in `words.ts` uses the same scale. The plain version for reduced motion and no WebGL is `Plain.tsx`. It uses the same words and the stills, so it follows by itself if you keep `still` right.

## Order of work

1. Colours, type and logo first, across every page. Look at them all before going into 3D.
2. The headline. What the company does, in the words of someone who works there. Not a slogan.
3. The story from DESIGN.md: its stops, hours and words. Get the camera right in grey before adding detail.
4. The land and the houses.
5. The ending.
6. Whatever comes after the story. Keep it short: proof, projects, the budget tool if prices are known, how to visit.

**The words must be true of this client.** The starter says that the title is checked, that drains go in, that the wall is built. Those are claims. Keep a line only if the facts support it.

## The road of lanterns

`corridor.ts` spaces the stops and hangs the lanterns by itself. It has been tried with three projects on three stops and eighteen on seven. With more than a dozen, one or two names may touch. Move those by hand with `SPOT`, and stop names with `NAME_Z`. On a phone the names give way to a row of cards.

It suits a company along one road or rail line. Otherwise use another ending. The note that it is a sketch and not a map stays.

## Making it real

What makes a scene look real, in order of how much it does: light and shadow that agree with the hour, haze with distance, uneven ground, planting in clumps and not in rows, people and vehicles at the right scale, wear on roads and walls. More polygons come last.

Compare with the company's own photographs of its land, side by side. The colour of the soil and the kind of tree are what a local person notices first.

## Speed

- `?quality=full`, `mid` or `light` forces a level. Look at all three.
- Anything repeated is instanced. A new texture is a WebP of 1,024 px at most.
- First load of the home page stays at or under 1.5 MB. Measure it in the production build with the browser's network list.
- The picture shown while the scene loads must match its first frame. The verify step redraws it.
