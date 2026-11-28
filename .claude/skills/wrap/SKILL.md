---
name: wrap
description: End-of-session save. Updates NOW.md, PROJECT.md, decisions and the daily log so the next session starts with full context.
disable-model-invocation: true
---

Review this whole conversation, then update the brain. Do it without asking
unless something is truly unclear.

1. **`brain/log/<today YYYY-MM-DD>.md`** — append a section:
   `## Session <HH:MM>` with: what we worked on, what got done, files changed,
   open issues. Bullets, short.
2. **`brain/NOW.md`** — rewrite it: current focus, "Last session" (1–3 lines),
   next steps (numbered, concrete), blockers. Update "Last updated". Keep it
   under ~25 lines.
3. **`brain/PROJECT.md`** — update key facts, tech, and tick off milestones if
   anything changed. Keep it short.
4. **`brain/DECISIONS.md`** — add any decisions made (newest on top, with why).
5. **`brain/PROFILE.md`** — add new preferences or glossary terms the user
   revealed.

Never delete history. Then reply with a 5-line summary of what was saved and
the first next step for the next session.
