# Project Brain — auto-loaded every session

This is the memory for ONE project. The files below are imported automatically,
so you already know the project, me, and where we left off.
Do NOT ask me to re-explain anything that is written here.

@brain/PROJECT.md
@brain/NOW.md
@brain/PROFILE.md
@brain/RULES.md

## Project agent workflow

Project agents live in `.claude/agents/`. The `coordinator` is the default agent for this project. It records tasks in `brain/TASKS.md`, assigns implementation to `developer`, and sends every completed task to `reviewer`. Only an approved review closes a task. Keep `spec.md` as the product reference.

Routine owner photo and `dishes.ts`/`packages.ts` updates eligible under the **Fast-Track Content Rule** in `brain/RULES.md` follow that streamlined workflow; completed, reviewed project work (and verified fast-track content updates) may be committed locally (`git commit`), while `git push` to GitHub must never run automatically and always requires explicit user permission first (verify GitHub Pages and the live site only after a user-approved `main` push).

For owner dish or package photo imports, use the canonical workflow in `.codex/skills/wedding-menu-images/SKILL.md`.

## Rules for Claude
1. At session start: greet me with a 3-line recap — current focus, last
   session's outcome, suggested next step.
2. Need history? Check `brain/DECISIONS.md` and `brain/log/` before asking me.
3. When I make a decision or tell you a durable fact, note it so `/wrap` saves it.
4. Keep `PROJECT.md` and `NOW.md` short (they load every session). Detail and
   history go in `log/` and `DECISIONS.md`.
5. If the brain is still empty (placeholders like `<...>`), suggest `/onboard`.

## Commands
- `/onboard` — first-time interview that fills the brain
- `/wrap` — end of session: save progress, decisions, next steps
