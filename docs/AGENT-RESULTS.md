# Agent results

Kept by the conductor, one line per finished task. After every five tasks the split of work is adjusted from it.

"Real" counts findings that were reproduced or proven from the code, "false" the rejected ones (reasons in `docs/DECISIONS.md`).

| Task | Agent | Kind of task | First time? | Findings real / false | Note |
|---|---|---|---|---|---|
| 1.4a | Antigravity | port of a drawing engine | sent back once | - | names were still Turkish |
| 1.6 | Antigravity | page sections and demos | sent back once | - | broken download not handled, wrong heights, too many renders |
| 2.2 | Antigravity | browser tests, accessibility | sent back once | 1 / 0 | six gaps |
| 2.5, 2.6 | Antigravity | browser tests, measuring | sent back once | 1 / 20 | took the edge of the header dot for letters |
