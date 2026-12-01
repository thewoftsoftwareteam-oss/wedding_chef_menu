# Wedding Chef Menu — Gemini project context

Use the imported specification and project brain as the source of truth. The latest direct user instruction takes precedence. Do not treat demo content as final shop content.

@./spec.md
@./brain/PROJECT.md
@./brain/NOW.md
@./brain/RULES.md
@./brain/DECISIONS.md

## Workflow

The main Gemini session coordinates implementation because Gemini subagents cannot invoke other subagents. For each feature, have the `coordinator` subagent propose a scoped task and acceptance criteria; record the task in `brain/TASKS.md`; invoke `developer` to implement it; invoke `reviewer` to inspect the result; return findings to `developer` and repeat review if needed. Mark the task done only after review passes. The main session owns the handoffs, user updates, and final result.

For routine owner photo and `dishes.ts`/`packages.ts` content updates, follow the canonical **Fast-Track Content Rule** in `brain/RULES.md` (which allows direct main-session execution); any code, UI, CSS, test, script, config, or rule change still requires the full `coordinator` → `developer` → `reviewer` workflow.

Read `brain/TASKS.md` before starting a task. Keep changes inside this project. Completed, reviewed project work (and verified fast-track photo/data updates per `brain/RULES.md`) may be committed locally (`git commit`). Never run `git push` automatically by yourself — always ask explicit user permission before pushing code to GitHub (`git push`). Only after the user explicitly approves pushing `main`, push and verify the resulting GitHub Pages deployment workflow and live site. The Telegram handoff feature is for guests to use in the finished website; do not send a Telegram message while developing or testing.

Use Khmer for user-facing product copy and progress reports. Verify responsive layouts and Khmer PDF output on real rendered results when the app exists.

For owner dish or package photo imports, use the canonical workflow in `.codex/skills/wedding-menu-images/SKILL.md`. Never stage (`git add -f`), commit, or push `menus/` photos or raw/misplaced source images (enforced per `brain/RULES.md` via `.gitignore`, `.githooks`, `npm run check:git-images`, and `npm run verify:images`).
