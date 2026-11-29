# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T022`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», the **Fast-Track Content Rule** (`brain/RULES.md`), and the parallel batch photo importer (`npm run import:dishes`). The catalog holds 100 dishes (98 published; `dish-11` and `dish-75` hidden) with 79 owner dish photos (`161` WebP assets total), while 21 dishes (19 published) and all 3 packages use `/images/fallback.webp`. Pushing `main` starts the Pages deployment workflow.

## Last session

Completed `T022` and `T023` (approved by `reviewer`): added the canonical **Fast-Track Content Rule** in `brain/RULES.md` (cross-referenced from `AGENTS.md`, `GEMINI.md`, and `.codex/skills/wedding-menu-images/SKILL.md`), built the parallel batch importer `scripts/import-dishes.mjs` (`npm run import:dishes` with `--dry-run`, `--apply`, `--update-data`, `--concurrency`, `--contact-sheet`, `--crop`) backed by `scripts/lib/{ts-loader,optimize-image,dish-matcher,dishes-updater}.mjs`, refactored seeded assertions in `filterDishes.test.ts`, `MenuSection.test.tsx`, `resolvePackages.test.ts`, and `PackagesSection.test.tsx` to be data-driven, and updated `scripts/import-dishes.test.mjs` + DI seams to run 100% in pure Node without external `PIL`/`cwebp` binaries (`77/77` Vitest checks passing).

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add future confirmed owner dish/package photos via the fast-track workflow (`npm run import:dishes -- --dir <folder> --dry-run` -> `--apply --update-data --contact-sheet /tmp/sheet.png` or `npm run optimize:dish-image -- <photo> <id>`); keep ambiguous items on `/images/fallback.webp`.
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
