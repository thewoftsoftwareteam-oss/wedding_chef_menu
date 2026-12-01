# Rules

## Project requirements

- Use [`spec.md`](../spec.md) as the detailed product and acceptance reference. Update it when the user changes scope.
- Keep the public menu focused on browsing and selecting dishes. Provide a browser-local basket, a prepared Telegram message to the owner, and a downloadable Khmer-readable PDF titled «សន្លឹកមុខម្ហូប». The guest confirms sending in Telegram; do not claim delivery from opening a link. Do not add automatic website ordering, checkout, payments, a backend, or an admin panel unless the user requests them.
- Include both individual dishes by category and wedding food packages in the first release.
- Basket items are individual published dishes, without duplicates. Persist selections in the same browser and remove stale or unpublished dishes when loading them.
- Keep guest contact/event fields out of persistent browser storage unless the user later requests otherwise. Do not expose Telegram bot tokens or other secrets in frontend code.
- The maintainer edits menu data in source files. Separate content, menu/package logic, and reusable UI components.
- Keep the UI clean, modern, Khmer-first, and responsive across phones, tablets, desktops, and orientations. Do not use gradients.
- Every image file loaded by the site must be a genuine optimized `.webp` file. Convert source images before adding them to production assets; do not merely rename extensions.

## Fast-Track Content Rule

Use this fast-track path for routine owner photo and menu data updates instead of the full multi-agent loop.

### Eligible ONLY when ALL hold
- Changes are limited to adding or replacing `.webp` photos under `public/images/dishes/` or `public/images/packages/` via `npm run import:dishes` or `npm run optimize:dish-image`, and/or editing `src/data/dishes.ts` or `src/data/packages.ts` (`createDish`, `photoSource`, `name`, `categoryId`, `order`, `dishIds`, `description`, `isPublished`).
- **Zero** edits to UI components, CSS, `src/features/`, `src/types/`, `src/utils/`, `src/app/`, `src/data/categories.ts` category slugs, `scripts/`, `package.json`, `vite.config.ts`, `index.html`, `.github/`, tests, or rule files.

### Fast-Track Execution
- Runs directly in the main session (skips the `coordinator` → `developer` → `reviewer` 3-agent loop).
- Skips headless Chrome UI re-runs when no UI or CSS changed.
- Keeps tracking compact: optional 1-line update to `brain/NOW.md`; do not regenerate `menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/DECISIONS.md`, or `brain/TASKS.md` entries unless structural changes happen.

### Never Skipped
- Confident visual/name matching (leave ambiguous items on `/images/fallback.webp`).
- Keeping original photos (`menus/` photos, phone/Desktop sources, any non-`.webp` images, and `.webp` files outside `public/images/`) untouched on disk and **never** staging (`git add -f`), committing, or pushing them to GitHub (enforced by `.gitignore`, `.githooks/{pre-commit,pre-push}` via `core.hooksPath`, `npm run check:git-images`, and `npm run verify:images`).
- Visual crop or `--contact-sheet` inspection via `read_file`, deleting temporary crop/contact-sheet files before staging.
- Passing `npm run check:git-images && npm run verify:images && npm run typecheck && npm test && npm run build && git diff --check`.
- Narrow staging, clean local commit (`git commit`, no AI trailers) after verification, never running `git push` automatically — always asking explicit user permission before pushing to GitHub, verifying the GitHub Actions deployment workflow and live HTTP 200 assets after a user-approved push to `main`, and never sending real Telegram messages.

### Full Workflow Mandatory
- Any change touching code, UI, CSS, tests, scripts, config, or rule files requires the full `coordinator` → `developer` → `reviewer` workflow.

## Commits

Completed, reviewed project work (and verified fast-track photo/data updates per `## Fast-Track Content Rule`) may be committed locally (`git commit`). Never run `git push` automatically by yourself — always ask explicit user permission before pushing code to GitHub (`git push`). Only after the user explicitly approves pushing `main`, push and verify the resulting GitHub Pages deployment workflow and live site. Never force-push or include unrelated untracked files.

**Never stage (`git add -f`), commit, or push original photos to GitHub.** Original `menus/` photos, phone/Desktop exports, any raw non-`.webp` image files, and any `.webp` files outside `public/images/` must stay out of git history; only converted production `.webp` assets under `public/images/` may enter commits. This rule is enforced across `.gitignore`, tracked `.githooks/pre-commit` and `.githooks/pre-push` (`git config core.hooksPath .githooks`, initialized by `npm` `prepare`), `npm run check:git-images`, and `npm run verify:images` (including CI).

Never add a `Co-Authored-By: Claude ...` trailer (or any other Claude/Anthropic attribution) to a
commit message. Commits here carry the human author only.

Keep commit messages compact:
- Subject: lowercase, imperative, at most 72 characters, no trailing period.
- Body only when the subject cannot carry it: what changed for the user and any
  constraint a reader must know, as a few short bullets wrapped at 72 columns.
  About 10 lines at most.
- Never narrate the implementation, list files, restate the diff, or explain
  every decision. The why of a line of code belongs in its comment, not in the
  commit.

## Comments

Comments explain **why**, never **what**. If a reader can get it from the
line below, the comment should not exist.

### Write a comment only for
- Non-obvious business rules and their reason.
- Workarounds for platform or library bugs — include the issue link.
- Intentional deviations from the obvious approach.
- Concurrency, threading, and lifecycle assumptions.
- Constraints that are invisible from the code itself.
- Behaviour that works on one platform/target and not another.

### Never write
- Comments that restate what the code does.
- Section banners (`// --- State ---`, `// Helpers`).
- Comments on obvious overrides, DI wiring, or simple data/model types.
- Change-log comments (`// Added X`, `// Changed to Y`) — git handles that.
- Commented-out code. Delete it.
- Bare `TODO` / `FIXME`. Use `// TODO(<ISSUE-ID>): <what and why>`.
  If there is no issue, say so in your response instead of leaving it
  in the file.

### Prefer extraction over explanation
If a comment is needed to explain a block, first consider extracting it
into a named function. Most comments are a symptom of a bad name.

### Doc comments
- Public API only.
- Skip them on internal and private declarations.
- Skip them when the signature already says everything.

### Editing existing code
When you edit a file, delete redundant comments you encounter in the
code you touch. Do not open unrelated cleanup.
