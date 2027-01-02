# Progress

Read this first when a session starts. Then `docs/TASKS.md` and `docs/DECISIONS.md`.

Standing orders from Gökhan (2026-12-27): go through the whole plan without asking: shared ground, 1.3 and 1.6 in parallel, 1.4, 1.5, face slot, combined comparison, 1.7, then 2.2 and 2.1. Stop before 1.8; do not start 2.3 or phase 3. Never touch `main`, the Pages settings, the deploy job or `legacy/`. Never raise the 0.1% limit or weaken a test. No invented facts. Push `develop` and task branches regularly. If Antigravity stalls, take over its task after the other track. After three serious failed attempts, go back to the last green commit, write it down and continue elsewhere. At the end: one command that serves the production build on the local Wi-Fi with the address for the iPhone, and a report in Turkish (done, real check and comparison results, what Antigravity did and what was sent back, decisions, missing content, what nobody could verify).

New orders (2027-01-01): Gökhan checked the production build on his PC, everything works. He tests on the iPhone later, so 1.8 stays open. 2.3 to 2.7 in `docs/TASKS.md` were done without asking. All limits above still hold.

Newest orders (2027-01-01, later): parts A to E, full text in `docs/handoff/orders-2027-01.md`. They release the work of phase 4 in `docs/TASKS.md`. The limits there and above hold.

## Done
- 1.1, 1.2, shared ground (1.2b). Baseline: 343 images, two runs differ by at most 0.0002% of pixels, 136 draw call counts equal.

- 1.6 merged (Antigravity). Sent back once: a failed demo download broke the page, reserved heights were wrong, the turnstile demo re-rendered 30 times a second. Portfolio comparison: 45 images, 0 failed, worst 0.0027%.
- GitHub was red after that merge although the local check passed: on Linux one Fiksera text wraps differently at 390 px. Fixed by letting the text hold its own place.
- 1.3 merged: fully typed scene, no module over 600 lines.
- 1.4a merged (Antigravity): the robot's face, 46 scenes compared with legacy, 0 pixels off. Sent back once: many names were still Turkish.
- 1.4b and 1.5 (branch `task/1.4b-phone`): phone, question demo, sounds, header, first screen, opening, 404. Nothing is loaded from `legacy/` any more, except by the dev-only face comparison.
- 1.7: whole page `set=main` 162 images, 0 failed, worst 0.0081%; `set=scene` 230 images, 0 failed, worst 0.0010%, most draw calls in a transition 85 (legacy 108). First route 141.9 KB gzip (budget 150). Script time per frame in transitions, processor slowed 4x, measured twice in both orders: median 4-24 ms, legacy 15-39 ms. At rest and scrolled away: 0 draw calls.
- 2.1 merged: 16 project pages (`/projeler/<slug>/`, `/en/projects/<slug>/`), 70 browser tests green here and on GitHub (four machines).
- 2.2 merged (Antigravity, sent back once with six gaps): keyboard, contrast, names, language, small screens, touch targets, saved settings. It found that Tab reached the pause button and "Aşağı in" before the texts above them; repaired.
- Final results: `npm run check` passed (40 unit, 90 browser tests), GitHub green. Comparisons: main 162, scene 230, portfolio 45 images, 0 failed; worst 0.0081%, 0.0010%, 0.0027%.

