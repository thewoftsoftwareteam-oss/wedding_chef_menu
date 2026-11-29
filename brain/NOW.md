# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T023`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», the **Fast-Track Content Rule** (`brain/RULES.md`), and the parallel batch photo importer (`npm run import:dishes`). The catalog holds 103 dishes (`95` published with **`95` unique owner photos — 100% published photo coverage**, `193` WebP assets total; `8` hidden entries `dish-11`, `dish-33`, `dish-39`, `dish-65`, `dish-74`, `dish-75`, `dish-extra-khtei`, `dish-extra-roti` and the `3` package covers use `/images/fallback.webp`). Pushing `main` starts the Pages deployment workflow.

## Last session

Fast-track photo replacement: replaced `dish-63` (`ហ៊ួគឹង`, `--crop 0,285,1086,814` from `ហ៊ួគឹង២.PNG`), `dish-86` (`ឆាគ្រឿងសមុទ្រ`), `dish-87` (`ឆាមីគីឡូសាច់គោ`), and `dish-88` (`ឆាមីគ្រឿងសមុទ្រ`) using updated `*២` photos in `menus/មីនុយថែមថ្មី/` via `npm run import:dishes`; catalog remains at `95/95` published dishes photographed (`193` WebP assets, `0` published placeholders).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
