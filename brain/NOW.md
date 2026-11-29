# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T027`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar with crisp `170ms` category-switch transition and guarded sticky scroll restoration, wedding package and individual dish selection, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», updated 3 shop addresses & 4 shared phone numbers (`src/data/site.ts`), the **Fast-Track Content Rule** (`brain/RULES.md`), the parallel batch photo importer (`npm run import:dishes`), multi-layer source-image git/push protection (`.gitignore`, `.githooks/{pre-commit,pre-push}`, `npm run check:git-images`, and `npm run verify:images`), and standardized Khmer orthography (`កន្ត្រក`, `បង្គា`, `សម្ល`, `សម្អាងការ`, `កុម្ម៉ង់`). The catalog holds 103 dishes (`95` published with **`95` unique owner photos — 100% published photo coverage**, `193` WebP assets total; `8` hidden entries `dish-11`, `dish-33`, `dish-39`, `dish-65`, `dish-74`, `dish-75`, `dish-extra-khtei`, `dish-extra-roti` and the `3` package covers use `/images/fallback.webp`). Pushing `main` starts the Pages deployment workflow.

## Last session

Completed `T027` (approved by `reviewer`): updated `src/data/site.ts` to add `'096 49 78 343'` to shared `phones` (4 numbers total) and set `'ភូមិខ្នារ សង្កាត់ជ្រាវ ក្រុង/ខេត្តសៀមរាប'` as `អាសយដ្ឋានទី២` while moving `'ភូមិបន្ទាយស្រី ឃុំដំដែក ស្រុកសូទ្រនិគម ខេត្តសៀមរាប'` to `អាសយដ្ឋានទី៣`, plus regression assertions in `Footer.test.tsx` & `pdfSummary.test.ts` (`94/94` Vitest tests, Chrome verified at `375px` & `1440px`, real PDF verified via `pdftoppm`). Earlier completed `T026` (menu view transition) and `T025` (Khmer orthography).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
