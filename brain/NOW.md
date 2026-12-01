# NOW — current state

**Last updated:** 2026-12-01

## Current focus

Application (`T001`–`T039`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`, with completed continuous category flow PDF pagination (`T040`) and larger Khmer PDF name typography (`T041`) committed locally on `main` awaiting explicit user permission to push. Features include a compact 2-column sticky AppBar (`Header` with Book reader icon + Cart icon & Khmer corner count badge), interactive Digital Menu Book (`DigitalBookDialog`, `bookModel.ts`, fixed viewport-bounded `Modal` `size="book"`, Cover/TOC/Packages/Categories/Back Cover) + downloadable/shareable full Catalog PDF `សៀវភៅមុខម្ហូប.pdf` (`bookPdfLayout.ts`, `bookPdf.ts`, shared `pdfCanvas.ts` & `pdfActions.ts`, lazy `jspdf`, flowing dish categories continuously without half-page gaps), docked search/category sticky toolbar with automatic scroll-spy chip highlighting + horizontal chip auto-centering (`categoryScrollSpy.ts` + `CategoryFilter`), grouped Category menu sections & icon headers (`CategorySectionHeader`), crisp `170ms` category-switch transition and guarded sticky scroll restoration, floating back-to-top button (`ScrollToTopButton`) with safe Footer bottom clearance, wedding package and individual dish selection, scroll-locked `Modal` dialogs (`DishDialog`, `PackageDialog`, `BasketDialog`, `DigitalBookDialog`) with `preventScroll` focus return (`useDialogReturnFocus`), `@vannceo` Telegram handoff, Khmer basket PDF «សន្លឹកមុខម្ហូប», 3 shop addresses & 4 shared phone numbers (`src/data/site.ts`), the **Fast-Track Content Rule** (`brain/RULES.md`), the parallel batch photo importer (`npm run import:dishes`), multi-layer source-image git/push protection (`.gitignore`, `.githooks/{pre-commit,pre-push}`, `npm run check:git-images`, and `npm run verify:images`), and standardized Khmer orthography (`កន្ត្រក`, `បង្គា`, `សម្ល`, `សម្អាងការ`, `កុម្ម៉ង់`). The catalog holds 103 dishes (`95` published with **`95` unique owner photos — 100% published photo coverage**, `193` WebP assets total; `8` hidden entries `dish-11`, `dish-33`, `dish-39`, `dish-65`, `dish-74`, `dish-75`, `dish-extra-khtei`, `dish-extra-roti` and the `3` package covers use `/images/fallback.webp`). Completed, reviewed work (and verified fast-track photo/data updates) may be committed locally (`git commit`) on `main`, while `git push` to GitHub must never run automatically and always requires explicit user permission first (a user-approved push to `main` starts the Pages deployment workflow).

## Last session

Completed `T041` (approved by `reviewer`): upgraded Khmer name typography across exported `សៀវភៅមុខម្ហូប.pdf` (`700 30px` dish card names inside `144px` caption zones with `27/24/21px` fallback & `photoH = 274`, `700 32px` category banners + `20px` badges, `700 32px` package titles + `600 24px` package dishes in 2-col layout keeping all 8/7/6 items unclipped, `700 28px` TOC titles, `30px` Cover & `22px` Header & `19px` Footer & `28/26px` Back Cover names) while tuning `bookPdfLayout.ts` (`DISH_ROW_HEIGHT = 432`, `SECTION_HEADER_HEIGHT = 82`, `SECTION_GAP = 24`) to keep exact 22-page continuous category flow compaction (`[7, 12, 16, 20, 21]` shared pages, verified via `vitest` `33` files / `168/168`, Chrome CDP, and `pdftoppm` inspection across all 22 pages). Earlier completed `T040` (`b5e3269` continuous category flow PDF) and pushed `T039` (`a7e3fb9`) live on GitHub Pages (`#46609291435`).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
