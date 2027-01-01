# Progress

Read this first when a session starts. Then `docs/TASKS.md` and `docs/DECISIONS.md`.

Standing orders from Gökhan (2026-12-27): go through the whole plan without asking: shared ground, 1.3 and 1.6 in parallel, 1.4, 1.5, face slot, combined comparison, 1.7, then 2.2 and 2.1. Stop before 1.8; do not start 2.3 or phase 3. Never touch `main`, the Pages settings, the deploy job or `legacy/`. Never raise the 0.1% limit or weaken a test. No invented facts. Push `develop` and task branches regularly. If Antigravity stalls, take over its task after the other track. After three serious failed attempts, go back to the last green commit, write it down and continue elsewhere. At the end: one command that serves the production build on the local Wi-Fi with the address for the iPhone, and a report in Turkish (done, real check and comparison results, what Antigravity did and what was sent back, decisions, missing content, what nobody could verify).

New orders (2027-01-01): Gökhan checked the production build on his PC, everything works. He tests on the iPhone later, so 1.8 stays open. Meanwhile, without asking: 2.3 to 2.7 in `docs/TASKS.md`. All limits above still hold; 2.3 is released, phase 3 is not.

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

## For the iPhone
- `npm run wifi` builds and serves on the local network; open the first "Network" address it prints (2026-12-28: http://192.168.1.229:4180). Windows Firewall blocks Node on networks marked "Public", and the network here is marked so; changing that is up to Gökhan.

## In progress
- 2.3, 2.4, 2.7: conductor. 2.5 and 2.6: Antigravity, branch `task/2.5-reload-contrast`.

## Open problems
- Turning the board by hand draws up to 95 calls on wide screens and driving the robot 91, as in legacy (the budget of 90 is for transitions).

## Missing content, for the final report
- New short English texts written by the conductor, to be read by Gökhan: "All settled" (CrewUp), "Home screen" (phone, screen readers only) and the 404 line.
- Own share pictures for the project pages: only the speaker has one, the others use the picture of the site.
- Longer texts for TanıKode, Fiksera, the turnstile, SmartCapture and the speaker; screenshots and dates of all projects; his role in each.
