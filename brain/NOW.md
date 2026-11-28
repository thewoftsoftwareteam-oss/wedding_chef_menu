# NOW — current state

**Last updated:** 2026-11-28

## Current focus

MVP application (`T001`–`T011`) is complete and publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with dish search, sticky Search + Category toolbar, mobile horizontal-snap package cards, 82 published dishes (`175-8` hidden), 8 categories, and confirmed dishes for `កញ្ចប់មង្គលការប្រពៃណី`. Ready for owner confirmation of the remaining two sample packages (`pkg-special`, `pkg-family`), brand name/logo, raw dish proofreading, and real photography.

## Last session

Completed and verified `T001`–`T011`: full Wedding Chef Menu MVP, subpath `BASE_URL` asset support, GitHub Actions Pages workflow, social link preview thumbnail (`og-thumbnail.webp`), 8-category menu, confirmed dishes for `pkg-traditional`, dish search (`SearchInput`), sticky Search + Categories toolbar (with keyboard focus-clearance & 200%-zoom height guards), and mobile `< 640px` horizontal package snap layout.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Replace sample category/package `.webp` placeholders in `public/images/` with real dish and banquet photos (`480w`/`960w` WebP).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts`.
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
