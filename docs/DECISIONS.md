# Decisions

Taken by the conductor without asking Gökhan. Newest last.

| Date | Decision | Why |
|---|---|---|
| 2026-12-27 | Fonts are served from `public/fonts` instead of Google | same files, faster, and no visitor data goes to a third party |
| 2026-12-27 | Reference images are taken with all fonts loaded before the scene is built | legacy sometimes writes the board text with the fallback font, depending on which file arrives first |
| 2026-12-27 | The baseline is split into the sets `main`, `scene` and `portfolio` | each track can be measured before the page is put together |
| 2026-12-27 | Section ids, `#ozet` and saved setting keys stay as in legacy | old links and saved settings keep working, and the comparison needs no mapping |
| 2026-12-27 | Dev routes are compiled into a separate `build-dev/` for comparisons | the real build stays free of them |
