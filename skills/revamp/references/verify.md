# Testing

Checks catch what is broken. Only looking catches what is ugly or false. Do both.

## 1. Pictures from the scene

Start the dev server in the background. Then:

```
npm run stills home
npm run stills <slug>      # once for each project in `mapped`
```

Each takes under a minute. Run them one after another, because they share the graphics card. The first also makes the picture shown when the site is shared.

## 2. Checks

```
npm run check
npm run build
```

`check` runs types, lint, content and layouts at the same time. Read warnings as well: each is either a mistake or a reason to write down.

## 3. Look

Stop the dev server, run `npm start`, and photograph the built site:

```
npm run look research/look
node scripts/look.mjs research/look home --t 0,0.7,1.7,2.7,3.9,4.7,5.6
node scripts/look.mjs research/look projects/<slug> --t 0,1.2,2.4,3.3,4.4,5.6,7
```

`npm start` doesn't serve files added to `public/` after it started. In Git Bash give routes without the first slash.

Open every picture with the Read tool. For each, answer in a few words: what does the eye go to first, can all the text be read, is anything cut off, touching or empty, and does it match DESIGN.md? Fix what you find, and photograph it again. Expect two or three rounds.

## 4. By hand

| Test | How | Should happen |
| --- | --- | --- |
| Reduced motion | `node scripts/look.mjs research/look home projects/<slug> --still` | The plain home page, and every word still there |
| No WebGL | The same with `--no3d` | Stills in place of the scene, and the plot list complete |
| Keyboard | Tab through home, a project and the visit form | Focus always visible, dialogs close with Escape and give focus back |
| Phone, 390 by 844 | The phone pictures | Nothing scrolls sideways, and nothing to tap is under 44 px |
| Visit form | Fill it in, stop before sending | WhatsApp opens on the client's number with the right words. Never send a message |
| Phone and email links | Read the `href` | The same as in facts.md |
| Old addresses | Open five from `research/pages.json` | Each lands somewhere sensible |

## 5. Read it as a buyer

Go through the built site once as someone with twenty lakhs saved. For every number, ask how you know it. Then as the client: is anything here that would embarrass them, or that they never said? This pass finds more than all the scripts.

## 6. Tidy

Close browsers (`agent-browser session list`), and stop the servers you started. Update PROGRESS.md with what was checked and what wasn't.
