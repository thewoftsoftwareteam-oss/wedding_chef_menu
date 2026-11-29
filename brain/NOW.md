# NOW — current state

**Last updated:** 2026-11-29

## Current focus

MVP application (`T001`–`T012`, `T013a`, `T014`, `T015`) is publicly live at `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` with 81 published dishes, search, sticky toolbar, wedding package and individual dish selection, `@vannceo` Telegram handoff, and Khmer PDF «សន្លឹកមុខម្ហូប». The source includes six owner dish photos after reviewed `T018` added `dish-82` (បាយស + បាយឆា); 77 other dishes and all three packages use `/images/fallback.webp`. The six probable image matches remain unconfirmed. The reviewed `T017` skill at `.codex/skills/wedding-menu-images/SKILL.md` guides future owner-photo imports. Pushing `main` starts the Pages deployment workflow.

## Last session

Completed and reviewed (`APPROVED`) `T018`: the clearly matched white-and-fried rice photo now has 480w/960w WebP assets and is wired only to `dish-82`. The image verifier, typecheck, 64 tests, subpath build, and rendered phone/desktop card and dialog checks passed. Original source images remain untouched and uncommitted.

## Next steps

1. Confirm final shop brand name, optional logo `.webp`, and proofreading of raw menu entries (`menus/menu_and_services_list.md`, especially `175-8` and OCR typos).
2. Add more confirmed owner dish and wedding banquet photos one-by-one in `public/images/dishes/` and `public/images/packages/` using `npm run optimize:dish-image -- <photo> <dish-id|pkg-id>` and set `photoSource: 'unique'` (see `brain/OWNER_IMAGE_GUIDE.md`).
3. Confirm final wedding food package names and dish lists in `src/data/packages.ts` (`pkg-special` & `pkg-family`).
4. Generate a printed QR code pointing to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` (or custom domain if added later).

## Blockers / open questions

- Final brand title/logo, real per-dish photography, and confirmed wedding package compositions await owner input.
- Custom domain (`CNAME`) is optional; current live public URL is `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
