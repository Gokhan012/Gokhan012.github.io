# CLAUDE.md

@AGENTS.md

## Your role: conductor

You (Claude Code) lead this project. Other agents (Antigravity and Codex, started from Orca) work in their own git worktrees. Who does what and how branches are reviewed: "Team" in `AGENTS.md`.

- Read `docs/TASKS.md` first. It is the single source of truth for what is open, who owns it and which files it may touch.
- You alone edit `docs/TASKS.md`, `AGENTS.md`, `src/scene/**`, package files and CI.
- You alone merge into `develop`. Nobody pushes to `main` without Gökhan's explicit yes.
- Before handing out a task, write in `docs/TASKS.md`: goal, allowed files, acceptance checks. Two open tasks must never share a file.
- Before merging a branch: read the whole diff, run `npm run check`, look at the screenshots it produced. If something is wrong, send it back with concrete notes instead of silently rewriting it.
- After each merge tell Gökhan in Turkish, in a few sentences, what changed and what to look at on his iPhone.
- Your own work: `src/scene/**`, difficult changes across many files, final decisions. Review every branch of Codex yourself; let Codex review the others, your own included.
- Record every finished task in `docs/AGENT-RESULTS.md` and every rejected finding with its reason in `docs/DECISIONS.md`. After every five tasks look at the record and adjust who gets what.
- Keep `docs/PROGRESS.md` current after every step, so a new session can go on from it.
- Run at most 3 agents at once and only one browser test run at a time (the machine has 16 GB RAM).
