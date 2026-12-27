# Progress

Read this first when a session starts. Then `docs/TASKS.md` and `docs/DECISIONS.md`.

Standing orders from Gökhan (2026-12-27): go through the whole plan without asking: shared ground, 1.3 and 1.6 in parallel, 1.4, 1.5, face slot, combined comparison, 1.7, then 2.2 and 2.1. Stop before 1.8; do not start 2.3 or phase 3. Never touch `main`, the Pages settings, the deploy job or `legacy/`. Never raise the 0.1% limit or weaken a test. No invented facts. Push `develop` and task branches regularly. If Antigravity stalls, take over its task after the other track. After three serious failed attempts, go back to the last green commit, write it down and continue elsewhere. At the end: one command that serves the production build on the local Wi-Fi with the address for the iPhone, and a report in Turkish (done, real check and comparison results, what Antigravity did and what was sent back, decisions, missing content, what nobody could verify).

## Done
- 1.1, 1.2, shared ground (1.2b). Baseline: 343 images, two runs differ by at most 0.0002% of pixels, 136 draw call counts equal.

- 1.6 merged (Antigravity). Sent back once: a failed demo download broke the page, reserved heights were wrong, the turnstile demo re-rendered 30 times a second. Portfolio comparison: 45 images, 0 failed, worst 0.0027%.
- GitHub was red after that merge although the local check passed: on Linux one Fiksera text wraps differently at 390 px. Fixed by letting the text hold its own place.
- 1.3 is finished on `task/1.3-scene`: fully typed, largest module 487 lines, scene comparison 136 images, 0 failed, worst 0.0010%, draw calls equal.

## In progress
- 1.3: side-by-side comparison of driving and touching with legacy, then `npm run check` and merge
- 1.4a Antigravity, branch `task/1.4a-face`, measured by `npm run face:compare`

## Next
- 1.4b, 1.5 (also write the test: use a demo, switch the language, its state stays), robot face slot, `set=main` comparison, 1.7, 2.2, 2.1

## Open problems
- Legacy itself draws up to 108 calls in some transition frames (phone 2-3); the budget in `AGENTS.md` is 90. To be handled in 1.7.
- `Stage.resize` reads the element height every frame. To be handled in 1.7.

## Missing content, for the final report
- English for "Ödeşildi" (CrewUp settled) and for the names in the robot's face show
