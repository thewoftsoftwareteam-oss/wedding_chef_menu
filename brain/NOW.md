# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T023`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», the **Fast-Track Content Rule** (`brain/RULES.md`), and the parallel batch photo importer (`npm run import:dishes`). The catalog holds 103 dishes (96 published; `dish-11`, `dish-33`, `dish-39`, `dish-74`, `dish-75`, `dish-extra-khtei`, and `dish-extra-roti` hidden) with 94 owner dish photos (`191` WebP assets total), while 9 dishes (2 published: `dish-54` and `dish-65`) and all 3 packages use `/images/fallback.webp`. Pushing `main` starts the Pages deployment workflow.

## Last session

Fast-track batch import: imported 3 new soup photos (`dish-58` `ម៉ាំង៉ូវទា`, `dish-59` `ម៉ាំង៉ូវមាន់`, and `dish-55` `ម្ជូរថៃសាច់មាន់`) via `npm run import:dishes` (`94` unique dish photos across `191` WebP assets; only `2` published placeholder dishes remaining: `dish-54` and `dish-65`).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
