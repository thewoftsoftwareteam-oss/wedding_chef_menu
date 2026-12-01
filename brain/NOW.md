# NOW — current state

**Last updated:** 2026-12-01

## Current focus

Application (`T001`–`T039`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`, with completed continuous category flow PDF pagination (`T040`, `b5e3269`) and larger Khmer PDF name typography (`T041`, `e005a12`) pushed to `origin/main` (Pages run `#46675077716` blocked on `BasketIntegration.test.tsx:266` `5266ms > 5000ms` CI runner timeout) and CI integration test timeout fix (`T042`) committed locally awaiting explicit user permission to push. Features include a compact 2-column sticky AppBar (`Header` with Book reader icon + Cart icon & Khmer corner count badge), interactive Digital Menu Book (`DigitalBookDialog`, `bookModel.ts`, fixed viewport-bounded `Modal` `size="book"`, Cover/TOC/Packages/Categories/Back Cover) + downloadable/shareable full Catalog PDF `សៀវភៅមុខម្ហូប.pdf` (`bookPdfLayout.ts`, `bookPdf.ts`, shared `pdfCanvas.ts` & `pdfActions.ts`, lazy `jspdf`, flowing dish categories continuously without half-page gaps), docked search/category sticky toolbar with automatic scroll-spy chip highlighting + horizontal chip auto-centering (`categoryScrollSpy.ts` + `CategoryFilter`), grouped Category menu sections & icon headers (`CategorySectionHeader`), crisp `170ms` category-switch transition and guarded sticky scroll restoration, floating back-to-top button (`ScrollToTopButton`) with safe Footer bottom clearance, wedding package and individual dish selection, scroll-locked `Modal` dialogs (`DishDialog`, `PackageDialog`, `BasketDialog`, `DigitalBookDialog`) with `preventScroll` focus return (`useDialogReturnFocus`), `@vannceo` Telegram handoff, Khmer basket PDF «សន្លឹកមុខម្ហូប», 3 shop addresses & 4 shared phone numbers (`src/data/site.ts`), the **Fast-Track Content Rule** (`brain/RULES.md`), the parallel batch photo importer (`npm run import:dishes`), multi-layer source-image git/push protection (`.gitignore`, `.githooks/{pre-commit,pre-push}`, `npm run check:git-images`, and `npm run verify:images`), and standardized Khmer orthography (`កន្ត្រក`, `បង្គា`, `សម្ល`, `សម្អាងការ`, `កុម្ម៉ង់`). The catalog holds 103 dishes (`95` published with **`95` unique owner photos — 100% published photo coverage**, `193` WebP assets total; `8` hidden entries `dish-11`, `dish-33`, `dish-39`, `dish-65`, `dish-74`, `dish-75`, `dish-extra-khtei`, `dish-extra-roti` and the `3` package covers use `/images/fallback.webp`). Completed, reviewed work (and verified fast-track photo/data updates) may be committed locally (`git commit`) on `main`, while `git push` to GitHub must never run automatically and always requires explicit user permission first (a user-approved push to `main` starts the Pages deployment workflow).

## Last session

Completed `T042` (approved by `reviewer`): added non-deprecated Vitest 3 `{ timeout: 15_000 }` suite option to `src/features/basket/BasketIntegration.test.tsx:8` and `src/features/handoff/HandoffIntegration.test.tsx:9` (zero assertions altered/relaxed, zero Vitest deprecation warnings, `33` files / `168/168` passed locally) to prevent 2-CPU GitHub Actions runner timeouts after run `#46675077716` (`e005a12`) timed out at `5266ms > 5000ms` on `BasketIntegration.test.tsx:266`. Earlier completed `T041` (`e005a12` larger PDF Khmer name typography) and `T040` (`b5e3269` continuous category flow PDF).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
