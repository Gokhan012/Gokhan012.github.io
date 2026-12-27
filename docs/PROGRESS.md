# Progress

Read this first when a session starts. Then `docs/TASKS.md` and `docs/DECISIONS.md`.

Standing orders from Gökhan (2026-12-27): go through the whole plan without asking: shared ground, 1.3 and 1.6 in parallel, 1.4, 1.5, face slot, combined comparison, 1.7, then 2.2 and 2.1. Stop before 1.8; do not start 2.3 or phase 3. Never touch `main`, the Pages settings, the deploy job or `legacy/`. Never raise the 0.1% limit or weaken a test. No invented facts. Push `develop` and task branches regularly. If Antigravity stalls, take over its task after the other track. After three serious failed attempts, go back to the last green commit, write it down and continue elsewhere. At the end: one command that serves the production build on the local Wi-Fi with the address for the iPhone, and a report in Turkish (done, real check and comparison results, what Antigravity did and what was sent back, decisions, missing content, what nobody could verify).

## Done
- 1.1, 1.2, shared ground (1.2b). Baseline: 343 images, two runs differ by at most 0.0002% of pixels, 136 draw call counts equal.

## In progress
- 1.3 conductor, branch `task/1.3-scene`
- 1.6 Antigravity through Orca, branch `task/1.6-portfolio`

## Next
- 1.4, 1.5, robot face slot, `set=main` comparison, 1.7, 2.2, 2.1

## Open problems
- Legacy itself draws up to 108 calls in some transition frames (phone 2-3); the budget in `AGENTS.md` is 90. To be handled in 1.7.
