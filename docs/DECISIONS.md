# Decisions

Taken by the conductor without asking Gökhan. Newest last.

| Date | Decision | Why |
|---|---|---|
| 2026-12-27 | Fonts are served from `public/fonts` instead of Google | same files, faster, and no visitor data goes to a third party |
| 2026-12-27 | Reference images are taken with all fonts loaded before the scene is built | legacy sometimes writes the board text with the fallback font, depending on which file arrives first |
| 2026-12-27 | The baseline is split into the sets `main`, `scene` and `portfolio` | each track can be measured before the page is put together |
| 2026-12-27 | Section ids, `#ozet` and saved setting keys stay as in legacy | old links and saved settings keep working, and the comparison needs no mapping |
| 2026-12-27 | Dev routes are compiled into a separate `build-dev/` for comparisons | the real build stays free of them |
| 2026-12-27 | Only one close view can be open at a time | legacy lets some of them overlap by accident, which nobody can want |
| 2026-12-27 | An item in the gripper stays in the hand when the robot is called back | in legacy it jumps |
| 2026-12-27 | Laptop pages and the speaker loop were ported with 1.3 instead of 1.4 | they were needed to type the scene |
| 2026-12-27 | The night ground colour is in `tokens.css` | the page needs it before the scene has loaded |
| 2026-12-27 | Prettier is used only from outside the project | no extra dependency |
| 2026-12-28 | The face port is compared pixel by pixel with legacy, both with the same random numbers | the engine depends on nothing but random numbers and the clock, so no tolerance is needed |
| 2026-12-28 | A fault of legacy is not ported: the face throws after 45 seconds without a visitor | it is an error, not a behaviour |
| 2026-12-28 | Parts of the face engine the site never uses are left out | less code to load |
