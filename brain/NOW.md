# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T012`, `T013a`, `T014`, `T015`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, and Khmer PDF «សន្លឹកមុខម្ហូប». In the local workspace (`T019`, awaiting review/push), the catalog now holds 93 dishes (91 published; `dish-11` and `dish-75` hidden) with 29 owner dish photos (58 `480w`/`960w` WebP files across 19 existing + 10 newly added dishes `dish-84`–`dish-93`), while 64 dishes (62 published) and all 3 packages use `/images/fallback.webp`. Pushing `main` starts the Pages deployment workflow.

## Last session

Implemented `T019` (pending independent review): applied the owner's full 33-image audit in `menus/*.PNG`—reverted mis-assigned `dish-34` and `dish-73` to placeholders while moving those photos to `dish-89` (`ស្តេកសាច់គោម្រេច`) and `dish-90` (`ទាខ្វៃ`), replaced `dish-51` (`តុងយ៉ាំបង្គារ`) and wired `dish-53` (`តុងយ៉ាំបង្កង`), fixed 5 spellings (`dish-03`, `dish-46`, `dish-50`, `dish-63`, `dish-68`), wired the remaining exact matches, added 10 photographed dishes (`dish-84`–`dish-93`), and inspected all 4:3 crops (white-padding wide cutouts and shifting portrait crops so food stays unclipped). Original `menus/*.PNG` files remain untouched and untracked.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add more confirmed owner dish and wedding banquet photos one-by-one in `public/images/dishes/` and `public/images/packages/` using `npm run optimize:dish-image -- <photo> <dish-id|pkg-id>` and set `photoSource: 'unique'` (see `brain/OWNER_IMAGE_GUIDE.md`).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
