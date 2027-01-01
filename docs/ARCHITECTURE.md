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

- While something moves: `moveDraw()` renders into a multisample target with dynamic resolution `res`. Its shadows look like those of the refined image: `quick-shadows.ts` draws the depth of the scene from 16 points of the sun and 16 directions of the sky into one map, with one call per object, and every pixel averages what they see. How many of them are used follows the measured frame time (`quality.ts`, `detail`).
- At rest: `refine()` accumulates 32 jittered frames; `present()` blends the rough frame into the refined one.
- Things that change at rest (screens, LEDs, robot face) are on layer 1 and drawn over the refined image (`live()`). Do not reset accumulation for them: that caused the "shadows keep breaking" bug.
- The room is a full-screen quad behind the models; the floor receives real shadows and a small mirrored render.

## Test hooks

- Set `self.__still = 1` before load to stop the loop, then call `self.__frame(ms)` with your own clock to get repeatable screenshots.
- `self.__gl` is the scene API: `state()`, `info()`, `fine()`, `aux(4)` driving, `aux(5)` speaker, `pc()`, `face()`, `ask(n)`.
- Keep equivalent hooks in the new engine.

## Known traps

- `let gl` must exist before saved night/language settings are applied.
- Shadow radius below 0 also leaves out the fine surface grain. From -15 to 0 it asks for the soft shadows of the moving picture, below -15 for the old hard ones. Those are still used for the small mirrored picture at rest, without WebGL 2, and by the comparison with `legacy/` (`plainShadows`).
- Moving pictures are compared with their own settled picture: `node tests/shadows/measure.ts`. Frame times: `node tests/shadows/frame-time.ts`. How long until the scene is there: `node tests/shadows/start-time.ts`. Longer shaders show there first.
- iOS plays audio only after a tap; the audio context is created inside the click.
- `navigator.clipboard`, `localStorage` and pointer capture can throw. They are wrapped on purpose.

# How the React version is put together

- `src/scene/contract.ts`: everything React may call on the scene (`SceneApi`) and everything the scene reports (`SceneEvents`). React calls `render(motion, now)` from its own loop.
- `src/shell/site.ts`: what the sections below the first screen may use (`useSite`): language, texts, night mode, the box lock, quick view, sounds and the two "try it" actions.
- `src/content/types.ts`: projects and languages.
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

## Content

- Every text is JSON in `src/content/data/`. `content-check/schema.ts` is the only description of it: types, Turkish titles for the panel, length limits of texts drawn in the scene. `content-check/check.ts` adds what a schema cannot say (addresses, files that exist, references between lists).
- `vite.config.ts` checks the data and hands the site only what is published, so a hidden entry is in the repository but not in the page. Invalid data stops the build.
- Empty places (photo, CV, certificates and so on) leave nothing in the page.
- `/` is Turkish, `/en/` English; both are static pages with canonical and alternate links. `sitemap.xml` and `404.html` are made in the build.

## Admin panel

- `npm run admin` starts `admin/server/main.ts`: one server for the panel, one for the preview, both on 127.0.0.1 with free ports. The preview is the site in development mode with the unsaved content; pages and changes of content take turns, otherwise a page mixes old and new modules.
- The panel's page is built in memory from `admin/ui/`. The forms come from the schema (`SchemaForm.tsx`); a project on the site and a draft use the same form (`ProjectEntry.tsx`).
- Every request needs the token of this start and the right Host; every change also the right Origin. Files are written only into the content, media and drafts folders, through `admin/server/files.ts`. Git runs without a shell and with fixed arguments.
- "Gönder" works only on `develop`, only if nothing but content and media would be pushed, and never touches `main`.
- Tests: `npm run test:admin` (server, no browser) and `npm run test:panel` (everything in a browser). Both work in a temporary copy with a folder as its GitHub.
