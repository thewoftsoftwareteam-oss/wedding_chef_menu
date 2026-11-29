# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T012`, `T013a`, `T014`, `T015`, `T016`–`T019`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, and Khmer PDF «សន្លឹកមុខម្ហូប». In the local workspace (`T020`, awaiting review/push), the catalog now holds 99 dishes (97 published; `dish-11` and `dish-75` hidden) with 75 owner dish photos (150 `480w`/`960w` WebP files across 69 existing + 6 newly added dishes `dish-94`–`dish-99`, totaling 153 WebP assets), while 24 dishes (22 published) and all 3 packages use `/images/fallback.webp`. Pushing `main` starts the Pages deployment workflow.

## Last session

Implemented `T020` (pending independent review): processed 49 confirmed owner dish photos from `menus/មីនុយថែមថ្មី/` (56 files total) in parallel—replaced 3 low-res `T019` cutouts (`dish-28` `មាន់ទឹម`, `dish-49` `ស្ងោរជ្រក់បង្គារ`, `dish-68` `ត្រីបឹងកញ្ឆែត`), wired 40 existing placeholder dishes to `photoSource: 'unique'`, fixed 2 dish names (`dish-29` `អាម៉ុកក្នុងដូង`, `dish-64` `គ្រួចអាំង`), appended 6 newly photographed dishes (`dish-94`–`dish-99`), paused `យ៉ាហនសាច់គោ.png` (text/emoji banner), left binary duplicate `ឆ្អឹងជំនីឆាជូរ.png` (`dish-18` stays placeholder), `ទាអាំង២.PNG`, and 4 overlapping `T019` copies unused, and visually audited all 4:3 crops (pre-framing `dish-06`, `dish-12`, `dish-29`, `dish-56`, `dish-62`, `dish-64`, `dish-66`, `dish-94`, `dish-95` to remove pink/red borders, dumbbells/sandal, stray corners, or off-center margins). Original `menus/*.PNG` and `menus/មីនុយថែមថ្មី/` files remain untouched and untracked.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add more confirmed owner dish and wedding banquet photos one-by-one in `public/images/dishes/` and `public/images/packages/` using `npm run optimize:dish-image -- <photo> <dish-id|pkg-id>` and set `photoSource: 'unique'` (see `brain/OWNER_IMAGE_GUIDE.md`).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
