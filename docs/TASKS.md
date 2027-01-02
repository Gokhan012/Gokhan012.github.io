# Tasks

Status: `open`, `doing`, `review`, `done`. Only the conductor edits this file.

Now: phase 4, ordered by Gökhan on 2027-01-01 (`docs/handoff/orders-2027-01.md`). Roles and review: "Team" in `AGENTS.md`. 1.8 waits for Gökhan. Current state: `docs/PROGRESS.md`. Decisions: `docs/DECISIONS.md`.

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

## Phase 2: parallel work

| ID | Task | Owner | Files | Status |
|---|---|---|---|---|
| 2.1 | A page per project at `/projeler/<slug>` and `/en/projects/<slug>`, prerendered, with its own title, description and share image. Only text that is already in `src/content` | Conductor | `src/routes/project*`, `src/components/project/**`, `src/routes.ts`, `src/content/**` | done |
| 2.2 | Behaviour tests and accessibility audit. Brief: `docs/handoff/2.2-tests-accessibility.md` | Antigravity | `tests/e2e/a11y/**`, `tests/unit/**` | done |
| 2.3 | Loading speed: compress models and images, preload order, measure on throttled mobile | Conductor | `public/**`, `src/scene/**`, `src/root.tsx`, `tests/speed/**`, `tests/baseline/**`, package files | done |
| 2.4 | Behaviour tests in Playwright WebKit too, at iPhone size with touch. This is not Safari on iOS | Conductor | `playwright.config.ts`, existing tests, faults in `src/**`, CI | done |
| 2.5 | Reload at each of the 4 stops, day and night, both languages. Brief: `docs/handoff/2.5-reload-and-scene-contrast.md` | Antigravity | `tests/e2e/reload.spec.ts` | done |
| 2.6 | Contrast of the text over the 3D scene, measured in screenshots. Same brief. Repairs in the styles: conductor | Antigravity | `tests/e2e/a11y/scene-contrast.spec.ts`, `tests/unit/a11y/pixels*.ts` | done |
| 2.7 | A clear link to each project's page on the home page, in the existing button style, both languages | Conductor | `src/components/portfolio/ProjectsSection.*`, `src/content/i18n/portfolio.*.ts`, `tests/e2e/project-pages.spec.ts` | done |

## Phase 4: quality, content as data, new places, admin panel

| ID | Task | Owner | Files | Status |
|---|---|---|---|---|
| 4.1 | Codex in the team: roles, review rules, record | Conductor | `CLAUDE.md`, `AGENTS.md`, `docs/**` | done |
| 4.2 | Review of `develop` from scratch and repeated WebKit installation in CI. Brief: `docs/handoff/4.2-review.md` | Codex | reads everything; writes `docs/reviews/4.2-develop.md`, `.github/workflows/ci.yml` (browser job only) | done |
| 4.3 | Contrast of driving, robot face, questions, laptop details and speaker. Brief: `docs/handoff/4.3-close-view-contrast.md` | Antigravity | `tests/e2e/a11y/close-contrast.spec.ts`, `tests/e2e/a11y/contrast-tools.ts`, `tests/e2e/a11y/scene-contrast.spec.ts` | done |
| 4.4 | Graphics memory on the phone: list, peak per transition, lower it | Conductor | `src/scene/**`, `tests/speed/**` | done |
| 4.5 | What the 8 seconds until the scene is ready are spent on; fix the largest item | Conductor | `src/scene/**`, `public/scene/**`, `tests/speed/**` | done |
| 4.6 | Content as JSON with one schema. Brief: `docs/handoff/4.6-content-data.md` | Codex; scene texts and integration: conductor | listed in the brief; nothing in `src/scene/**`, `src/shell/**` | done |
| 4.7 | New places on the site, gallery, sitemap, `/en/` | Antigravity components (`src/components/gallery/**`, `src/components/portfolio/extra/**`), conductor routes and integration | as named | done |
| 4.8 | Local admin panel. Brief: `docs/handoff/4.8-admin.md` | Codex server, Antigravity panel, conductor integration | `admin/**`, split in the brief | done |
| 4.9 | Tests take expected texts and orders from the content | Antigravity | test files named in the task | done |
| 4.10 | Tour through the panel as Gökhan would use it | Antigravity | `docs/reviews/4.10-panel-tour.md` | done |
| 4.11 | Review of the panel, the new places and the changed tests | Codex | `docs/reviews/4.11-panel-and-places.md`, `4.12-second-round.md` | done |

## Phase 5: shading

Order of 2027-01-01: moving and settled pictures look the same to the eye.

| Id | Task | Owner | Files | State |
|---|---|---|---|---|
| 5.1 | Soft shadows while something moves, equal in darkness to the settled ones, steps by frame time, no visible change when the picture settles. Checks: `tests/shadows/measure.ts`, settled frames within 0.1% of legacy, at most 90 draw calls in transitions, at most 10 MB more graphics memory | Conductor | `src/scene/**`, `tests/shadows/**`, `tests/baseline/capture.ts` | done |
| 5.2 | Review of 5.1 | Codex | `docs/reviews/5.1-shadows.md` | done, two rounds |
| 5.3 | Cheaper smooth shadows where the processor has to draw; GitHub green again | Conductor | `src/scene/**`, `tests/shadows/**` | in work, see the end of `docs/PROGRESS.md` |

## Phase 3: later

- Three.js upgrade, on its own branch, judged only by baseline comparison
