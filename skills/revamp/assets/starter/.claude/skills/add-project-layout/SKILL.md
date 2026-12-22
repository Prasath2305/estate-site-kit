---
name: add-project-layout
description: Put a project's plot layout into the 3D estate, by tracing its approved plan into layouts.json, adding plot records, placing the gate and checking the result. Use when adding or correcting a project's plot map, plan, plots or gate, for example "add Green Park in 3D", "trace this plan", "plot 26 looks too small".
---

# Add a project layout

The browser builds a whole estate from one entry in `src/data/layouts.json`. Trace the plan well and the roads, walls, kerbs, lamps, houses, planting and the scroll walk follow by themselves.

## 1. Have a real plan

Look in `research/assets/`, `public/brochures/` and `reference/plans/`. If there is none, stop and put it under "Ask the client" in PROGRESS.md. Do not draw a likely-looking layout: buyers would take it for the land on sale. An artist's bird's-eye picture is not a plan either.

A usable plan shows plot boundaries, plot numbers, road widths and north. It should also have an area statement, or printed dimensions to work one out from.

## 2. Render the plan and find the scale

```
pdftoppm -r 150 -f 2 -l 2 -png public/brochures/<file>.pdf <scratch>/plan
```

Check whether the page holds vector shapes before reading pixels by eye. With PyMuPDF, `fitz.open(f)[page].get_drawings()` gives exact shapes for many plans, and `get_text("words")` gives plot numbers with their positions. For a picture, `reference/trace/cells.py` finds plots by their fill colour.

Get pixels per foot from several printed dimensions, along both axes. If the two axes disagree by more than 2%, the drawing is not to scale. Then draw it from the printed feet and inches and not from pixels. Metric plans: 1 m is 3.28084 ft, and 1 sq m is 10.7639 sq ft.

## 3. Trace

Copy `reference/trace/example.py` to `<slug>.py` beside it. Say at the top which file and page it came from, and the scale. `save()` in `shape.py` centres the layout, compares every traced area with the stated one, and with `--write` merges both JSON files without touching other projects. It prints how far it moved the drawing, which you need for the gate.

- `plots`: polygons, corners in order. Include the cut corners at junctions.
- `roads`: one polygon per road. Let them overlap where they meet, or kerbs and walls will close the junction.
- `green`: parks, and strips left over.
- `boundary`: the compound wall line. The wall opens by itself where a road crosses it. Further pieces of land go in `also`.
- `up`: the compass direction at the top of the plan. Read it off the north arrow.

For each plot:

- `size` comes from the plan's area statement, never from your trace.
- `facing` is the side the road is on. Corner plots take both, such as `North-East`. The first word decides which way the house turns, so it must be a side with a road. `face()` works it out.
- `status` is `available`, `booked` or `sold`, from a list the client has given, with its date in `research/facts.md`. With no such list, use `ask`. Colours on a brochure show the day it was printed: put them in `seen` (`registered`, `booked`, `own`, `vacant`) and keep the status `ask`.

If numbers start again in each phase, call the plots `P1-12` and name the parts in `src/data/parts.ts`.

Draw the result over the plan with `cells.draw()` and look at it before going on. A slip of one row is easy to make and hard to see in numbers.

## 4. Place the gate

Add the slug to `places` in `src/world/plan.ts`:

- `gates`: one for each entrance, in the middle of the entrance road at the boundary. `rot` turns it so visitors arrive at its face: `-Math.PI / 2` for arriving from the left of the plan, `Math.PI / 2` from the right, `Math.PI` from the top, `0` from the bottom. The first is where the walk comes in. Leave it empty for land on streets that were already there, and give a `board` by the road instead.
- `approach`, and `others` for any further public roads: long enough to run into the haze, about 1,500 feet each way.
- `start`: where a walker stands, on a road just inside, looking in. Its `yaw` is usually the gate's `rot`.
- `model`: leave it out for the ordinary gate. If there is a photograph of the real one, model it as `models/gate-<name>.sculta` and add where its words go to `SIGNS` in `src/world/build.ts`.

Then:

- add the slug to `mapped` in `src/data/projects.ts`, keeping the list on one line, because the checker reads it
- add its words to `walkWords` in `src/data/walks.ts`, all from the plan or brochure
- with the dev server running, `npm run stills <slug>` for its poster

The walk works itself out: in at the first gate, by road to an open plot near it, onto the terrace and up over the layout. It avoids going through houses by trying other plots. To choose the plot, the hours or the first view from above, add the slug to `walks` in `src/world/story.ts`. Give each project a different hour, so that no two pages open on the same picture.

## 5. Check

```
node .claude/skills/add-project-layout/scripts/check.mjs <slug>
```

Fix every error. Read every warning against the plan. A traced area far from the stated one nearly always means a misread corner. If the corner is right, the plan and the list disagree: the plot panel says so by itself, and it goes under "Ask the client".

Then open `/projects/<slug>` and compare the model with the plan side by side, from straight above:

- plot numbers sit on the right plots, and the count of open plots is right
- houses face roads, and none stands across a boundary
- Walk around starts inside the gate, and every street can be reached
- the walk's shots at desktop and at 390x844, with `node scripts/look.mjs research/look projects/<slug> --t 0,1.2,2.4,3.3,4.4,5.6,7`
- the plot list is complete with WebGL off

## 6. Finish

Update the project table in PROGRESS.md, then `npm run check` and `npm run build`.
