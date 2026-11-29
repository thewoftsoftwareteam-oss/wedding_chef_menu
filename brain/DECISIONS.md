# Decision log (newest on top)

## 2026-11-29 — Apply owner-confirmed 33-image audit, fix mismatches/spellings, and add 10 dishes
- Owner renamed all 33 `menus/*.PNG` files with confirmed Khmer dish names and resolved all prior ambiguous/mismatched items.
- Kept `dish-14` (`បង្គារបំពង`), `dish-24` (`ឆាចំរុះ`), and `dish-82` (`បាយស + បាយឆា`, 1st rice variant); left duplicate `បង្ការបំពង.PNG` and all `*២.PNG` second-variant files (`គ្រឿងក្លែមសាមគ្គី២.PNG`, `បាយស-បាយឆា២.PNG`, `ហ៊ួគឹង២.PNG`) unused.
- Fixed three prior mismatches: reverted `dish-34` (`ឆាមឹកម្រេច`) and `dish-73` (`ទាអាំង`) to `/images/fallback.webp` while moving those photos to new `dish-89` (`ស្តេកសាច់គោម្រេច`) and `dish-90` (`ទាខ្វៃ`); replaced `dish-51` (`តុងយ៉ាំបង្គារ`) with the shrimp tom yum pot and wired the lobster tom yum pot to `dish-53` (`តុងយ៉ាំបង្កង`).
- Applied 5 owner spelling fixes (`dish-03`, `dish-46`, `dish-50`, `dish-63`, `dish-68`), wired all remaining exact matches, and appended 10 newly photographed published dishes (`dish-84`–`dish-93`), bringing the catalog to 93 dishes (91 published, 29 unique photos, 64 placeholders).
- Used non-destructive temporary 4:3 white-padded copies for wide white-background cutouts (including `dish-63` `ហ៊ួគឹង` full platter so `ហ៊ួគឹង` remains clearly visible without chopping the tray/wontons or upscaling below `960x720`) and shifted vertical crops on portrait heart-plates so food and garnishes stay unclipped.

## 2026-11-29 — Import only the clear rice photo; leave probable matches unassigned
- `IMG_7586.PNG` visibly contains both white and fried rice and matches the current app's `dish-82` («បាយស + បាយឆា»), which was added after the original paper menu list.
- The owner has not confirmed the six probable matches in `menus/image_match_review.md`; keep those dishes on placeholders until each photo is identified.

## 2026-11-29 — Standing authorization for reviewed commits and pushes
- The owner clarified that completed work should be committed and pushed after the project reviewer approves it, superseding the earlier local-commit-only instruction below.
- A push to `main` triggers the GitHub Pages workflow; verify deployment and respect any later user instruction to pause or limit publishing.
- The reusable owner-photo workflow is versioned at `.codex/skills/wedding-menu-images/SKILL.md` and linked into the local Codex skills directory.

## 2026-11-29 — Commit locally only unless the user explicitly requests a push (superseded)
- The user instructed us not to push automatically (`កុំទាន់ push code គ្រាន់តែ commit បានហើយ`).
- After reviewer approval, commit changes locally on `main` only and leave `git push` / deployment until the user explicitly requests a push for that change.

## 2026-11-28 — Prepare Gemini CLI context and role handoffs
- `GEMINI.md` imports the project spec and brain; `.gemini/agents/` defines coordinator, developer, and reviewer roles.
- Gemini subagents cannot invoke one another, so the main session performs the handoffs and updates `brain/TASKS.md`.

## 2026-11-28 — Use `@vannceo` for the owner's Telegram chat
- The user supplied this username for the selected-dish handoff.
- Build Telegram links with `vannceo` as the URL path and let the guest confirm sending in Telegram.

## 2026-11-28 — Name the PDF «សន្លឹកមុខម្ហូប»
- The user approved this term instead of receipt because the site has no order or payment.
- Use the same title in the download action and the PDF itself.

## 2026-11-28 — Prepare Telegram handoff and downloadable PDF
- The user wants guests to send their selected dishes to the owner or download a PDF to share. Telegram is the chosen primary channel.
- The proposed static-site flow opens the owner's Telegram chat with a prepared message; the guest presses Send. The PDF is a Khmer-readable selection summary, not a payment receipt.
- Final guest/event fields remain to be confirmed.

## 2026-11-28 — Add a dish selection basket for chef handoff
- Guests can select dishes into a basket and take the chosen list to the chef for their event.
- The basket is a local selection list, not an online order or payment flow. The MVP spec adds browser persistence and a copy-list action so guests can hand off their choices.

## 2026-11-28 — Mirror the agent workflow for Codex
- The same coordinator, developer, and reviewer roles now have Codex project definitions in `.codex/agents/`.
- `AGENTS.md` directs Codex to use the shared task board and review loop. Codex subagents inherit the active parent's permissions.

## 2026-11-28 — Use a three-agent project workflow
- The coordinator creates and assigns tasks to developer, then requires reviewer approval before closing each task.
- Project agent definitions and permissions live in `.claude/`; task status lives in `brain/TASKS.md`.

## 2026-11-28 — Require optimized WebP for all site images
- The user required every image used in the system to be converted to `.webp` to avoid large image files.
- Applies to dishes, wedding packages, logo images, and fallback images.

## 2026-11-28 — Include wedding food packages and support all device sizes
- The first release includes packages that list their dishes, in addition to individual dishes by category.
- The UI must adapt to phones, tablets, and desktop screens; `spec.md` defines responsive checks.

## 2026-11-28 — Maintain menu content in code
- The user will update menu content directly in source code because there is no backend.
- No admin interface is planned for the initial version.

## 2026-11-28 — Initial menu scope (basket restriction superseded above)
- Guests view dish names, categories, and photos; the site is not for placing orders. The later basket decision adds client-side dish selection.
- The requested stack is React + Vite with clean, reusable, separately layered UI code and a modern design without gradients.
