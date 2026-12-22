---
name: estate-scene
description: Change the 3D scene in src/world, including camera path, scroll story, light, sky, materials, models, planting and frame rate, and check it by capturing frames. Use when working on the home page walk, a project's walk, "make it more realistic", a new Sculta model, or a 3D performance or rendering problem.
---

# Work on the 3D scene

## How a frame is made

`useStage.ts` loads the models and starts a `Stage`: an `Estate` through `EstateCanvas.tsx`, or `Making` on the home page. React writes wishes into `ctl` (`ctl.set({...})`) and the engine reads them every frame. Nothing in the frame loop touches React, except `onLight`, `onNear` and `onHover`, which report back.

`ctl.t` is the place on the scroll story. `ctl.plan` goes from 0, following the story, to 1, looking over the layout. `walking` blends in the free walk. The three camera poses are `poseStory`, `posePlan` and `poseWalk` in `estate.ts`.

| To change | Go to |
| --- | --- |
| Home page camera and clock | `film.ts` |
| When each part of the home page street appears | `stageSet` in `making.ts`, on the same `t` |
| A project's camera stops and hours | Worked out by `walkFor` in `story.ts`. A project overrides any part in `walks` there |
| Plot outlines and numbers | `marks.ts` |
| Gates and the words on them | `models/gate.sculta`, and `SIGNS` in `build.ts` |
| When a line of text shows | `at` in `home/words.ts`, or in `src/data/walks.ts` for a project |
| Sky, sun and fog colours | `keys` in `sun.ts`, by the sun's height in degrees |
| Surface grain, window light, leaf sway | `weather` in `materials.ts` |
| Photographed surfaces (asphalt, soil, plaster, timber, concrete) | `WEARS` in `materials.ts`; the files come from `models/textures.mjs` |
| Roads, kerbs, walls, lamps, houses | `build.ts` |
| A building | `models/<name>.sculta`, then `node models/build.mjs <name>` |

## Camera

Check every shot between its stops, not only at them. The path is interpolated, and it has gone through a house before. Keep the eye above 5 ft, and 4 ft or more from any wall. On a tall screen the lens opens by up to 1.5 times, so look at each stop at 390x844 too.

White text sits at the bottom left. Keep the subject to the right of it, and the `.scrim` under it.

## Models

Sculta works in Z-up feet with the front facing -Y and the origin at the middle of the plot's front edge. Parts named `a0_` to `a3_` are storeys, and rise in that order. `@name` is a material from the palette in `models/build.mjs`.

```
PREVIEW=<folder> VIEW=front node models/build.mjs villa-a     # also renders a PNG
```

A new model also goes in `MODELS` in `kit.ts`. New material names must be handled in `prepare` there if they need grain or glass.

Models are merged to one geometry per material, so every material on a model is a draw call. Reuse the palette.

## What costs time

Shadows are the largest cost, and only redraw when `stamp` in `light()` changes. Anything that moves in the sun all the time makes them redraw on every frame. Put it on a blob shadow instead.

The environment map updates in steps as the sun moves, at most every 220 ms. `Estate.stats()` gives draw calls, triangles, pixel ratio and how often frames ran late.

The engine lowers its own pixel ratio when frames run late. If a change makes the picture soft, it was too expensive. `light: true` is the phone tier, and has fewer trees, less grass and smaller shadows.

## Look at it

Never judge a change from code. With the dev server running and `agent-browser` installed:

```
node scripts/look.mjs research/look home --t 0,1.2,2,3.2,4.4,5.7
node scripts/look.mjs research/look projects/<slug> --t 0,1.2,2.4,3.3,4.4,5.6,7
```

It takes each stop on a desktop and a phone. Then read the images, and compare them with the last set. `?quality=full`, `mid` or `light` on the address forces a level.

Look for: text that can be read over the picture, a clean horizon, no flicker on roads or plot outlines, shadows that meet their objects, night that is dark but not black, and open plots that stand out.

Also check with reduced motion, and with WebGL off.

If a browser is left open it goes on drawing and slows the machine. `agent-browser session list` shows them.

## Before finishing

If the look of the home page or a layout changed, run `npm run stills home` and `npm run stills <slug>`, or the pictures shown while loading will not match. Then `npm run check` and `npm run build`. If frame rate may have moved, measure it in the production build, not in dev.
