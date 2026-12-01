# Decision log (newest on top)

## 2026-12-01 — Switch owner Telegram chat target from `@vannceo` to phone `096 49 78 343` (`+855964978343`) (`T043`)
- Updated `SITE_INFO.telegramUsername` in `src/data/site.ts` to `'+855964978343'` (preserving the `ShopInfo.telegramUsername` field name in `src/types/menu.ts` for compatibility), superseding the `2026-11-28` `@vannceo` target decision.
- Consolidated Telegram target normalization (`+855` E.164, local Cambodian `0xx ...`, international `+...`, and `@username`), phone detection, display formatting (`096 49 78 343` without `@`), `https://t.me/+855964978343` chat URLs, and `?text=` share URLs in `src/utils/telegram.ts` (re-exported by `src/features/handoff/telegramLink.ts`).
- Wired `HandoffSection`, `DigitalBookDialog` Back Cover, and `bookPdf` Cover/Back Cover to the shared helper so phone targets never render `@+` while `@username` fixtures remain supported.

## 2026-12-01 — Require explicit user permission before git push; keep reviewed local commits authorized
- Updated `brain/RULES.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.codex/skills/wedding-menu-images/SKILL.md`, and `brain/NOW.md` (`T036`) to supersede the prior standing push authorization: completed, reviewed work and verified fast-track photo/data updates (`## Fast-Track Content Rule`) remain authorized for local commits (`git commit`) on `main`, while `git push` to GitHub must never run automatically and always requires explicit user permission first.
- Pushing `main` still triggers `.github/workflows/deploy-pages.yml`; verify the GitHub Actions deployment workflow and live site/HTTP 200 assets only after a user-approved push.
- Preserved all Fast-Track Content Rule verification gates, source-image commit/push bans (`.gitignore`, `.githooks/*`, `npm run check:git-images`, `npm run verify:images`), and no-real-Telegram-send rules.

## 2026-11-29 — Enforce multi-layer git and CI guard against pushing original photos (`T024`)
- Ignored all image formats under `menus/**` (case-insensitive) plus raw non-`.webp` formats repo-wide in `.gitignore` so all owner originals stay local and untracked (`menus/**/*.md` remains tracked).
- Added UTF-8 NUL-delimited `scripts/lib/git-image-guard.mjs`, `scripts/check-git-images.mjs` (`npm run check:git-images`), tracked executable `.githooks/{pre-commit,pre-push}` (`core.hooksPath = .githooks`, initialized on `npm install` via `prepare`), and automatic tracked-file verification in `scripts/verify-dish-images.mjs` (enforced locally and in `.github/workflows/deploy-pages.yml`).
- Reinforced canonical source-image commit/push bans in `brain/RULES.md` (`## Fast-Track Content Rule` and `## Commits`) and aligned `AGENTS.md`, `GEMINI.md`, and `.codex/skills/wedding-menu-images/SKILL.md`.

## 2026-11-29 — Add Fast-Track content workflow, parallel batch importer (`import:dishes`), and data-driven tests
- Defined the **Fast-Track Content Rule** canonically in `brain/RULES.md` (with cross-references in `AGENTS.md`, `GEMINI.md`, and `.codex/skills/wedding-menu-images/SKILL.md`): routine photo and `src/data/dishes.ts` / `src/data/packages.ts` additions or renames with zero code/UI/CSS/script/test/config/rule edits run directly in the main session (skipping the 3-agent loop, headless Chrome re-runs, and multi-file `brain/` log churn) while preserving visual crop/contact-sheet inspection, `verify:images`, `typecheck`, `vitest`, `build`, `git diff --check`, `menus/` exclusion, push, and live Pages verification.
- Extracted shared helpers into `scripts/lib/{ts-loader,optimize-image,dish-matcher,dishes-updater}.mjs` and added parallel `scripts/import-dishes.mjs` (`npm run import:dishes`) supporting `--dir`, `--manifest`, Khmer filename normalization/matching, `--crop x,y,w,h` (also added to `optimize-dish-image.mjs`), single-image `--contact-sheet`, and TS-AST `--update-data` with safe default `--dry-run`.
- Refactored seeded catalog checks in `src/features/menu/filterDishes.test.ts`, `src/features/menu/MenuSection.test.tsx`, `src/features/packages/resolvePackages.test.ts`, and `src/features/packages/PackagesSection.test.tsx` to derive expected counts, categories, image paths, and package items dynamically from live data so routine menu updates require zero test edits.