- 2.4: the browser tests also run in Playwright WebKit at the size of an iPhone 16 Plus with touch, here and on GitHub. This is not Safari on iOS. Five faults of the page found and repaired: every reload kept some 300 MB of graphics memory in this engine until the page crashed (after 8 reloads 3.2 GB, now steady near 0.9 GB; `tests/e2e/leave.spec.ts` guards it); the focus was lost after closing the quick view by tap; the page was measured inside a resize callback; a reload right after scrolling lost the place on the page. The fifth is in every browser: after two quick choices of a stop, a tap on an app opened and closed it at once, and "drive" or "show" did nothing; now the wish waits for the scene.
- 2.5 (Antigravity): reload at each stop, day and night, both languages (16 cases), during a transition and in the middle of the page, in Chromium (phone, desktop) and WebKit.
- 2.6 (Antigravity, sent back once): contrast of everything over the 3D scene, from screenshots. Nothing is below WCAG AA, so no style was changed. Lowest text, over several runs: 4.67 (robot label, desktop, day; needed 4.5), 5.45 on the phone. The 20 findings of the first version were the edge of the gold dot in the header, taken for letters. Close views (driving, face show, question) are not measured.
- 2.7: a button "Proje sayfası" / "Project page" on every card.
- 2.3, slow phone line and processor slowed 4x, before -> after. Day, median of 5: text 1.31 -> 1.03 s, scene 9.94 -> 7.92 s, opening over 12.34 -> 10.28 s, 1403 -> 1105 KB. Night, median of 3: text 1.12 -> 1.35 s, scene 10.57 -> 8.73 s, opening over 12.96 -> 11.13 s, 1527 -> 1079 KB. The time of the text varies by about 0.3 s between runs, so it did not really change.
- Last full check: 53 unit tests and 175 browser tests passed, none skipped.
- GitHub: installing a browser sometimes hung for up to 15 minutes. It now tries again by itself (`.github/scripts/install-browser.sh`): the cause was the Ubuntu mirror azure.archive.ubuntu.com; seen once in three runs, recovered by itself.
- Comparisons after all of this: main 162, scene 230, portfolio 45 images, 0 failed; worst 0.0081%, 0.0010%, 0.0027%, as before.

Phase 4. Part B is merged (4.2 to 4.5). Comparison of the final build: main 162, scene 230, portfolio 45 images, 0 failed, worst 0.0631%, 0.0635%, 0.0027%; no image with more draw calls than before:
- 4.2: Codex found three faults, all real, all repaired with tests: a second finger took the model or the crop frame from the first; a page brought back by "back" kept old settings.
- 4.3: every close view and every text on the small screens measured (888 drawn texts). Header over the robot head and the laptop, driving keys and 15 groups of small texts were below AA; all repaired.
- 4.4: graphics memory 248 -> 183 MB at rest, 162 MB in every transition (`node tests/speed/memory.ts`). Canvases in main memory 72 -> 25 MB.
- 4.5: `node tests/speed/profile.ts` shows where the time goes. Largest part: 280 KB of robot and speaker before the first picture. Now they come after it: scene 6.95 -> 5.25 s, opening over 9.35 -> 7.64 s (median of 3, same session).
- Two rounds of review by Codex and a tour by Antigravity: 7 findings, all real, all repaired with tests. The scene is now built again when the browser takes the graphics card away, also while it is being built.
- GitHub has no graphics card and is slow: four tests there depended on time and were repaired without raising a limit.
- Part C (4.6, Codex) is merged: all texts are JSON in `src/content/data/`, checked by one schema (`content-check/`) in the site, the build and later the panel. Invalid data stops the build with file, field and reason in Turkish. 437 images compared, 0 failed.
- Parts D and E are merged. Full check: 131 unit tests, 3 server tests, the panel from start to end, 263 browser tests. Comparison: main 162, scene 230, portfolio 45 images, 0 failed, worst 0.0631%, 0.0635%, 0.0027%.
- Final state, slow line and processor slowed 4x, median of 3, before phase 4 -> now. Day: text 1.07 -> 1.16 s, scene 8.33 -> 6.11 s, opening over 10.72 -> 8.50 s. Night: text 1.42 -> 1.19 s, scene 8.01 -> 5.80 s, opening over 10.41 -> 8.20 s. (The computer was busier than in the 4.5 measurement; only the two numbers of a pair compare.) Graphics memory 183 MB at rest, 162 MB in every transition, day and night. First route 145.6 KB gzip.
- Part D (4.7): photo, CV per language, LinkedIn, "what I am looking for", languages, certificates, dates, and per project role, team, dates, links, pictures and video. Nothing is shown while empty. `/en/`, `sitemap.xml`.
- Part E (4.8): the panel, `npm run admin`, guide `docs/ADMIN.md`. `npm run test:panel` does everything in a browser against a local test repository. A tour (4.10) and two rounds of review (4.11, 4.12) found 21 things, all real, all repaired.
- 4.9: the tests follow the content. With every text changed, projects reversed and entries removed, 174 of 174 browser tests passed.

