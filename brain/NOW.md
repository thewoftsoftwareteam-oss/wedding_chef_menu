# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T012`, `T014`) is complete and publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with 81 published dishes, dish search, sticky toolbar, mobile horizontal-snap packages, and selecting both wedding food packages (`packageIds`) and individual dishes (`dishIds`) into the basket, `@vannceo` Telegram handoff, and Khmer PDF «សន្លឹកមុខម្ហូប». `T013` (unique per-dish photorealistic `.webp` generation for the remaining 66 known dishes) remains blocked until `image-generator` quota resets (~4h 21m from `2026-11-29T01:15+07:00`) or real owner kitchen photos are provided.

## Last session

Completed, reviewed (`APPROVED`), and verified `T014` (`packageIds` selection on `PackageCard` / `PackageDialog`, synchronized `aria-pressed` / `aria-live`, backward-compatible `localStorage`, smart Khmer counts, combined `@vannceo` Telegram handoff, and multi-page Khmer PDF «សន្លឹកមុខម្ហូប»); kept `T013` marked `blocked` in `brain/TASKS.md`.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Replace sample category/package `.webp` placeholders in `public/images/` with real dish and banquet photos (`480w`/`960w` WebP).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts`.
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
