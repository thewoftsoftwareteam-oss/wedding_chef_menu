# Project instructions for Codex

Read `spec.md` for product scope and acceptance criteria. Read `brain/PROJECT.md`, `brain/NOW.md`, and `brain/RULES.md` for durable context; use `brain/DECISIONS.md` when history matters. Track implementation tasks in `brain/TASKS.md`.

For implementation requests, use the project `coordinator` agent. The coordinator creates and assigns a scoped task to `developer`, then sends the completed work to `reviewer`. Wait for the review result and resolve findings before marking a task done. Keep concurrent edits to the same files out of separate agents. The main thread remains responsible for user communication and the final result.

For routine owner photo and `dishes.ts`/`packages.ts` content updates, follow the canonical **Fast-Track Content Rule** in [brain/RULES.md](brain/RULES.md#fast-track-content-rule); any code, UI, CSS, test, script, config, or rule change still requires the full `coordinator` → `developer` → `reviewer` workflow.

This is a public wedding chef menu with a browser-local basket for selected dishes. Guests can open a prepared Telegram message to the owner or download a Khmer-readable PDF titled «សន្លឹកមុខម្ហូប». They confirm sending in Telegram; do not claim delivery merely because the chat opened. It has no automatic website ordering or payment flow. Include dishes by category and wedding food packages. Keep data, feature logic, and reusable UI separate. Use a clean, modern, Khmer-first design without gradients, responsive on phones, tablets, and desktops. Every image file used by the site must be a genuine optimized `.webp` file. The maintainer edits menu content directly in source code; no backend or admin is planned.

For owner dish or package photo imports, use [wedding-menu-images](.codex/skills/wedding-menu-images/SKILL.md). Never stage (`git add -f`), commit, or push original `menus/` photos or raw/misplaced source images — follow the canonical source-image guard in [brain/RULES.md](brain/RULES.md#commits).

Subagents inherit the active parent session's sandbox and approval settings. Follow those controls; do not bypass them. Completed, reviewed project work (and verified fast-track photo/data updates per `brain/RULES.md`) may be committed locally (`git commit`). Never run `git push` automatically by yourself — always ask explicit user permission before pushing code to GitHub (`git push`). Only after the user explicitly approves pushing `main`, push and verify the resulting GitHub Pages deployment workflow and live site. Do not send real Telegram messages while developing or testing.
