# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T012`, `T013a`, `T014`, `T015`, `T016`–`T019`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, and Khmer PDF «សន្លឹកមុខម្ហូប». In the local workspace (`T020`–`T021`), the catalog now holds 100 dishes (98 published; `dish-11` and `dish-75` hidden) with 79 owner dish photos (158 `480w`/`960w` WebP files across 72 existing + 7 newly added dishes `dish-94`–`dish-100`, totaling 161 WebP assets), while 21 dishes (19 published) and all 3 packages use `/images/fallback.webp`. Pushing `main` starts the Pages deployment workflow.

## Last session

Implemented `T021` (ready for independent review): converted & wired 4 newly supplied/updated owner dish photos from `menus/មីនុយថែមថ្មី/` (58 files total) — `dish-18` (`ឆ្អឹងជំនីឆាជូរ.png`, replacing prior duplicate source), `dish-79` (`ខបង្គារនំប៉័ង.PNG`, renamed from `បង្កងខ្ទិះនំប៉័ង` in `src/data/dishes.ts` and reflected in `pkg-traditional`), `dish-81` (`ម្ជូរពងត្រី+ត្រីឆ្អើរ.PNG` → `សម្លម្ជូរពងត្រី + ត្រីឆ្អើរ`), and new `dish-100` (`យ៉ាហនសាច់គោ` in `soups` from `យ៉ាហនសាច់គោ.png` using a non-destructive 4:3 pre-framed working copy cropped below `y >= 230` with clean orange wall top and 3 background corner emojis patched seamlessly without touching the hotpot, beef, vegetables, or tray). Original `menus/*.PNG` and `menus/មីនុយថែមថ្មី/` files remain untouched and untracked.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add more confirmed owner dish and wedding banquet photos one-by-one in `public/images/dishes/` and `public/images/packages/` using `npm run optimize:dish-image -- <photo> <dish-id|pkg-id>` and set `photoSource: 'unique'` (see `brain/OWNER_IMAGE_GUIDE.md`).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
