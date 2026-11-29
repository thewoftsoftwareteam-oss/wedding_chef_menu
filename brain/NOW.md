# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T028`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with sticky top AppBar (`Header`), docked search/category sticky toolbar with crisp `170ms` category-switch transition and guarded sticky scroll restoration, wedding package and individual dish selection, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», 3 shop addresses & 4 shared phone numbers (`src/data/site.ts`), the **Fast-Track Content Rule** (`brain/RULES.md`), the parallel batch photo importer (`npm run import:dishes`), multi-layer source-image git/push protection (`.gitignore`, `.githooks/{pre-commit,pre-push}`, `npm run check:git-images`, and `npm run verify:images`), and standardized Khmer orthography (`កន្ត្រក`, `បង្គា`, `សម្ល`, `សម្អាងការ`, `កុម្ម៉ង់`). The catalog holds 103 dishes (`95` published with **`95` unique owner photos — 100% published photo coverage**, `193` WebP assets total; `8` hidden entries `dish-11`, `dish-33`, `dish-39`, `dish-65`, `dish-74`, `dish-75`, `dish-extra-khtei`, `dish-extra-roti` and the `3` package covers use `/images/fallback.webp`). Pushing `main` starts the Pages deployment workflow.

## Last session

Completed `T028` (approved by `reviewer`): made top AppBar (`Header`) sticky on scroll (`z-index: 30`, jitter-free compact responsive padding, `data-scrolled` solid elevation shadow, `25%` height & short-viewport `480px` guards, `--appbar-sticky-offset` sync) and coordinated stacked `MenuSection.stickyControls` (`top: var(--appbar-sticky-offset, 0px)`, combined `44%` height guard, `pinnedBottom` T026 category scroll restoration, and `global.css` `scroll-padding-top`), verified with `Header.test.tsx` (`3/3`), `MenuSection.test.tsx` (`14/14`), `99/99` Vitest tests, and Chrome CDP checks across `375px`, `768px`, `1024px`, `1440px`, `568x320`, and `200%` zoom. Earlier completed `T027` (3 addresses & 4th phone) and `T026` (menu view transition).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