## For the iPhone
- `npm run wifi` builds and serves on the local network; open the "Network" address marked "Wi-Fi" (2027-01-01: http://10.69.64.237:4180; it changes with the network). Windows Firewall blocks Node on networks marked "Public", and the network here is marked so; changing that is up to Gökhan.

## Next
- 1.8: Gökhan checks the build on his iPhone.
- Phase 4 (parts A to E) is done. Gökhan fills the empty places with `npm run admin`.
- Running workers: `orca orchestration worker-list`.

## Open problems
- Turning the board by hand draws up to 95 calls on wide screens and driving the robot 91, as in legacy (the budget of 90 is for transitions).

## Missing content, for the final report
- New short English texts written by the conductor, to be read by Gökhan: "All settled" (CrewUp), "Home screen" (phone, screen readers only), the 404 line, "Project page", and the headings of the new places (`texts.portfolio.extras`).
- Own share pictures for the project pages: only the speaker has one, the others use the picture of the site.
- Empty places for the panel: photo, CV (Turkish, English), LinkedIn, "what I am looking for", languages, certificates; start and end of the two entries under education and experience; for all eight projects role, team, dates, pictures, video; links except CrewUp and SmartCapture.
- Longer texts for TanıKode, Fiksera, the turnstile, SmartCapture and the speaker; screenshots and dates of all projects; his role in each.

Phase 5 (order of 2027-01-02: moving and settled pictures look the same). 5.1 is done, reviewed in two rounds by Codex:
- Difference between a moving and a settled picture in the shadows (0-255, 208 moments, `tests/shadows/measure.ts`): mean 9.50 -> 3.57, darkness +7.83 -> +0.43, largest spot on average 38.6 -> 17.3. Largest change from frame to frame while it settles: 7.9, a lamp on the board. At the lowest step of quality the same lamp changes by 8.2. The largest single spot (114.3 -> 91.5) is the near laptop getting out of focus, not a shadow.
- Settled pictures against legacy: 437 images, 0 failed, worst 0.0635%, as before. Most draw calls in a transition 85 -> 73.
- Frame with graphics card on this PC at 430x932, factor 3: 1.6-2.0 -> 3.0-3.7 ms; processor slowed 4x: 2.9-3.9 -> 5.0-6.4 ms. Graphics memory 183.5 -> 191.2 MB at rest.
- The scene arrives 1.1 s sooner (3.5 -> 2.4 s, `tests/shadows/start-time.ts`): shaders are prepared side by side.
- Full check: 131 unit, 263 browser tests, panel and admin tests passed. Not tested on a real iPhone.

## Stopped here on 2027-01-02, Gökhan goes on the next day
- 5.1 is merged into `develop` (e1aef0b) and pushed. `main` is untouched. All local checks passed with a graphics card, but GitHub is RED for `develop`: its machines have none, there the processor draws the scene and tests run out of time.
- 5.3 (branch `task/5.3-slow-devices`, not merged) repairs that. Its first version (0f53b18: one shadow map per light with a wide filter, chosen while drawing) left 4 tests red on GitHub, all desktop, one job of 20: `reload.spec.ts:113` (tr and en, day), `scene-arrival.spec.ts:126` and `:158`. Measured here without a graphics card at 1440x810, before 5.1 -> first version: settled pass about 245 -> 320 ms, moving frame about 310 -> 480 ms. Likely cause: such drawing works through every branch of a shader, taken or not.
- Second version, in the last commit of the branch, NOT TESTED, only the type check passed: the choice is made when the shaders are put together (`SOFT_SHADOWS` in `shaders.ts`, `softShadows()` in `renderer.ts`), so each device gets only its own filter.
- Next steps:
  1. Lint and prettier (width 120). Build with `DEV_ROUTES=1`, then compare the times with `tests/shadows/tmp-soft.ts <build folder> ...` against a build of 0a2812f (before 5.1). Delete that file afterwards.
  2. Look at the 16 sample filter: `node tests/shadows/measure.ts processor=yes` (it will report FAIL for darkness, that is known). Then without `processor`: must stay at mean 3.57, dark 0.43.
  3. Comparison with legacy (437 images, 0 failed, worst 0.0635%), frame times, `npm run check`, and the two test files above with `SOFTWARE_GL=1`.
  4. Correct the entries of 5.3 in `docs/DECISIONS.md` if the filter changes again. Push the branch, wait for GitHub to be green, a short review by Codex (the earlier one covers the first version only), merge into `develop`, push.
  5. Final report to Gökhan in Turkish. Crops before and after: `tests/baseline/runs/golge-kesitleri/` (20 pictures, ignored by git).
