# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T023`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», the **Fast-Track Content Rule** (`brain/RULES.md`), and the parallel batch photo importer (`npm run import:dishes`). The catalog holds 103 dishes (96 published; `dish-11`, `dish-33`, `dish-39`, `dish-74`, `dish-75`, `dish-extra-khtei`, and `dish-extra-roti` hidden) with 88 owner dish photos (`179` WebP assets total), while 15 dishes (8 published) and all 3 packages use `/images/fallback.webp`. Pushing `main` starts the Pages deployment workflow.

## Last session

Fast-track batch import: imported 4 crimson-velvet studio photos (`dish-80` `ត្រីតុកែចំហុយទឹកស៊ីអ៉ីវ`, `dish-78` `ញាំបង្គារជើងមាន់`, `dish-52` `តុងយ៉ាំ`, and `dish-83` `បង្អែមលោតឆិត`, completing real photos for all 8 dishes in `pkg-traditional`) via `npm run import:dishes`; previously hid `dish-33`, `dish-39`, `dish-74`, and `dish-extra-khtei` (`96` published dishes remaining).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
