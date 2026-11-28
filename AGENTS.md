# Project instructions for Codex

Read `spec.md` for product scope and acceptance criteria. Read `brain/PROJECT.md`, `brain/NOW.md`, and `brain/RULES.md` for durable context; use `brain/DECISIONS.md` when history matters. Track implementation tasks in `brain/TASKS.md`.

For implementation requests, use the project `coordinator` agent. The coordinator creates and assigns a scoped task to `developer`, then sends the completed work to `reviewer`. Wait for the review result and resolve findings before marking a task done. Keep concurrent edits to the same files out of separate agents. The main thread remains responsible for user communication and the final result.

This is a public wedding chef menu with a browser-local basket for selected dishes. Guests can open a prepared Telegram message to the owner or download a Khmer-readable PDF titled «សន្លឹកមុខម្ហូប». They confirm sending in Telegram; do not claim delivery merely because the chat opened. It has no automatic website ordering or payment flow. Include dishes by category and wedding food packages. Keep data, feature logic, and reusable UI separate. Use a clean, modern, Khmer-first design without gradients, responsive on phones, tablets, and desktops. Every image file used by the site must be a genuine optimized `.webp` file. The maintainer edits menu content directly in source code; no backend or admin is planned.

Subagents inherit the active parent session's sandbox and approval settings. Follow those controls; do not bypass them. Commit reviewed work locally only; do not push, deploy, or publish unless the user explicitly asks to push for that change.
