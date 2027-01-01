# How the legacy site works

Read this before touching `src/scene`. Code comments in `legacy/` are Turkish.

## Files

| File | Content |
|---|---|
| `index.html` | markup, styles, scroll logic, transition clock, autoplay, UI wiring |
| `scene.js` | the whole 3D engine: models, materials, transitions, rendering, picking |
| `phone.js` | phone OS drawn on a canvas (home screen, app intro, app detail) |
| `robot-yuzu.js` | robot face engine, one canvas shared by the 3D face and the page demo |
| `dene.js` | scripted code-assistant sample drawn on the laptop screen |
| `icerik.js` | project demos in the page, contact form, tool filter |
| `ses.js` | synthesised sound effects, off by default |
| `en.js` | English texts, keyed by the Turkish text |
| `robot.json`, `hoparlor.json` | geometry exported from Gökhan's own design files |
| `oda-*`, `gece-*` | day and night room renders, `-m` portrait, `-d` landscape |
| `isik.png`, `yuzey.png` | environment light and surface detail |

## Stops and transitions

- The scene lives only in the first screen (`#ust`) and scrolls away with it. It never follows the visitor down the page; Gökhan asked for this explicitly.
- Stops: 0 board, 1 phone, 2 robot, 3 laptop. The stop nav, autoplay or a "try it on the laptop" button changes the stop (`go`). Scrolling never changes it. The transition plays on its own clock (`stepAnim`, 3200 ms between neighbours, 2000 ms when a stop is skipped). It loops 3 to 0.
- Below it is a normal portfolio page: about, projects with a filter, skills, education and experience, contact. The header shows the stops at the top of the page and section links below it.
- The canvas is positioned in the page, so pointer positions add `scrollY`. Hero sizes use `--s` (one small-viewport unit with a minimum) so mobile browser bars do not resize the canvas.
- Rendering stops as soon as the first screen is out of view.
- State is `{a, b, t}`: from, to, progress. `morph(i, j, t)` poses everything for it.
- `build` 0-1 (phone assembled on the board), `build12` 1-2 (robot drives in, phone docks as its face), `build23` 2-3 (robot leaves, laptop slides in and opens), `build30` 3-0 (laptop closes, board slides in, cables plug in). Reverse direction runs the same function with `1 - t`. Skipped stops use a plain slide (`jump`).
- Two meshes never disappear: `plates.frame` and `plates.glass`. They become board, phone, robot face and laptop lid, which is what makes the change look continuous.
- `slots[0..3]` hold the parts of each model. Parts that move together are merged (`joinRigid`) with colour and material values stored per vertex.

## Rendering

- While something moves: `moveDraw()` renders into a multisample target with dynamic resolution `res` and cheap shadows.
- At rest: `refine()` accumulates 32 jittered frames; `present()` blends the rough frame into the refined one.
- Things that change at rest (screens, LEDs, robot face) are on layer 1 and drawn over the refined image (`live()`). Do not reset accumulation for them: that caused the "shadows keep breaking" bug.
- The room is a full-screen quad behind the models; the floor receives real shadows and a small mirrored render.

## Test hooks

- Set `self.__still = 1` before load to stop the loop, then call `self.__frame(ms)` with your own clock to get repeatable screenshots.
- `self.__gl` is the scene API: `state()`, `info()`, `fine()`, `aux(4)` driving, `aux(5)` speaker, `pc()`, `face()`, `ask(n)`.
- Keep equivalent hooks in the new engine.

## Known traps

- `let gl` must exist before saved night/language settings are applied.
- Shadow radius below 0 selects the fast shadow branch in the patched shader.
- iOS plays audio only after a tap; the audio context is created inside the click.
- `navigator.clipboard`, `localStorage` and pointer capture can throw. They are wrapped on purpose.

# How the React version is put together

- `src/scene/contract.ts`: everything React may call on the scene (`SceneApi`) and everything the scene reports (`SceneEvents`). React calls `render(motion, now)` from its own loop.
- `src/shell/site.ts`: what the sections below the first screen may use (`useSite`): language, texts, night mode, the box lock, quick view, sounds and the two "try it" actions.
- `src/content/types.ts`: projects and languages. Interface texts are in `src/content/i18n/<part>.<language>.ts`; the English file has the type of the Turkish one, so a missing key does not compile.
- `/dev/scene` and `/dev/portfolio` show one part by itself. They exist in `npm run dev` and in `build-dev/`, never in the real build.
- Saved settings use the legacy keys `dil`, `gece` and `ses` in localStorage.

## Comparing with legacy

```
npm run baseline                                  photographs legacy/ (all sets, about 90 s)
npm run baseline set=scene target=app             photographs this app into tests/baseline/runs/app
npm run baseline:compare tests/baseline/images/scene tests/baseline/runs/app/scene
```

Sets: `main` (whole page), `scene` (canvas and labels, also compares draw calls), `portfolio` (sections below the first screen, robot face covered). For the app, `main` opens `/`, the others open the dev routes. The page needs these hooks: `__still`, `__frame(now)`, `__gl` with `fine`, `busy`, `face`, `pc`, `aux`, `ask`, and either `nav a` links or `__go(stop)`.

## Loading

- `SceneCanvas` asks for the pictures at the same time as for the engine. The robot and the laptop (`loadModels`) follow when the board stands; `SceneApi.complete` tells when they are there. Only the board's room is fetched first, in the saved mode; the other rooms follow after the first frame.
- `public/scene/*.txt` are packed models: `node tests/speed/pack-models.ts <exported.json> <packed.txt>`. Git must not change their line endings (`.gitattributes`).
- `node tests/speed/measure.ts before=<folder> after=<folder> [runs=3] [night=1]` compares builds on a slow line with a slowed processor.
