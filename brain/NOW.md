# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T023`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», the **Fast-Track Content Rule** (`brain/RULES.md`), and the parallel batch photo importer (`npm run import:dishes`). The catalog holds 103 dishes (101 published; `dish-11` and `dish-75` hidden) with 84 owner dish photos (`171` WebP assets total), while 19 dishes (17 published) and all 3 packages use `/images/fallback.webp`. Pushing `main` starts the Pages deployment workflow.

## Last session

Fast-track batch import: upgraded `dish-90` (`ទាខ្វៃ`) photo and imported `dish-04` (`ភ្លាបង្គា`), `dish-67` (`ខគោនំប៉័ង`), `dish-101` (`ភ្លាត្រកួនស្រួយ`), `dish-102` (`កូនជ្រូកខ្វៃ`), and `dish-103` (`ខជើងជ្រូក`) from `menus/មីនុយថែមថ្មី/` via `npm run import:dishes`; previously completed `T022` and `T023` (`77/77` Vitest checks passing in pure Node).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
