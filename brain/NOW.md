# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T025`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», the **Fast-Track Content Rule** (`brain/RULES.md`), the parallel batch photo importer (`npm run import:dishes`), multi-layer source-image git/push protection (`.gitignore`, `.githooks/{pre-commit,pre-push}`, `npm run check:git-images`, and `npm run verify:images`), and standardized Khmer orthography (`កន្ត្រក`, `បង្គា`, `សម្ល`, `សម្អាងការ`, `កុម្ម៉ង់`). The catalog holds 103 dishes (`95` published with **`95` unique owner photos — 100% published photo coverage**, `193` WebP assets total; `8` hidden entries `dish-11`, `dish-33`, `dish-39`, `dish-65`, `dish-74`, `dish-75`, `dish-extra-khtei`, `dish-extra-roti` and the `3` package covers use `/images/fallback.webp`). Pushing `main` starts the Pages deployment workflow.

## Last session

Completed `T025` (approved by `reviewer`): fixed Khmer Unicode coeng ordering (`កន្រ្តក` → `កន្ត្រក`), clear typos (`ជាងថតវីដេអូរសន្លឹក` → `ជាងថតវីដេអូ និងរូបសន្លឹក`, `សំរាប់ជួល` → `សម្រាប់ជួល`, `ឆាចំរុះ` → `ឆាចម្រុះ`, `ទឹកស៊ីអ៉ីវ` → `ទឹកស៊ីអ៊ីវ`), and cross-file dictionary standardization (`ខ្នារសណ្ដាយ`, `កុម្ម៉ង់`, `សម្អាងការ`, `បង្គា`, `សម្ល`, `ញាំ`, `មីសួ`, `លតឆិត`, `កណ្ដុរ`, `ក្ដាម`) across 9 UI components, `Footer.tsx`, `src/data/{site,dishes}.ts`, `scripts/lib/dish-matcher.mjs`, and 11 Vitest suites (`88/88` passing, Chrome `375px` & `1440px` verified) while preserving colloquial Section 3 dish names. Earlier completed `T024`: multi-layer source-image git/push guard.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
