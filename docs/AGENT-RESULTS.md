# Agent results

Kept by the conductor, one line per finished task. After every five tasks the split of work is adjusted from it.

"Real" counts findings that were reproduced or proven from the code, "false" the rejected ones (reasons in `docs/DECISIONS.md`).

| Task | Agent | Kind of task | First time? | Findings real / false | Note |
|---|---|---|---|---|---|
| 1.4a | Antigravity | port of a drawing engine | sent back once | - | names were still Turkish |
| 1.6 | Antigravity | page sections and demos | sent back once | - | broken download not handled, wrong heights, too many renders |
| 2.2 | Antigravity | browser tests, accessibility | sent back once | 1 / 0 | six gaps |
| 2.5, 2.6 | Antigravity | browser tests, measuring | sent back once | 1 / 20 | took the edge of the header dot for letters |
| 4.2 | Codex | review of `develop` | yes | 3 / 0 | two fingers on the model (medium), two fingers on the crop frame (low), old settings after "back" (low); nothing invented |
| 4.2 | Codex | CI | sent back twice | - | time limit too short; then repeating alone did not cure the hang. It reported the failed run openly |
| 4.2b | Antigravity | reproducing findings | yes | - | F1 and F2 reproduced with measured values, F3 confirmed by reading and said so |
| 4.3 | Antigravity | measuring, tests | sent back once | 15 groups / 0 | the first version compared copied colours instead of the drawn ones |
| 4.7a | Antigravity | new components | yes | - | one wish for later: moving a zoomed picture |
| 4.3 to 4.5 | Codex | review of the conductor | yes | 3 / 0 | black pictures after a lost graphics context, and two cases where a button pressed early did nothing; all repaired with tests |
| 4.3 to 4.5, round 2 | Codex | review of the conductor | yes | 2 / 0 | other project on the laptop than in the text after a rebuild; a question opened out of sight; both repaired with tests |
| 4.3 to 4.5 | Antigravity | tour in the browser | yes | 2 / 0 | "Bardak" wider than its button at 390 px, "About me" on two lines at 960 px; both repaired with tests |
| 4.6 | Codex | data model, schema, build check | sent back once | - | five small points (a CV per language, hidden entries out of the bundle, clearer messages); the structure was right at once, 437 images equal |
| 4.8 server | Codex | local server, tests | yes | - | careful with folders, token and git; hit its usage limit at the end, the work was pushed before |
| 4.8 panel | Antigravity | panel, forms | sent back twice | - | 15 points, then 3; after joining it with the server the conductor found missing fields (scene labels, project and draft fields), lost alternative texts and pictures that did not show |
| 4.9 | Antigravity | tests that follow the content | yes | 1 / 0 | tried with changed content; led to a real fault (amounts with 15 decimals) |
| 4.10 | Antigravity | tour through the panel | yes | 7 / 0 | one high: error page in the preview of a draft |
| 4.11 | Codex | review of panel, places and the conductor | yes | 8 / 0 | three high: typed text lost while saving, a draft overwritten by a second window; said clearly what it only read |
| 4.12 | Codex | second round of the same review | yes | 6 / 0 | races between two windows and slow answers; one weak spot in a test of the conductor |
| 5.2 | Codex | review of the conductor, scene | yes | 10 / 2 | two rounds. Best find: no valid map on devices with small textures. Its full run showed the WebKit failures and it said openly that it could not name the cause; the conductor found it (shaders took 7 s longer to prepare) |
| 5.3 | Codex | two short reviews of the conductor | yes | 3 / 0, two left on purpose | third: a second scene with only WebGL 1 in the same page would have failed. Right from the code and fixed; not reachable today, every page change loads a new document |

Adjusted after these tasks:
- Codex: reviews and servers stay with it. Over five reviews none of its 22 findings was false, so Antigravity reproduces only what the code does not prove.
- Antigravity: strong in tours, measuring and single components. Large screens with much state come back incomplete when the server is not there yet: in future it gets the real server or smaller parts.
- Conductor: joins both sides and always tries the result with a real browser before the review.
