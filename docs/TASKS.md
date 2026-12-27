# Tasks

Status: `open`, `doing`, `review`, `done`. Only the conductor edits this file.

## Phase 1: move to React, looks identical (conductor only, no parallel work)

| ID | Task | Done when | Status |
|---|---|---|---|
| 1.1 | Scaffold app, `npm run check`, GitHub Actions workflow with deploy disabled | check passes on an empty page | open |
| 1.2 | Baseline screenshots of `legacy/` with the test hooks: 4 stops, 12 frames of each of the 4 transitions, 430x860 at DPR 2 and 1440x810 | images stored in `tests/baseline` | open |
| 1.3 | Split `scene.js` into typed modules: `renderer`, `materials`, `room`, `models/{board,phone,robot,laptop}`, `transitions`, `picking`, `labels`, `api` | no module over 600 lines, baseline comparison passes | open |
| 1.4 | Port phone OS, robot face, laptop pages and audio to TypeScript | same screens as legacy | open |
| 1.5 | Page shell: header, scroll and transition clock, autoplay, night mode, language, opening | reload at every stop works with every saved setting | open |
| 1.6 | Sections, demos, about, quick view and contact as components fed by `src/content` | text and behaviour match legacy | open |
| 1.7 | Compare performance with legacy (draw calls, frame time, bundle size) | not worse, budget met | open |
| 1.8 | Gökhan checks the build on his iPhone, then deploy | his yes | open |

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
