# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T012`, `T013a`, `T014`, `T015`) is complete and publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with 81 published dishes, search, sticky toolbar, wedding package & individual dish selection into the basket, `@vannceo` Telegram handoff, and Khmer PDF «សន្លឹកមុខម្ហូប». `T016` added five confidently matched owner dish photos, passed review, and was committed locally; 78 other dishes and all three packages still use `/images/fallback.webp`. The five-photo update has not been pushed or deployed.

## Last session

Completed, reviewed (`APPROVED`), and locally committed `T016`: converted five matched owner photos into 480w and 960w WebP pairs and routed only their dishes to those assets. Typecheck, 64 tests, image verification, build, and mobile/desktop rendering checks passed. Original source images remain untouched and uncommitted.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add more confirmed owner dish and wedding banquet photos one-by-one in `public/images/dishes/` and `public/images/packages/` using `npm run optimize:dish-image -- <photo> <dish-id|pkg-id>` and set `photoSource: 'unique'` (see `brain/OWNER_IMAGE_GUIDE.md`).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
