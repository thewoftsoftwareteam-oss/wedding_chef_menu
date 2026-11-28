# NOW — current state

**Last updated:** 2026-11-28

## Current focus

MVP application (`T001`–`T012`) is complete and publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with 81 published dishes (`ចែយ៉ពពា`, deduplicated `ចាបបំពង`, `ឆាបិស្ទឹក`, `ម្ជូរព្រៃបង្គារ សាច់មាន់`; `dish-11` & `dish-75` hidden), 7 unknown dishes using `/images/fallback.webp` placeholder, dish search, sticky toolbar, and mobile horizontal-snap packages. `T013` (unique per-dish photorealistic `.webp` generation for the remaining 66 known dishes) is blocked until `image-generator` quota resets (~4h 21m from `2026-11-29T01:15+07:00`) or real owner kitchen photos are provided.

## Last session

Completed and verified `T001`–`T012` (fixed 4 dish spellings/duplicate and assigned `/images/fallback.webp` to unknown dishes in `T012`); recorded `T013` as `blocked` in `brain/TASKS.md` due to `image-generator` HTTP 429 quota exhaustion.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Replace sample category/package `.webp` placeholders in `public/images/` with real dish and banquet photos (`480w`/`960w` WebP).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts`.
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
