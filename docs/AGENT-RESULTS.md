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