## 2026-11-29 — Import updated `dish-18`, `dish-79`, `dish-81`, clean-framed `dish-100`, and rename `dish-79`
- Imported 4 newly supplied/updated photos from `menus/មីនុយថែមថ្មី/` (`58` source files total, all untouched and untracked): `ឆ្អឹងជំនីឆាជូរ.png` → `dish-18` (replacing the earlier binary-duplicate file), `ខបង្គារនំប៉័ង.PNG` → `dish-79`, `ម្ជូរពងត្រី+ត្រីឆ្អើរ.PNG` → `dish-81`, and `យ៉ាហនសាច់គោ.png` → new published `dish-100` (`យ៉ាហនសាច់គោ`, `soups`, `order: 100`), bringing the catalog to `100` dishes (`98` published, `79` unique photos, `21` placeholders / `19` published placeholders, `161` WebP assets).
- Renamed `dish-79` in `src/data/dishes.ts` from `បង្កងខ្ទិះនំប៉័ង` to `ខបង្គារនំប៉័ង` to match the owner-supplied dish photo; `pkg-traditional` continues referencing `dish-79` and `dish-81` cleanly via IDs.
- Prepared `dish-100` via a temporary `4:3` (`1396x1047`) working copy outside `menus/`/`public/`: removed the top text/chef-hat/`?` banner (`y >= 230`), extended clean matching orange wall above `y=230` so the entire hotpot, beef, vegetables, and serving tray stay cleanly inside the `4:3` frame without squishing, and patched only the 3 background corner emojis over the wall/bamboo mat with feathered edges and zero altered pixels on the dish or tray.

## 2026-11-29 — Import 49 owner photos from `menus/មីនុយថែមថ្មី/`, upgrade 3 low-res cutouts, fix 2 names, and add 6 dishes
- Audited 56 owner-supplied files in `menus/មីនុយថែមថ្មី/` and imported 49 clean matches into `public/images/dishes/` via `scripts/optimize-dish-image.mjs`, leaving all 56 source files untouched and untracked.
- Replaced 3 low-res `T019` cutouts (`dish-28` `មាន់ទឹម`, `dish-49` `ស្ងោរជ្រក់បង្គារ`, `dish-68` `ត្រីបឹងកញ្ឆែត`), while keeping the 4 clear `T019` originals (`dish-14`, `dish-43`, `dish-44`, `dish-46`) and leaving duplicate `បង្គារបំពង.PNG`, `ត្រីសុងហឺចំហុយ.png`, `ត្រីក្រហមចំហុយ.png`, `សម្លរឈន់ឆាយ.png`, and 2nd variant `ទាអាំង២.PNG` unused.
- Paused `យ៉ាហនសាច់គោ.png` due to overlaid text/emoji banner, and left `ឆ្អឹងជំនីឆាជូរ.png` unused because it is binary-identical to `មឹកឆាគ្រឿង.png` (keeping `dish-18` `ឆ្អឹងជំនីឆាជូរ` as placeholder).
- Wired 40 existing placeholder dishes (`28` exact, `8` spelling/variant, `4` close OCR-typo matches), fixed 2 dish names (`dish-29` `អាម៉ុកក្នុងដួង` → `អាម៉ុកក្នុងដូង`, `dish-64` `ក្រូចអាំង` → `គ្រួចអាំង`), and appended 6 newly photographed published dishes (`dish-94`–`dish-99`), bringing the catalog to `99` dishes (`97` published, `75` unique photos, `24` placeholders).
- Pre-framed non-3:2/bordered shots via temporary copies before conversion: trimmed pink/red graphic borders inside `dish-62` (`ម្ជូរព្រៃសៀមរាប`), cropped `dish-64` (`គ្រួចអាំង`) and `dish-94` (`គ្រួចបំពង`) cleanly around the bamboo quail trays without dumbbells/foot/wall, shifted `dish-56` (`ម្ជូរស្លឹកត្រមូង ទា មាន់`) right to center the bowl, soft-corner white-framed `dish-12` (`ចាបបំពង`) so zero sparrows clip, and framed `dish-06`, `dish-29`, `dish-66`, `dish-95` to eliminate distracting background edges.

