# Rules for every agent

Personal website of Gökhan Arda. One continuous 3D scene turns a circuit board into a phone, then a robot, then a laptop; this animation fills only the first screen and scrolls away with it. Below it is a normal personal portfolio: about, projects with small demos, skills, education and experience, contact.

`legacy/` holds the finished, working vanilla version. It is the reference for look, motion and text. Never edit it; delete it only when Gökhan says so.

## Team

- Conductor (Claude Code): `src/scene/**`, difficult changes across many files, final decisions, merging
- Codex: typed logic outside the scene, local servers, tests, performance, build and CI, bug hunting. Package files or CI only when its task says so
- Antigravity: pages, components, styling, content, checks in a real browser

Review, at most two rounds per branch:

1. Codex reviews every branch it did not write. For each finding: file, line, how to reproduce, severity (high, medium, low), and whether it was reproduced or only read from the code. No findings is a good answer.
2. Antigravity tries to reproduce each finding and says "reproduced" or "not reproduced" with what it did.
3. The conductor decides and fixes only what was reproduced or can be proven from the code. Rejected findings go into `docs/DECISIONS.md` with the reason.

The conductor reviews the branches of Codex. Results per agent: `docs/AGENT-RESULTS.md`.

## Stack

- React 19, TypeScript (strict), Vite, React Router in framework mode with `ssr: false` and `prerender`, so every route ships as static HTML
- Three.js pinned to `0.128.0`. Do not upgrade it outside the dedicated task: shadow, colour and render-target code depends on this version
- Plain Three.js inside one React component. No React Three Fiber
- CSS Modules plus one `tokens.css`. No UI kit, no CSS framework
- Playwright for screenshots and behaviour, Vitest for pure logic
- Hosting: GitHub Pages at https://gokhan012.github.io/ through GitHub Actions
- Node LTS on Windows; scripts must work in PowerShell

Check the installed version's docs before using an API you are not sure about. Add a dependency only if the task says so.

## Layout

```
src/
  routes/        one file per route
  shell/         language, night mode and the contract between the page parts (conductor only)
  components/    header, sections, quick view, contact
  demos/         one folder per project demo
  content/       data/*.json (every text, both languages), raw.ts, published.ts (what visitors may see)
  scene/         3D engine, no React imports except SceneCanvas.tsx
  audio/         sound effects
  styles/        tokens.css, global.css
content-check/   the one schema of the content, used by site, panel and build; sitemap and 404
admin/           local panel (server/, ui/, api.ts is their contract); drafts/ is ignored by git
public/          media/ (uploads), models, room images, fonts, icons
tests/
docs/
legacy/
```

## Hard rules

1. React never re-renders per frame. The scene owns its own loop and talks to React through a small typed event/API object.
2. The page must be readable and usable when WebGL fails, and with `prefers-reduced-motion`.
3. All visible text comes from `src/content/data/*.json`, in Turkish and English. Turkish is the default. A new field goes into `content-check/schema.ts` with a Turkish title, and has to appear in the panel (`npm run test:panel` looks for every field). Tests take expected texts from the data: Gökhan changes them in the panel.
4. Do not invent facts, numbers, dates, clients or roles. If something is missing, list it for Gökhan. Demos are labelled as small samples.
5. This repo is public. Only add work history, people's names or contact details that are already in `legacy/` or that Gökhan gives as final text.
6. No third-party logos, no one-to-one copies of real products. The board is "GÖKHAN KART", the devices carry a "GA" mark.
7. Gökhan rejected these, do not bring them back: blue light waves, particle effects, parts flying apart, objects that grow or shrink into each other, visible swaps, a 3D scene that follows the visitor while scrolling the page, plain flat backgrounds, plastic-looking models.
8. No secrets in the repo. No analytics or trackers.
9. Reloading in the middle of the page, with night mode or English saved, must work. This broke once.
10. Nothing of `admin/` may reach the production build (`npm run test:admin` proves it), and the panel never runs text from a form in a shell.

## Performance budget (iPhone 16 Plus is the main device)

- Transitions: at most 90 draw calls
- No layout reads after style writes in the frame loop; no allocations per frame in hot paths
- No render work while nothing changes, while the scene is off screen, or while a dialog covers it
- JavaScript without Three.js: under 150 KB gzip on the first route
- The scene chunk loads after the text is visible

## Working method

- One task, one branch (`task/<id>-<short-name>`), one worktree. Branch from `develop`.
- Touch only the files your task lists. If you need another file, stop and ask the conductor.
- Shared contract, conductor only: `src/content/types.ts`, `src/content/site.ts`, `src/scene/contract.ts`, `src/shell/**`, `src/styles/**`, `src/routes/**`, `src/root.tsx`.
- `npm run check` and `npm run baseline` take a machine-wide browser lock by themselves. If one waits, another worktree is testing; let it wait.
- Never leave `develop` broken. Run `npm run check` (typecheck, lint, unit tests, build, Playwright) before you say done.
- Finish with a short report: what changed, which checks ran and their real result, what you could not verify. Never report a check you did not run.
- Commit messages in English, imperative, small commits.
- No agent can test on a real iPhone. Say so instead of claiming it works there.
