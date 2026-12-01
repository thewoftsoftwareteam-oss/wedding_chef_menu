# NOW — current state

**Last updated:** 2026-12-01

## Current focus

Application (`T001`–`T038`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`, with completed fixed-size Digital Menu Book reader sizing & internal scrolling (`T039`) committed locally on `main` awaiting explicit user permission to push. Features include a compact 2-column sticky AppBar (`Header` with Book reader icon + Cart icon & Khmer corner count badge), interactive Digital Menu Book (`DigitalBookDialog`, `bookModel.ts`, fixed viewport-bounded `Modal` `size="book"`, Cover/TOC/Packages/Categories/Back Cover) + downloadable/shareable full Catalog PDF `សៀវភៅមុខម្ហូប.pdf` (`bookPdf.ts`, shared `pdfCanvas.ts` & `pdfActions.ts`, lazy `jspdf`), docked search/category sticky toolbar with automatic scroll-spy chip highlighting + horizontal chip auto-centering (`categoryScrollSpy.ts` + `CategoryFilter`), grouped Category menu sections & icon headers (`CategorySectionHeader`), crisp `170ms` category-switch transition and guarded sticky scroll restoration, floating back-to-top button (`ScrollToTopButton`) with safe Footer bottom clearance, wedding package and individual dish selection, scroll-locked `Modal` dialogs (`DishDialog`, `PackageDialog`, `BasketDialog`, `DigitalBookDialog`) with `preventScroll` focus return (`useDialogReturnFocus`), `@vannceo` Telegram handoff, Khmer basket PDF «សន្លឹកមុខម្ហូប», 3 shop addresses & 4 shared phone numbers (`src/data/site.ts`), the **Fast-Track Content Rule** (`brain/RULES.md`), the parallel batch photo importer (`npm run import:dishes`), multi-layer source-image git/push protection (`.gitignore`, `.githooks/{pre-commit,pre-push}`, `npm run check:git-images`, and `npm run verify:images`), and standardized Khmer orthography (`កន្ត្រក`, `បង្គា`, `សម្ល`, `សម្អាងការ`, `កុម្ម៉ង់`). The catalog holds 103 dishes (`95` published with **`95` unique owner photos — 100% published photo coverage**, `193` WebP assets total; `8` hidden entries `dish-11`, `dish-33`, `dish-39`, `dish-65`, `dish-74`, `dish-75`, `dish-extra-khtei`, `dish-extra-roti` and the `3` package covers use `/images/fallback.webp`). Completed, reviewed work (and verified fast-track photo/data updates) may be committed locally (`git commit`) on `main`, while `git push` to GitHub must never run automatically and always requires explicit user permission first (a user-approved push to `main` starts the Pages deployment workflow).

## Last session

Completed `T039` (approved by `reviewer`): locked `Modal` `size="book"` (`.dialogBook`) to a fixed viewport-bounded height (`min(46rem, calc(100dvh - var(--space-6)))` / `min(50rem, calc(100dvh - var(--space-12)))`, `overflow-y: hidden`) while keeping `DishDialog`/`PackageDialog`/`BasketDialog` auto-height untouched; configured `.bookShell`/`.pageStage` internal scrolling with stationary header/chapter/footer chrome in normal viewports, automatic `data-footer-sticky="false"` shell scrolling on short landscape (`568x320`) / `200%` zoom, centered `.coverPage` without top clipping, flex bottom scroll gutter, and `scrollTop -> 0` reset across `dialog`/`bookShell`/`pageStage` on page flip (`vitest` `32` files, `161/161`, Chrome CDP `0.0px` height/width delta across all 7 presets). Earlier pushed `T037`–`T038` (`79dba29`) live on GitHub Pages (`#46604280951`).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
