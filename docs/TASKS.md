# Tasks

Status: `open`, `doing`, `review`, `done`. Only the conductor edits this file.

## Phase 1: move to React, looks identical (conductor only, no parallel work)

| ID | Task | Done when | Status |
|---|---|---|---|
| 1.1 | Scaffold app, `npm run check`, GitHub Actions workflow (check on every branch, Pages deploy manual only and from `main` only) | check passes on an empty page | review |
| 1.2 | Baseline screenshots of `legacy/` with the test hooks: 4 stops, 12 frames of each of the 4 transitions, the full page in parts, 430x860 at DPR 2 and 1440x810. `npm run baseline [folder]` recreates them, `npm run baseline:compare <a> <b>` compares two folders | images are **not** in the repo (`tests/baseline/images` is ignored); the scripts, the comparison helper with its unit test and `tests/baseline/manifest.txt` (hashes, browser, renderer) are; two runs match within 0.1% of pixels | review |
| 1.3 | Split `scene.js` into typed modules: `renderer`, `materials`, `room`, `models/{board,phone,robot,laptop}`, `transitions`, `picking`, `labels`, `api` | no module over 600 lines, baseline comparison passes | open |
| 1.4 | Port phone OS, robot face, laptop pages and audio to TypeScript | same screens as legacy | open |
| 1.5 | Page shell: header (stop nav at the top of the page, section links below it), first screen with the 3D scene that scrolls away with the page, stop changes by nav, autoplay or a "try it" button and never by scrolling, transition clock, no rendering while the first screen is out of view, night mode, language, opening, 404 page | reload at every stop and in the middle of the page works with every saved setting; scrolling never changes the stop | open |
| 1.6 | Portfolio page below the first screen, as components fed by `src/content`: about, projects with filter and demos, skills, education and experience, contact, plus quick view | text and behaviour match legacy; the page below works without WebGL | open |
| 1.7 | Compare performance with legacy (draw calls, frame time, bundle size) | not worse, budget met | open |
| 1.8 | Gökhan checks the build on his iPhone, then Settings > Pages > Source is switched to "GitHub Actions" and the deploy is started by hand | his yes | open |

## Phase 2: parallel work (starts after 1.8)

| ID | Task | Owner | Files | Status |
|---|---|---|---|---|
| 2.1 | A page per project at `/projeler/<slug>` and `/en/projects/<slug>`, prerendered, with its own title, description and share image | Antigravity A | `src/routes/project*`, `src/components/project/**`, `src/content/projects/**` | open |
| 2.2 | Behaviour tests: navigation, demos, language, night mode, reload, reduced motion, no WebGL; keyboard and contrast audit | Antigravity B | `tests/**` | open |
| 2.3 | Loading speed: compress models and images, preload order, measure on throttled mobile | Conductor | `public/**`, `src/scene/**` | open |

## Phase 3: later

- Real screenshots and videos of the projects (waiting for Gökhan)
- CV download, his role in each project (waiting for Gökhan)
- Three.js upgrade, on its own branch, judged only by baseline comparison
