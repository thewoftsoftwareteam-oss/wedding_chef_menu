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

## Commits

The owner's standing instruction authorizes committing and pushing completed, reviewed project work. A push to `main` starts the GitHub Pages deployment workflow; verify the workflow and live site. Follow any later user instruction that pauses or narrows publishing. Never force-push or include unrelated untracked files.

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
