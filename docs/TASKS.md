# Tasks

Status: `open`, `doing`, `review`, `done`. Only the conductor edits this file.

The plan runs through in this order without stopping: shared ground, 1.3 and 1.6 in parallel, 1.4, 1.5, 1.7, 2.2 and 2.1. It stops before 1.8. Current state: `docs/PROGRESS.md`. Decisions: `docs/DECISIONS.md`.

## Phase 1: move to React, looks identical

| ID | Task | Owner | Files | Done when | Status |
|---|---|---|---|---|---|
| 1.1 | Scaffold app, `npm run check`, GitHub Actions workflow (check on every branch, Pages deploy manual only and from `main` only) | Conductor | - | check passes on an empty page | done |
| 1.2 | Baseline screenshots of `legacy/`: `npm run baseline`, `npm run baseline:compare <a> <b>`; the images are not in the repo, `tests/baseline/manifest.txt` is | Conductor | `tests/baseline/**` | two runs match within 0.1% of pixels | done |
| 1.2b | Shared ground: baseline for night, English, close views, scene only and portfolio only, draw call record; contract types, tokens, fonts, dev routes | Conductor | contract files, see `AGENTS.md` | two full runs match, check passes | done |
| 1.3 | Split `scene.js` into typed modules: `renderer`, `materials`, `room`, `models/{board,phone,robot,laptop}`, `transitions`, `picking`, `labels`, `api`. Phone, face and laptop drawing code still comes from `legacy/` through one adapter | Conductor | `src/scene/**`, `src/routes/dev-scene.tsx` | no module over 600 lines; `set=scene` comparison passes; draw calls equal | done |
| 1.4a | Port the robot's face engine. Brief: `docs/handoff/1.4a-robot-face.md` | Antigravity | `src/face/**` except `contract.ts`, `tests/unit/face/**` | `npm run face:compare` has 0 failed scenes, check passes | done |
| 1.4b | Port phone OS, question demo and sound effects to TypeScript, use the new face in the scene, fill the robot face slot, texts to `src/content` | Conductor | `src/scene/**`, `src/audio/**`, `src/content/**`, `src/demos/robot-face/**` | `set=scene` comparison passes, nothing loaded from `legacy/` | done |
| 1.5 | Page shell: header (stop nav at the top of the page, section links below it), first screen with the 3D scene that scrolls away with the page, stop changes by nav, autoplay or a "try it" button and never by scrolling, transition clock, no rendering while the first screen is out of view, night mode, language, opening, 404 page | Conductor | `src/shell/**`, `src/components/{header,stage}/**`, `src/routes/**` | reload at every stop and in the middle of the page works with every saved setting; scrolling never changes the stop; `set=main` comparison passes | done |
| 1.6 | Portfolio page below the first screen: about, projects with filter and demos, skills, education and experience, contact, quick view. Brief: `docs/handoff/1.6-portfolio.md` | Antigravity | `src/components/{portfolio,quick-view}/**`, `src/demos/**`, `src/content/projects/**`, `src/content/i18n/portfolio.*.ts`, `tests/unit/portfolio/**`, `tests/e2e/portfolio/**` | `set=portfolio` comparison passes, keyboard use works, check passes | done |
| 1.7 | Compare performance with legacy (draw calls, frame time, bundle size) | Conductor | - | not worse, budget met | done |
| 1.8 | Gökhan checks the build on his iPhone, then Settings > Pages > Source is switched to "GitHub Actions" and the deploy is started by hand | Gökhan | - | his yes | open |

## Phase 2: parallel work (2.2 and 2.1 follow 1.7, 2.3 waits for Gökhan)

| ID | Task | Owner | Files | Status |
|---|---|---|---|---|
| 2.1 | A page per project at `/projeler/<slug>` and `/en/projects/<slug>`, prerendered, with its own title, description and share image. Only text that is already in `src/content` | Conductor | `src/routes/project*`, `src/components/project/**`, `src/routes.ts`, `src/content/**` | doing |
| 2.2 | Behaviour tests and accessibility audit. Brief: `docs/handoff/2.2-tests-accessibility.md` | Antigravity | `tests/e2e/a11y/**`, `tests/unit/**` | doing |
| 2.3 | Loading speed: compress models and images, preload order, measure on throttled mobile | Conductor | `public/**`, `src/scene/**` | open |

## Phase 3: later

- Real screenshots and videos of the projects (waiting for Gökhan)
- CV download, his role in each project (waiting for Gökhan)
- Three.js upgrade, on its own branch, judged only by baseline comparison
