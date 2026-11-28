# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T012`, `T013a`, `T014`, `T015`) is complete and publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with 81 published dishes, search, sticky toolbar, wedding package & individual dish selection into the basket, `@vannceo` Telegram handoff, and Khmer PDF «សន្លឹកមុខម្ហូប». Per direct owner instruction (`T015`), all 38 sample/AI dish and package photos have been removed and replaced cleanly with `/images/fallback.webp`, ready for real kitchen and banquet photography to be added one-by-one via `npm run optimize:dish-image` and `brain/OWNER_IMAGE_GUIDE.md`.

## Last session

Completed, reviewed (`APPROVED`), and verified `T013a` and `T015`: removed all 32 dish and 6 package sample `.webp` photos, routed all 83 dishes (`81` published) and 3 packages to `/images/fallback.webp` with `image960: undefined`, upgraded `scripts/optimize-dish-image.mjs` (for both `dish-*` & `pkg-*`) and `scripts/verify-dish-images.mjs` (with recursive orphan check and CI integration), updated `brain/OWNER_IMAGE_GUIDE.md`, and superseded `T013`/`T013b`.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add real owner dish and wedding banquet photos one-by-one in `public/images/dishes/` and `public/images/packages/` using `npm run optimize:dish-image -- <photo> <dish-id|pkg-id>` and set `photoSource: 'unique'` (see `brain/OWNER_IMAGE_GUIDE.md`).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