## 2026-11-29 — Apply owner-confirmed 33-image audit, fix mismatches/spellings, and add 10 dishes
- Owner renamed all 33 `menus/*.PNG` files with confirmed Khmer dish names and resolved all prior ambiguous/mismatched items.
- Kept `dish-14` (`បង្គារបំពង`), `dish-24` (`ឆាចំរុះ`), and `dish-82` (`បាយស + បាយឆា`, 1st rice variant); left duplicate `បង្ការបំពង.PNG` and all `*២.PNG` second-variant files (`គ្រឿងក្លែមសាមគ្គី២.PNG`, `បាយស-បាយឆា២.PNG`, `ហ៊ួគឹង២.PNG`) unused.
- Fixed three prior mismatches: reverted `dish-34` (`ឆាមឹកម្រេច`) and `dish-73` (`ទាអាំង`) to `/images/fallback.webp` while moving those photos to new `dish-89` (`ស្តេកសាច់គោម្រេច`) and `dish-90` (`ទាខ្វៃ`); replaced `dish-51` (`តុងយ៉ាំបង្គារ`) with the shrimp tom yum pot and wired the lobster tom yum pot to `dish-53` (`តុងយ៉ាំបង្កង`).
- Applied 5 owner spelling fixes (`dish-03`, `dish-46`, `dish-50`, `dish-63`, `dish-68`), wired all remaining exact matches, and appended 10 newly photographed published dishes (`dish-84`–`dish-93`), bringing the catalog to 93 dishes (91 published, 29 unique photos, 64 placeholders).
- Used non-destructive temporary 4:3 white-padded copies for wide white-background cutouts (including `dish-63` `ហ៊ួគឹង` full platter so `ហ៊ួគឹង` remains clearly visible without chopping the tray/wontons or upscaling below `960x720`) and shifted vertical crops on portrait heart-plates so food and garnishes stay unclipped.

## 2026-11-29 — Import only the clear rice photo; leave probable matches unassigned
- `IMG_7586.PNG` visibly contains both white and fried rice and matches the current app's `dish-82` («បាយស + បាយឆា»), which was added after the original paper menu list.
- The owner has not confirmed the six probable matches in `menus/image_match_review.md`; keep those dishes on placeholders until each photo is identified.

## 2026-11-29 — Standing authorization for reviewed commits and pushes (superseded)
- The owner clarified that completed work should be committed and pushed after the project reviewer approves it, superseding the earlier local-commit-only instruction below.
- A push to `main` triggers the GitHub Pages workflow; verify deployment and respect any later user instruction to pause or limit publishing.
- The reusable owner-photo workflow is versioned at `.codex/skills/wedding-menu-images/SKILL.md` and linked into the local Codex skills directory.

## 2026-11-29 — Commit locally only unless the user explicitly requests a push (superseded)
- The user instructed us not to push automatically (`កុំទាន់ push code គ្រាន់តែ commit បានហើយ`).
- After reviewer approval, commit changes locally on `main` only and leave `git push` / deployment until the user explicitly requests a push for that change.

## 2026-11-28 — Prepare Gemini CLI context and role handoffs
- `GEMINI.md` imports the project spec and brain; `.gemini/agents/` defines coordinator, developer, and reviewer roles.
- Gemini subagents cannot invoke one another, so the main session performs the handoffs and updates `brain/TASKS.md`.

## 2026-11-28 — Use `@vannceo` for the owner's Telegram chat (superseded)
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
