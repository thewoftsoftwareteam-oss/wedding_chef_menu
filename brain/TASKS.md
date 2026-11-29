# Task board

For Gemini CLI, the main session records the task proposed by `coordinator`, assigns implementation to `developer`, and invokes `reviewer` before marking it done. Gemini subagents return findings to the main session and do not invoke one another.

Statuses: `backlog` → `assigned` → `ready for review` → `changes requested` or `done`.

## T001 — Project foundation, menu data, WebP assets, and category menu UI

- Status: done
- Assignee: none
- Scope:
  - Initialize React + TypeScript + Vite (`package.json`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, Vitest + Testing Library setup).
  - Create global solid-color design tokens (`src/app/tokens.css`), base styles (`src/app/global.css`), and app shell (`src/app/App.tsx`, `src/app/App.module.css`) with zero CSS gradients.
  - Add domain types (`src/types/menu.ts`), shop/menu seed data (`src/data/site.ts`, `src/data/categories.ts`, `src/data/dishes.ts`) using `menus/menu_and_services_list.md` (`175-8` marked `isPublished: false`).
  - Prepare genuine optimized `.webp` images in `public/images/` (`fallback.webp` and multi-size `480w`/`960w` category placeholder dish photos).
  - Implement `src/features/menu/` (`filterDishes.ts`, `MenuSection.tsx`) and reusable UI in `src/components/` (`Header`, `Footer`, `CategoryFilter`, `DishCard`, `DishDialog`) plus tests (`filterDishes.test.ts`, `MenuSection.test.tsx`).
- Spec reference: `spec.md` §1, §3.1–§3.3, §3.5–§3.7, §4, §5, §6, §7 (#1–#3, #5–#6, #10–#13)
- Acceptance criteria:
  - `npm run build` and `npx tsc --noEmit` succeed with zero errors; zero CSS gradients exist in `.css` files.
  - Changing `src/data/dishes.ts` or `src/data/categories.ts` updates displayed menu without touching UI components.
  - Only `isPublished: true` dishes render (`175-8` hidden); «ទាំងអស់» shows all published dishes sorted by `order`; category chips filter immediately without reload and show «មិនមានម្ហូបក្នុងប្រភេទនេះ» when empty.
  - Clicking a dish opens `DishDialog` with enlarged `.webp` photo, name, and category; closes on button, `Escape`, and backdrop click; restores focus to the triggering button.
  - Every image in `public/images/` is a genuine RIFF/WEBP binary (`srcset`/`sizes` used for card vs dialog), and image error falls back to `/images/fallback.webp`.
  - Rendered UI verified across 320px, 375px, 768px, 1024px, 1440px (portrait & landscape) and 200% zoom with zero horizontal page overflow and clean Khmer wrapping.
  - Vitest tests in `src/features/menu/*.test.ts(x)` pass.
- Developer report: Implemented React + TypeScript + Vite foundation, CSS Modules + design tokens, `src/types/menu.ts`, `src/data/` seeded from `menus/menu_and_services_list.md` (`175-8` unpublished), 14 genuine optimized `.webp` files in `public/images/`, `src/features/menu/`, `src/components/`, and Vitest tests; resolved all 4 review findings (`DishDialog.module.css` `flex-shrink: 0`, `DishDialog.tsx` Tab trap, `DishCard.tsx` span title, `src/utils/khmer.ts` + `Footer.tsx` dynamic Khmer numerals) and verified 11/11 tests, build, zero gradients, and Chrome 320px/200% zoom.
- Reviewer verdict: APPROVED (re-review verified all 4 fixes; 11/11 tests pass, build passes, zero gradients, Chrome 320–1440px + 200% zoom verified).

## T002 — Wedding food packages section, resolution logic, and package detail dialog

- Status: done
- Assignee: none
- Scope:
  - Add `WeddingPackage` type in `src/types/menu.ts` (`dishIds` referencing `Dish.id`, `isPublished`, `order`, optional `image960`, `description`) and `ResolvedWeddingPackage` in `src/features/packages/resolvePackages.ts`.
  - Add provisional sample `WEDDING_PACKAGES` in `src/data/packages.ts` referencing real published `Dish.id` values from `src/data/dishes.ts` (never duplicating dish text/images, no prices, never referencing unpublished `dish-75`).
  - Create 3 pairs of genuine optimized `.webp` package images in `public/images/packages/` (`*-480.webp` and `*-960.webp` at 4:3, RIFF/WEBP binaries, with fallback to `/images/fallback.webp`).
  - Implement `src/features/packages/` (`resolvePackages.ts`, `PackagesSection.tsx`, `PackagesSection.module.css`), extract shared accessible modal infrastructure (`src/components/Modal/` or `useModalDialog` used by both `DishDialog` and `PackageDialog`), add `src/components/PackageCard/` and `src/components/PackageDialog/`, and render `PackagesSection` above `MenuSection` in `src/app/App.tsx`.
  - Add tests: `src/features/packages/resolvePackages.test.ts` and `src/features/packages/PackagesSection.test.tsx`.
- Spec reference: `spec.md` §3.4, §4 (`WeddingPackage`), §5 (page structure & zero gradients), §6, §7 (#4–#6, #10–#12)
- Acceptance criteria:
  - `npm run typecheck` and `npm run build` pass; zero CSS gradients across `.css` files; zero prices/checkout controls.
  - `src/data/packages.ts` references dishes solely via `dishIds`; `resolvePublishedPackages` hides unpublished packages, sorts by `order`, deduplicates `dishIds`, and excludes missing/unpublished `dishIds` (e.g. `dish-75`).
  - `App.tsx` renders `Header` → `PackagesSection` («កញ្ចប់ម្ហូបរោងការ») → `MenuSection` → `Footer`; each published package card shows `.webp` image, package name, and included dish list.
  - Clicking a package opens `PackageDialog` with enlarged `.webp` image, package name, optional description, and full dish list (thumbnail, dish name, category name); closes via close button, `Escape`, or backdrop click; traps `Tab`/`Shift+Tab`; returns focus to triggering button (`DishDialog` behavior remains intact).
  - All `public/images/packages/*.webp` pass RIFF/WEBP binary validation, use `srcset`/`sizes`, and broken images fall back cleanly to `/images/fallback.webp`.
  - Rendered UI verified across 320px, 375px, 768px, 1024px, 1440px (portrait & landscape) and 200% text zoom with zero horizontal page overflow and clean Khmer wrapping.
  - All `T001` + `T002` Vitest tests pass.
- Developer report: Added `WeddingPackage` (`src/types/menu.ts`), provisional `WEDDING_PACKAGES` (`src/data/packages.ts` referencing published `Dish.id` values only, zero prices), 6 genuine 4:3 `.webp` files in `public/images/packages/`, shared `Modal`, `FallbackImage`, and `useDialogReturnFocus` primitives, `PackageCard`, `PackageDialog`, `src/features/packages/` (`resolvePackages.ts`, `PackagesSection.tsx`), and integrated `PackagesSection` above `MenuSection` in `App.tsx`. Verified `typecheck`, `vitest` (17/17), `build`, zero gradients, 20 RIFF/WEBP files, and Chrome 320–1440px + 200% zoom (`PackageDialog` + `DishDialog`).
- Reviewer verdict: APPROVED (all acceptance criteria passed; 17/17 tests, build, zero gradients, 20 RIFF/WEBP files, and Chrome 320–1440px + 200% zoom verified).

## T003 — Selection basket, browser persistence, and copy-list UI

- Status: done
- Assignee: none
- Scope:
  - Add `SelectionBasket` (`{ dishIds: string[] }`) to `src/types/menu.ts`.
  - Implement `src/features/basket/`:
    - `basketLogic.ts` (`normalizeBasketDishIds`, `toggleDishInBasket`, `removeDishFromBasket`, `resolveBasketDishes`, `formatBasketAsText`).
    - `basketStorage.ts` (`loadBasketDishIds`, `saveBasketDishIds` using `localStorage`, storing only `dishIds`, safely handling unavailable/corrupted storage and pruning stale/unpublished IDs including `dish-75`).
    - `useSelectionBasket.ts` hook exposing state and basket actions.
    - `BasketDialog.tsx` & `.module.css` (using shared `Modal` `size="lg"`, chef-readable numbered list with `.webp` thumbnails + fallback, single-item remove, inline clear-all confirmation, empty state «មិនទាន់មានម្ហូបក្នុងកន្រ្តកនៅឡើយទេ» + «ត្រឡប់ទៅមីនុយ», «ចម្លងបញ្ជីម្ហូប» clipboard copy with fallback and `role="status"` feedback, and optional `handoffSlot?: ReactNode` for `T004`/`T005`).
    - `BasketFloatingButton.tsx` & `.module.css` (persistent reachable trigger when items are selected, with safe bottom padding so it never covers cards or footer links).
  - Update `Header` (accessible basket button + live Khmer count), `DishCard` (sibling «រើសម្ហូប» / «✓ បានរើស» button with `aria-pressed`, zero nested buttons), `DishDialog` (synchronized select/deselect button), `MenuSection` (passing selection state/callbacks + `aria-live="polite"` selection feedback), and `App.tsx`.
  - Add tests: `src/features/basket/basketLogic.test.ts`, `src/features/basket/basketStorage.test.ts`, `src/features/basket/BasketIntegration.test.tsx`.
- Spec reference: `spec.md` §3.8–§3.10, §4 (`SelectionBasket`), §5, §6, §7 (#7–#10)
- Acceptance criteria:
  - `npm run typecheck` and `npm run build` pass; zero CSS gradients; zero prices, checkout, or website ordering buttons.
  - Clicking «រើសម្ហូប» on `DishCard` or `DishDialog` toggles selection without duplicates; `DishCard` has zero nested `<button>` elements; live Khmer count updates across header and floating triggers.
  - `localStorage` stores ONLY `{ dishIds }`; reload restores published selections; corrupted JSON, unavailable storage, or stale/unpublished IDs (like `dish-75`) are safely pruned without crashing.
  - `BasketDialog` displays thumbnails (with fallback), dish names, and category names; supports single-item removal, inline confirmation before clearing all, empty state with «ត្រឡប់ទៅមីនុយ», and «ចម្លងបញ្ជីម្ហូប» with accessible success/failure feedback.
  - `BasketDialog` traps `Tab`/`Shift+Tab`, closes on button / `Escape` / backdrop click, manages focus cleanly after clearing all items, and restores focus to whichever trigger opened it.
  - Rendered UI verified across 320px, 375px, 768px, 1024px, 1440px (portrait & landscape) and 200% text zoom: zero horizontal page overflow, zero content obscured by floating/header basket controls, and clean Khmer wrapping.
  - All `T001`–`T003` Vitest tests pass (`npm test`).
- Developer report: Added `SelectionBasket` (`src/types/menu.ts`), `src/features/basket/` (`basketLogic.ts`, `basketStorage.ts`, `useSelectionBasket.ts`, `BasketDialog.tsx`, `BasketFloatingButton.tsx`), `DishCard` & `DishDialog` selection toggles, `Header` basket trigger, `useDialogReturnFocus` fallback ref, `Footer` clearance, `MenuSection` live selection announcements, and 10 new Vitest tests. Verified `typecheck`, `vitest` (27/27), `build`, zero gradients, data separation, and Chrome 320–1440px + 200% zoom including reload persistence, stale/unpublished `dish-75` pruning, and clearance above `BasketFloatingButton`.
- Reviewer verdict: APPROVED (all acceptance criteria passed; 27/27 tests, build, zero gradients, data separation, and Chrome 320–1440px + 200% zoom including reload persistence, pruning, and floating button clearance verified).

## T004 — Event inquiry form, single-source summary, and Telegram handoff

- Status: done
- Assignee: none
- Scope:
  - Add `EventInquiry` (`guestName?`, `contact?`, `eventDate?`, `eventLocation?`, `note?`) to `src/types/menu.ts`.
  - Extract shared `copyTextToClipboard` into `src/utils/clipboard.ts` and reuse it in `BasketDialog` and `HandoffSection`.
  - Implement `src/features/handoff/`:
    - `handoffSummary.ts` (`HandoffSummary`, `buildHandoffSummary`, `formatHandoffMessage` — returning `null` when empty, trimming/omitting blank inquiry fields, single-source summary for Telegram and `T005` PDF, zero prices/payment/receipt text).
    - `validateInquiry.ts` (`validateEventInquiry` — all fields optional, validates only non-empty fields: phone/Telegram `@username` contact, valid local `YYYY-MM-DD` non-past date, length limits, clear Khmer errors).
    - `telegramLink.ts` (`buildTelegramChatUrl`, `buildTelegramShareUrl` stripping `@`, building `https://t.me/vannceo?text=...`, flagging oversized URLs `isUrlTooLong`, zero bot tokens/secrets).
    - `HandoffSection.tsx` & `.module.css` (mounted via `BasketDialog` `handoffSlot` only when basket non-empty, ephemeral `EventInquiry` state in `App.tsx`, accessible form inputs with `aria-invalid`/`aria-describedby`, pre-send summary preview, «ផ្ញើទៅម្ចាស់តាម Telegram» link opening `t.me/vannceo?text=...`, explicit reminder that guest must press Send in Telegram and site cannot verify delivery, «ចម្លងសារសម្រាប់ Telegram» + direct «បើក chat @vannceo» fallback, optional `pdfActionSlot?: ReactNode` reserved for `T005`).
  - Add tests: `src/features/handoff/handoffSummary.test.ts`, `validateInquiry.test.ts`, `telegramLink.test.ts`, `HandoffIntegration.test.tsx`.
- Spec reference: `spec.md` §3.11–§3.12, §4 (`EventInquiry`), §5, §6, §7 (#14–#15)
- Acceptance criteria:
  - `npm run typecheck` and `npm run build` pass; zero CSS gradients; zero bot tokens/secrets; zero prices or receipt/payment wording.
  - `EventInquiry` stays ephemeral in React state and is NEVER stored in `localStorage` (`localStorage` stores ONLY `{ dishIds }`).
  - Empty basket hides/blocks handoff; leaving all 5 optional inquiry fields blank permits Telegram handoff; invalid optional input blocks Telegram link navigation, shows inline Khmer errors (`aria-invalid`/`aria-describedby`), and focuses the first invalid control.
  - Preview text matches `https://t.me/vannceo?text=...` (URL-encoded, no `@` in path); UI explicitly states guest must press Send inside Telegram (never claims delivery); copy-message fallback and direct `https://t.me/vannceo` link work with `role="status"` feedback. No real Telegram message sent during tests.
  - Rendered UI verified across 320px, 375px, 768px, 1024px, 1440px (portrait & landscape) and 200% text zoom: zero horizontal overflow in page or `BasketDialog`, clean wrapping on long Khmer notes/preview.
  - All `T001`–`T004` Vitest tests pass (`npm test`).
- Developer report: Added `EventInquiry` (`src/types/menu.ts`), shared `src/utils/clipboard.ts`, `src/features/handoff/` (`handoffSummary.ts`, `validateInquiry.ts`, `telegramLink.ts`, `HandoffSection.tsx/.module.css`), ephemeral inquiry state + handoff wiring in `src/app/App.tsx`, and 4 new test files. Verified `typecheck`, `vitest` (36/36), `build`, zero gradients/secrets/prices, `localStorage` storing only `dishIds`, and Chrome 320–1440px + 200% zoom without sending real Telegram messages.
- Reviewer verdict: APPROVED (all acceptance criteria passed; 36/36 tests, build, zero gradients/secrets/prices, ephemeral inquiry state, and Chrome 320–1440px + 200% zoom verified).

## T005 — Khmer-readable PDF («សន្លឹកមុខម្ហូប»), Web Share, and full MVP verification

- Status: done
- Assignee: none
- Scope:
  - Add `jspdf` dependency (`package.json`) loaded dynamically (`await import('jspdf')`) so PDF assembly lives in a lazy chunk without bloating initial menu load.
  - Implement `src/features/handoff/pdfSummary.ts` (pure layout/content builder `buildPdfDocumentContent` + multi-page A4 high-DPI `<canvas>` renderer awaiting `document.fonts.ready` with bundled `Kantumruy Pro`, grapheme-safe Khmer wrapping via `Intl.Segmenter('km', { granularity: 'grapheme' })`, solid light styling with zero gradients, title «សន្លឹកមុខម្ហូប», shop & owner contact info, populated optional guest/event inquiry fields, numbered dishes + categories, total count, consultation disclaimer, zero prices/payment/receipt text, PDF metadata title «សន្លឹកមុខម្ហូប», output filename `សន្លឹកមុខម្ហូប.pdf`).
  - Implement `src/features/handoff/pdfActions.ts` (`downloadPdfBlob`, `canSharePdfFile`, `sharePdfFile` handling `AbortError` cleanly without false error messages).
  - Integrate «ទាញយកសន្លឹកមុខម្ហូប (PDF)» and conditional «ចែករំលែក PDF» (shown only when `canSharePdfFile()` is true) into `HandoffSection.tsx` / `App.tsx` with shared validation (`validateEventInquiry` blocking invalid inquiry and focusing first invalid field), loading state (`កំពុងបង្កើត PDF...`, `aria-busy`), and accessible `role="status"` feedback.
  - Add `src/features/handoff/pdfSummary.test.ts` and expand `src/features/handoff/HandoffIntegration.test.tsx`.
  - Run full MVP verification (`spec.md` §7 #1–#16): real rendered PDF check (`%PDF-` header + multi-page Khmer text rendering inspection), `typecheck`, `test`, `build` (confirming lazy `jspdf` chunk), zero CSS gradients, all `.webp` headers, responsive 320–1440px + 200% zoom, `localStorage` hygiene, zero real Telegram sends.
- Spec reference: `spec.md` §3.13, §4, §5, §6, §7 (#1–#16)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` pass; `jspdf` is bundled in a separate async chunk; zero CSS gradients across `.css` files.
  - Clicking «ទាញយកសន្លឹកមុខម្ហូប (PDF)» builds a valid `%PDF-` file named `សន្លឹកមុខម្ហូប.pdf` from the active `HandoffSummary`, visually verified as readable Khmer («សន្លឹកមុខម្ហូប», subscripts/vowels, inquiry fields, numbered dishes + categories, multi-page pagination, zero prices/receipt wording).
  - Empty basket cannot trigger PDF; invalid optional fields block PDF download/share, show Khmer errors, and focus the first invalid input; blank optional fields allow immediate download/share.
  - «ចែករំលែក PDF» renders only when `navigator.canShare({ files })` returns true; cancelling native share (`AbortError`) avoids misleading errors; download always remains available.
  - Full MVP audit passes across `320`, `375`, `768`, `1024`, `1440`px (portrait & landscape) + `200%` text zoom with zero horizontal overflow, verified WebP binaries, keyboard/focus accessibility, and clean `localStorage` (`{ dishIds }` only).
- Developer report: Added `jspdf` lazy dynamic import (`package.json`), `src/features/handoff/pdfSummary.ts` (single-source `buildPdfDocumentContent`, multi-page high-DPI `<canvas>` A4 renderer using `Kantumruy Pro` + grapheme-safe Khmer wrapping, solid light design with title «សន្លឹកមុខម្ហូប»), `src/features/handoff/pdfActions.ts` (download & `canSharePdfFile` / `sharePdfFile` with `AbortError` handling), `HandoffSection` PDF controls + `App.tsx` wiring, and PDF/integration tests. Verified `typecheck`, `vitest` (41/41), `build` (lazy `jspdf` chunk), 20 RIFF/WEBP files, zero gradients/secrets, Chrome 320–1440px + 200% zoom, and real 1-page (12 dishes) & 3-page (76 dishes) `%PDF-` outputs rendered via `pdftoppm`.
- Reviewer verdict: APPROVED (T005 and full MVP spec.md §7 #1–#16 passed; 41/41 tests, lazy jspdf chunk, zero gradients/secrets/prices, 20 RIFF/WEBP assets, real 3-page Khmer PDF inspected via pdftoppm, and Chrome 320–1440px + 200% zoom verified).

## T006 — GitHub Pages deployment workflow and subpath `BASE_URL` support

- Status: done
- Assignee: none
- Scope:
  - Update `vite.config.ts` with `normalizeBasePath(process.env.VITE_BASE_PATH)` defaulting to `'/'` locally and normalizing subpaths like `/wedding_chef_menu/`.
  - Update `index.html` favicon link to `%BASE_URL%images/favicon.webp`.
  - Add `src/utils/assetUrl.ts` (`resolvePublicAssetUrl`) and wire `src/components/FallbackImage/FallbackImage.tsx` so `src`, `src960`, `srcSet`, and `fallbackSrc` respect `import.meta.env.BASE_URL` cleanly under both `/` and `/wedding_chef_menu/`.
  - Create `.github/workflows/deploy-pages.yml` (`push` to `main` + `workflow_dispatch`, `permissions: contents: read, pages: write, id-token: write`, `concurrency: pages`, running `typecheck`, `test`, `VITE_BASE_PATH=/wedding_chef_menu/ npm run build`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`).
  - Add tests: `src/utils/assetUrl.test.ts` and `src/components/FallbackImage/FallbackImage.test.tsx`.
- Spec reference: `spec.md` §6 (static hosting), §7 (#13)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` pass with zero errors (preserving default `/` behavior).
  - `VITE_BASE_PATH=/wedding_chef_menu/ npm run build` builds `dist/index.html` referencing `/wedding_chef_menu/images/favicon.webp` and `/wedding_chef_menu/assets/...`; serving under `/wedding_chef_menu/` via `vite preview` in headless Chrome loads all images, fonts, favicon, and lazy `jspdf` chunk with HTTP 200 and zero 404s, and broken image fallback resolves to `/wedding_chef_menu/images/fallback.webp`.
  - `.github/workflows/deploy-pages.yml` is valid YAML with required GitHub Pages permissions and build/deploy steps.
- Developer report: Added `src/utils/basePath.ts` (`normalizeBasePath`), `src/utils/assetUrl.ts` (`resolvePublicAssetUrl`), `vite.config.ts` (`VITE_BASE_PATH` support), `index.html` (`%BASE_URL%images/favicon.webp`), `FallbackImage` baseUrl resolution, `.github/workflows/deploy-pages.yml` (Pages build & deploy workflow), and 6 new Vitest tests. Verified YAML syntax, `typecheck`, `vitest` (47/47), both `/` and `/wedding_chef_menu/` builds, and headless Chrome at `http://127.0.0.1:4174/wedding_chef_menu/` (79/79 images loaded, HTTP 200 across favicon/fonts/lazy `jspdf`, fallback `/wedding_chef_menu/images/fallback.webp`, zero 404s or console errors).
- Reviewer verdict: APPROVED (T006 passed; 47/47 tests, YAML check, default & /wedding_chef_menu/ subpath builds, and Chrome subpath preview with 79/79 images, fonts, favicon, and lazy jspdf chunk verified).

## T007 — Social link preview thumbnail and Open Graph / Twitter metadata

- Status: done
- Assignee: none
- Scope:
  - Create genuine `1200x630` optimized `.webp` social preview banner (`public/images/og-thumbnail.webp`) combining solid `#faf8f5`/`#ffffff`/`#9a3412` editorial Khmer title panel (rendered with `Kantumruy Pro` via headless Chrome so Khmer subscripts/vowels shape cleanly, zero gradients) and the generated feast photo `/Users/vanthiev/.gemini/antigravity/brain/ea4038bc-dfc4-494b-ba63-bcf43ea7b7bc/og_thumbnail_1795884582041.jpg`, encoded via `cwebp`.
  - Add `src/utils/siteMeta.ts` (`DEFAULT_SITE_URL`, `resolveSiteMetaUrls`, `injectSiteMetaPlaceholders`) and wire Vite `transformIndexHtml` in `vite.config.ts` so `dist/index.html` embeds static absolute `https://...` URLs.
  - Add static `<link rel="canonical">`, Open Graph (`og:type`, `og:locale`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image`, `og:image:type`, `og:image:width`, `og:image:height`, `og:image:alt`), and Twitter Card (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`) tags in `index.html`.
  - Pass `VITE_SITE_URL: https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` in `.github/workflows/deploy-pages.yml`.
  - Add unit/HTML-meta tests in `src/utils/siteMeta.test.ts`.
- Spec reference: `spec.md` §1, §5, §6, §7 (#12, #13), `brain/RULES.md`
- Acceptance criteria:
  - `public/images/og-thumbnail.webp` has `RIFF...WEBP` binary header, exact `1200x630` dimensions, lightweight byte size, zero gradients, and readable Khmer typography verified visually.
  - `VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build` produces `dist/index.html` with static absolute `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/` and `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/images/og-thumbnail.webp` URLs, zero leftover `%...%` placeholders, and `dist/images/og-thumbnail.webp` serving HTTP 200 under preview.
  - `npm run typecheck`, `npm test` (existing 47 + `siteMeta.test.ts`), `npm run build`, and `.github/workflows/deploy-pages.yml` YAML validation pass.
- Developer report: Created `public/images/og-thumbnail.webp` (`1200x630`, `RIFF...WEBP` 77,650 B, zero gradients, `Kantumruy Pro` Khmer text + banquet photo), `src/utils/siteMeta.ts`, `vite.config.ts` (`siteMetaHtmlPlugin`), Open Graph/Twitter/canonical tags in `index.html`, `.github/workflows/deploy-pages.yml` (`VITE_SITE_URL`), and `src/utils/siteMeta.test.ts` (DOMParser meta assertions). Verified `webpinfo`, YAML, `typecheck`, `vitest` (50/50), subpath build & HTTP 200 on `/wedding_chef_menu/images/og-thumbnail.webp`.
- Reviewer verdict: APPROVED (T007 passed; 50/50 tests, `1200x630` RIFF/WEBP verified visually & structurally, zero gradients, static absolute OG/Twitter/canonical URLs, and subpath HTTP 200 verified).

## T008 — Confirm 7-category menu structure, remap former `sides` dishes, and add category/empty-state integrity tests

- Status: done
- Assignee: none
- Scope:
  - Update `src/data/categories.ts` to the owner's exact 7 confirmed categories in exact order:
    1. `appetizers` → `អាហារសាមគ្គី` (`order: 1`)
    2. `salads` → `ញាំ ភ្លា` (`order: 2`)
    3. `specials` → `ដុត ចំហុយ អាំង` (`order: 3`)
    4. `stir-fries` → `ឆា` (`order: 4`)
    5. `soups` → `សម្ល ស៊ុប` (`order: 5`)
    6. `rice` → `បាយស បាយឆា` (`order: 6`, empty pending owner dishes)
    7. `desserts` → `បង្អែម` (`order: 7`, empty pending owner dishes)
  - Update `src/data/dishes.ts`: replace `'sides'` in `CategorySlug` with `'rice' | 'desserts'`, remap `dish-67` (`ខគោនំប៉័ង`) → `'soups'`, `dish-74` (`បានគាត់ត្រ`), `dish-extra-khtei` (`ខ្ទី`), `dish-extra-roti` (`រ៉ូទី`), and unpublished `dish-75` (`175-8`, `isPublished: false`) → `'appetizers'` (commenting provisional assignments clearly).
  - Expand `src/features/menu/filterDishes.test.ts` and `src/features/menu/MenuSection.test.tsx` to assert all 7 categories in exact order, zero orphan dishes / zero `'sides'` references, `76` published dishes + `175-8` hidden, and empty state «មិនមានម្ហូបក្នុងប្រភេទនេះ» for `បាយស បាយឆា` and `បង្អែម`.
  - Keep `src/components/*`, `src/features/menu/MenuSection.tsx`, `src/features/menu/filterDishes.ts`, `src/data/packages.ts`, and `src/data/site.ts` untouched (`spec.md` §7 #11).
- Spec reference: `spec.md` §3.3, §3.7, §4, §5, §7 (#2, #3, #6, #10, #11)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` (plus `VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build`) pass with zero errors.
  - Only `src/data/categories.ts`, `src/data/dishes.ts`, `src/features/menu/filterDishes.test.ts`, and `src/features/menu/MenuSection.test.tsx` are edited in code/tests.
  - Category bar displays «ទាំងអស់» + the 7 owner-confirmed categories in order `1`–`7`.
  - Every published dish (`76` total; `dish-75` hidden) maps to a valid active category; `'sides'` is removed; clicking `បាយស បាយឆា` or `បង្អែម` displays `0 មុខ` and «មិនមានម្ហូបក្នុងប្រភេទនេះ»; `WEDDING_PACKAGES` continues resolving cleanly (`dish-67` now labeled `សម្ល ស៊ុប`).
  - Rendered headless Chrome verification across `320`, `375`, `768`, `1024`, `1440`px + `200%` zoom passes with zero horizontal overflow and `79/79` loaded `.webp` images.
- Developer report: Updated only `src/data/categories.ts`, `src/data/dishes.ts`, `src/features/menu/filterDishes.test.ts`, and `src/features/menu/MenuSection.test.tsx`. Set the 7 exact owner categories in order (`1`–`7`), remapped former `sides` dishes (`dish-67` → `soups`, `dish-74`/`dish-75`/`dish-extra-khtei`/`dish-extra-roti` → `appetizers`, keeping `175-8` unpublished), and verified `typecheck`, `vitest` (51/51), default & subpath builds, and Chrome `320`–`1440`px + `200%` zoom (`79/79` images loaded, empty states for `បាយស បាយឆា` and `បង្អែម`).
- Reviewer verdict: APPROVED (T008 passed; zero UI code touched, 51/51 tests, default & /wedding_chef_menu/ builds, and Chrome 320–1440px + 200% zoom with 79/79 images and empty states verified).

## T009 — Restore original 6 categories (renaming `appetizers` to `អាហារសាមគ្គី`), keep `បាយស បាយឆា` and `បង្អែម` empty, and update integrity/UI tests

- Status: done
- Assignee: none
- Scope:
  - Update `src/data/categories.ts` to the user-confirmed 8 categories in exact order `1`–`8`:
    1. `appetizers` → `អាហារសាមគ្គី` (`order: 1`)
    2. `salads` → `ញាំ និងភ្លា` (`order: 2`)
    3. `stir-fries` → `ម្ហូបឆា` (`order: 3`)
    4. `specials` → `ម្ហូបពិសេស និងដុត/ចំហុយ` (`order: 4`)
    5. `soups` → `សម្ល និងស៊ុប` (`order: 5`)
    6. `sides` → `ម្ហូបបន្ថែម និងនំ` (`order: 6`)
    7. `rice` → `បាយស បាយឆា` (`order: 7`, empty pending owner dishes)
    8. `desserts` → `បង្អែម` (`order: 8`, empty pending owner dishes)
  - Update `src/data/dishes.ts`: restore `'sides'` in `CategorySlug` (`'appetizers' | 'salads' | 'stir-fries' | 'specials' | 'soups' | 'sides' | 'rice' | 'desserts'`) and restore `dish-67` (`ខគោនំប៉័ង`), `dish-74` (`បានគាត់ត្រ`), `dish-75` (`175-8`, `isPublished: false`), `dish-extra-khtei` (`ខ្ទី`), and `dish-extra-roti` (`រ៉ូទី`) back to `'sides'`.
  - Update `src/features/menu/filterDishes.test.ts` and `src/features/menu/MenuSection.test.tsx` to match the 8-category structure, restored `sides` dishes, and empty states for `បាយស បាយឆា` and `បង្អែម`.
  - Keep `src/components/*`, `MenuSection.tsx`, `filterDishes.ts`, `packages.ts`, `site.ts`, and `public/images/*` untouched (`spec.md` §7 #11).
- Spec reference: `spec.md` §3.3, §3.7, §4, §5, §7 (#2, #3, #6, #10, #11)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` (plus subpath build) pass with zero errors.
  - Only `src/data/categories.ts`, `src/data/dishes.ts`, `src/features/menu/filterDishes.test.ts`, and `src/features/menu/MenuSection.test.tsx` change.
  - Category filter renders «ទាំងអស់» + the 8 exact categories in order `1`–`8`.
  - All 76 published dishes (`dish-75` hidden) map cleanly; `sides` renders its 4 published dishes (`pkg-family` shows `ខគោនំប៉័ង` as `ម្ហូបបន្ថែម និងនំ`); `បាយស បាយឆា` and `បង្អែម` show `0 មុខ` and «មិនមានម្ហូបក្នុងប្រភេទនេះ».
  - Headless Chrome verification across `320`, `375`, `768`, `1024`, `1440`px + `200%` zoom passes with zero horizontal page overflow and `79/79` loaded `.webp` images.
- Developer report: Updated only `src/data/categories.ts`, `src/data/dishes.ts`, `src/features/menu/filterDishes.test.ts`, and `src/features/menu/MenuSection.test.tsx`. Restored original 6 categories (`appetizers` renamed to `អាហារសាមគ្គី`) plus `បាយស បាយឆា` (`order: 7`) and `បង្អែម` (`order: 8`), restored `sides` on `dish-67`/`dish-74`/`dish-75`/`dish-extra-khtei`/`dish-extra-roti` (`175-8` hidden), and verified `typecheck`, `vitest` (51/51), default & subpath builds, and Chrome `320`–`1440`px + `200%` zoom (`79/79` loaded images).
- Reviewer verdict: APPROVED (T009 passed; zero UI code touched, 51/51 tests, default & /wedding_chef_menu/ builds, and Chrome 320–1440px + 200% zoom with 79/79 loaded images and restored `sides` verified).

## T010 — Update `pkg-traditional` with owner's 8 confirmed dishes, add missing dishes + `rice`/`desserts` sample `.webp` photos, and expand package/menu tests

- Status: done
- Assignee: none
- Scope:
  - Convert generated rice & dessert sample photos into genuine 4:3 optimized `.webp` files in `public/images/dishes/` (`rice-480.webp`, `rice-960.webp`, `desserts-480.webp`, `desserts-960.webp` at `480x360` and `960x720`).
  - Update `src/data/categories.ts` comment (removing the now-obsolete empty-category note for `rice` and `desserts`).
  - Add 6 published dishes (`dish-78`..`dish-83`) in `src/data/dishes.ts`: `ញាំបង្គារជើងមាន់` (`salads`), `បង្កងខ្ទិះនំប៉័ង` (`sides`), `ត្រីតុកែចំហុយទឹកស៊ីអ៉ីវ` (`specials`), `សម្លម្ជូរពងត្រី + ត្រីឆ្អើរ` (`soups`), `បាយស + បាយឆា` (`rice`), `បង្អែមលោតឆិត` (`desserts`), bringing `DISHES` to `83` entries (`82` published, `dish-75` hidden).
  - Update `pkg-traditional` («កញ្ចប់មង្គលការប្រពៃណី») in `src/data/packages.ts` to reference `['dish-02', 'dish-78', 'dish-79', 'dish-24', 'dish-80', 'dish-81', 'dish-82', 'dish-83']` in exact order `1`–`8`.
  - Update/expand `src/features/menu/filterDishes.test.ts`, `src/features/menu/MenuSection.test.tsx`, `src/features/packages/resolvePackages.test.ts`, and `src/features/packages/PackagesSection.test.tsx` (keeping empty-category unit/component test coverage intact).
  - Keep `src/components/*`, `MenuSection.tsx`, `filterDishes.ts`, `PackagesSection.tsx`, `resolvePackages.ts`, and `src/data/site.ts` untouched (`spec.md` §7 #11).
- Spec reference: `spec.md` §3.2–§3.4, §3.7, §4, §5, §7 (#2–#4, #6, #10–#12)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` (plus subpath build) pass with zero errors.
  - Only `public/images/dishes/{rice,desserts}-{480,960}.webp`, `src/data/{categories,dishes,packages}.ts`, and the 4 menu/package test files change; zero UI component edits.
  - `rice-*.webp` and `desserts-*.webp` are genuine `RIFF...WEBP` binaries (`480x360` and `960x720`), visually inspected and lightweight.
  - `pkg-traditional` displays `៨ មុខ` and lists all 8 confirmed dishes in exact order in both `PackageCard` and `PackageDialog`; `DISHES` has `82` published items (`dish-75` hidden); `rice` (`បាយស + បាយឆា`) and `desserts` (`បង្អែមលោតឆិត`) render cleanly; new dishes work in basket/Telegram/PDF.
  - Headless Chrome verification across `320`, `375`, `768`, `1024`, `1440`px + `200%` zoom (and subpath `/wedding_chef_menu/` preview) confirms `85/85` loaded `.webp` images (`HTTP 200`), zero horizontal overflow, and zero console errors.
- Developer report: Created genuine `RIFF...WEBP` files `rice-480/960.webp` and `desserts-480/960.webp` (`25` WebP files total, `webpinfo` valid), updated `src/data/categories.ts`, appended `dish-78`–`dish-83` in `src/data/dishes.ts` (`83` total, `82` published, `175-8` hidden), updated `pkg-traditional` `dishIds` in `src/data/packages.ts` to the 8 exact confirmed dishes in order, and updated `filterDishes.test.ts`, `MenuSection.test.tsx`, `resolvePackages.test.ts`, and `PackagesSection.test.tsx` (zero UI code edits). Verified `typecheck`, `vitest` (52/52), default & subpath builds, and headless Chrome across `320`–`1440`px + `200%` zoom (`85/85` images loaded, `pkg-traditional` card/dialog, `DishDialog`, basket, Telegram, and PDF).
- Reviewer verdict: APPROVED (T010 passed; zero UI code touched, 52/52 tests, 25 RIFF/WEBP verified visually & structurally, default & /wedding_chef_menu/ builds, and Chrome 320–1440px + 200% zoom with 85/85 loaded images verified).

## T011 — Dish search bar, sticky search + category toolbar, and mobile-friendly package/menu layout refinements

- Status: done
- Assignee: none
- Scope:
  - Update `spec.md` to promote dish search by name into confirmed scope (§3, §5, §6, §7) alongside sticky search + category toolbar and mobile horizontal-snap package layout.
  - Create reusable `src/components/SearchInput/SearchInput.tsx` and `.module.css` (solid light surface, zero gradients, explicit `font-size: 1rem` preventing iOS auto-zoom, `>= 44px` tap target, accessible label, clear button «សម្អាតការស្វែងរក» returning focus to the input).
  - Add `normalizeSearchQuery` and `filterDishes({ dishes, categoryId, searchQuery })` in `src/features/menu/filterDishes.ts` (preserving `filterDishesByCategory`).
  - Update `src/features/menu/MenuSection.tsx` & `.module.css`: place `<SearchInput>` directly above `<CategoryFilter>` inside a `.stickyControls` wrapper (`position: sticky; top: 0; z-index: 20;`, solid `#faf8f5` background, `@media (max-height: 480px)` static fallback for short landscape screens), add `#menu-section-heading` `scroll-margin-top`, preserve «មិនមានម្ហូបក្នុងប្រភេទនេះ» when search is empty, and add search-empty message + «សម្អាតការស្វែងរក» / «បង្ហាញប្រភេទទាំងអស់» reset buttons when search matches 0 dishes.
  - Mobile UX (`< 640px`): update `PackagesSection.tsx` / `.module.css` to render a horizontal snap strip (`84%` card width, subtle mobile swipe hint, quick-jump link `ទៅស្វែងរកមុខម្ហូប ↓`, keeping desktop `>= 640px` 3-column grid intact), tighten `PackageCard.module.css` (`16/10` media aspect on `< 640px`, `4/3` on `>= 640px`), and tighten `< 640px` padding/gaps in `Header.module.css` & `App.module.css`.
  - Expand `src/features/menu/filterDishes.test.ts` and `src/features/menu/MenuSection.test.tsx`.
- Spec reference: `spec.md` §3.2–§3.4, §3.7, §5, §6, §7 (#1, #3, #4, #6, #10, #11)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` (plus subpath build) pass; zero CSS gradients across `.css` files.
  - `SearchInput` renders above `CategoryFilter` with `font-size >= 16px`, `>= 44px` height/clear target, and clear button returning focus to input; `filterDishes` combines normalized Khmer search + active category without leaking `dish-75`.
  - Empty category (without search) keeps «មិនមានម្ហូបក្នុងប្រភេទនេះ»; empty search shows no-match Khmer text and working «សម្អាតការស្វែងរក» / «បង្ហាញប្រភេទទាំងអស់» reset actions.
  - In headless Chrome at `375x812` and `1280x800`, scrolling down to mid-page AND to the bottom of the page keeps `.stickyControls` (`SearchInput` + `CategoryFilter`) pinned at `top: 0` (`z-index: 20`, below `BasketFloatingButton` and `Modal`), while `568x320` short landscape switches to `position: static`.
  - On `< 640px` (`320px`, `375px`), `PackagesSection` scrolls horizontally inside `.grid` with Card 1 + peek of Card 2, zero page-level horizontal overflow (`scrollWidth <= innerWidth`), while `>= 640px` (`768px`, `1024px`, `1440px`) keeps the multi-column grid; all `85/85` `.webp` images load and `200%` text zoom passes with zero overflow.
- Developer report: Updated `spec.md`, created reusable `src/components/SearchInput/` (`fontSize: 1rem`, `>= 44px`, clear button returning focus), added `normalizeSearchQuery` + `filterDishes` in `src/features/menu/filterDishes.ts`, wrapped `SearchInput` + `CategoryFilter` inside `.stickyControls` in `MenuSection`, updated `< 640px` `PackagesSection` to `84%` horizontal snap cards + swipe hint + `#menu-section-heading` quick jump, tightened mobile padding/card ratio (`16/10` `< 640px`), and resolved both Major review findings (`scroll-padding-top: var(--menu-sticky-offset, 0px)` + `ResizeObserver` height/viewport guard `<= 34%`, physical `44px` tap targets, and single-row horizontal chips `< 1280px` keeping `.stickyControls` at `13.9%`–`24.8%` under `200%` zoom and `0` obscured `Shift+Tab` focus states). Verified `typecheck`, `vitest` (56/56), builds, zero gradients, and Chrome `320`–`1440`px + `200%` zoom.
- Reviewer verdict: APPROVED (re-review verified both sticky focus clearance and 200%-zoom sticky height fixes; 56/56 tests, builds, zero gradients, and Chrome 320–1440px + 200% zoom with 85/85 images and 0 obscured focus states verified).

## T012 — Fix 4 dish spellings/duplicate, assign `fallback.webp` placeholder to unknown dishes, and update tests

- Status: done
- Assignee: none
- Scope:
  - Update `src/data/dishes.ts` (keeping UI components, feature logic, `categories.ts`, `packages.ts`, `site.ts`, and `public/images/*` untouched):
    - Fix `dish-10` → `ចែយ៉ពពា`, `dish-11` → `ចាបបំពង` (`isPublished: false`, `usePlaceholder: true` as duplicate of published `dish-12` `ចាបបំពង`), `dish-22` → `ឆាបិស្ទឹក`, `dish-54` → `ម្ជូរព្រៃបង្គារ សាច់មាន់`.
    - Update `createDish(order, id, name, categoryId, options?)` with `{ isPublished?: boolean; usePlaceholder?: boolean }`: when `usePlaceholder: true`, set `image: '/images/fallback.webp'` and omit `image960`; otherwise keep `/images/dishes/${categoryId}-{480,960}.webp`.
    - Set `usePlaceholder: true` on the 7 unknown published dishes (`dish-08` `សាច់គោទ្រនួច`, `dish-39` `មាន់`, `dish-63` `ហ៊ូគឹង`, `dish-64` `ក្រូចអាំង`, `dish-66` `ភ្លាក្រៅអង្គការ`, `dish-74` `បានគាត់ត្រ`, `dish-extra-khtei` `ខ្ទី`) and 2 unpublished entries (`dish-11`, `dish-75`).
  - Update `src/features/menu/filterDishes.test.ts`, `src/features/menu/MenuSection.test.tsx`, and `src/features/packages/resolvePackages.test.ts` to assert `83` total / `81` published dishes, zero duplicate published names, the 4 spelling fixes, placeholder assignment on the 7 unknown + 2 unpublished dishes, and `dish-11`/`dish-75` exclusion.
- Spec reference: `spec.md` §3.2, §3.5, §3.7, §4, §7 (#2, #6, #10–#12)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` (plus subpath build) pass with zero errors; zero UI component edits (`spec.md` §7 #11).
  - Public menu displays `81` published dishes (`ចែយ៉ពពា`, single `ចាបបំពង`, `ឆាបិស្ទឹក`, `ម្ជូរព្រៃបង្គារ សាច់មាន់`); `dish-11` & `dish-75` never render.
  - Unknown dishes render `/images/fallback.webp` (or `/wedding_chef_menu/images/fallback.webp`) without `srcSet`/`960w`; 74 known dishes resolve to valid existing category `.webp` assets.
  - Headless Chrome verification (`320`–`1440`px + `200%` zoom, subpath preview) confirms `84/84` rendered images load (`HTTP 200`), search finds `ចែយ៉ពពា` / `ឆាបិស្ទឹក` / `ម្ជូរព្រៃបង្គារ`, zero horizontal overflow, and zero CSS gradients.
- Developer report: Updated only `src/data/dishes.ts`, `src/features/menu/filterDishes.test.ts`, `src/features/menu/MenuSection.test.tsx`, and `src/features/packages/resolvePackages.test.ts` (zero UI/logic/image edits). Fixed 4 spellings (`ចែយ៉ពពា`, `ឆាបិស្ទឹក`, `ម្ជូរព្រៃបង្គារ សាច់មាន់`, deduplicated `dish-11` `ចាបបំពង` as `isPublished: false`), set `usePlaceholder: true` (`/images/fallback.webp`, no `image960`) on the 7 unknown published dishes + 2 unpublished entries (`81` published total), and verified `typecheck`, `vitest` (56/56), default & subpath builds, and Chrome `320`–`1440`px + `200%` zoom (`84/84` images loaded).
- Reviewer verdict: APPROVED (T012 passed; zero UI code touched, 56/56 tests, subpath/default builds, and Chrome 320–1440px + 200% zoom with 84/84 images and 7 placeholder fallback dishes verified).

## T013 — Supply unique per-dish photorealistic `.webp` photos for remaining 66 known dishes

- Status: skipped
- Assignee: none
- Blocker: Superseded by `T015` per direct user instruction («ធ្វើការដករូបចេញទាំងអស់ ជំនួសដោយរូបតំណាងវិញ ត្រៀមដាក់រូបពិតចូល») to replace all sample/AI food photos with `/images/fallback.webp` pending real owner photography.
- Scope:
  - Generate or convert unique 4:3 `.webp` pairs (`480x360` and `960x720`) in `public/images/dishes/` for the 66 known published dishes currently sharing category placeholder photos (reusing the 8 existing 1-to-1 food photos cleanly for `dish-02`, `dish-03`, `dish-24`, `dish-29`, `dish-52`, `dish-extra-roti`, `dish-82`, `dish-83` so all 74 known dishes have distinct images).
  - Update `src/data/dishes.ts` to reference unique per-dish `.webp` files and keep unknown dishes on `/images/fallback.webp` until clarified/photographed; expand `filterDishes.test.ts` and `MenuSection.test.tsx` to assert zero duplicate image paths across the 74 known dishes.
- Spec reference: `spec.md` §3.2, §3.5, §4, §7 (#2, #6, #11, #12)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` pass with zero UI component edits.
  - All 74 known published dishes reference unique genuine `RIFF...WEBP` pairs (`480x360` & `960x720`) with distinct content hashes; 7 unknown dishes stay on `/images/fallback.webp`.
  - Headless Chrome verification (`320`–`1440`px + `200%` zoom, subpath preview) confirms `84/84` rendered images load (`HTTP 200`).
- Developer report: blocked on `image-generator` HTTP 429 quota reset (~4h 21m)
- Reviewer verdict: pending

## T014 — Enable selecting wedding food packages (`packageIds`) into the basket, Telegram `@vannceo` handoff, and Khmer PDF «សន្លឹកមុខម្ហូប»

- Status: done
- Assignee: none
- Scope:
  - Update `spec.md` (§3.8–§3.9, §4 `SelectionBasket`, §7 #7–#9, §8 #4) so guests can select both published individual dishes (`dishIds`) and published wedding food packages (`packageIds`) into the same browser-local basket with zero prices/checkout.
  - Extend `SelectionBasket` in `src/types/menu.ts` to `{ dishIds: string[]; packageIds?: string[] }`.
  - Update `src/features/basket/basketLogic.ts`, `basketStorage.ts`, and `useSelectionBasket.ts` to support package normalization/deduplication, toggling, removal, resolution, smart Khmer count labels (`formatSelectionCountLabel`: `X ឈុត`, `Y មុខ`, `X ឈុត • Y មុខ`), backward-compatible `{ dishIds, packageIds? }` local persistence with stale/unpublished pruning, and extended `formatBasketAsText`.
  - Add synchronized package selection controls (`រើសឈុតនេះ` / `✓ បានរើសឈុត`) and `aria-live="polite"` announcements in `src/components/PackageCard/`, `src/components/PackageDialog/`, and `src/features/packages/PackagesSection.tsx` without nested buttons or CSS gradients.
  - Wire package selection into `src/app/App.tsx`, `Header.tsx`, `BasketFloatingButton.tsx`, `BasketDialog.tsx` (with mixed/single section focus preservation and clear-all reset), `src/features/handoff/handoffSummary.ts` (`@vannceo` Telegram URL & package-only support), and `src/features/handoff/pdfSummary.ts` («សន្លឹកមុខម្ហូប» multi-page PDF support for packages + individual dishes).
  - Add/update unit, integration, rendered PDF (`pdftoppm`), and responsive Chrome (`320`–`1440`px + `200%` zoom) verification.
- Spec reference: `spec.md` §3.4, §3.8–§3.13, §4, §5, §7 (#4, #6–#9, #14–#16)
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, and `npm run build` (plus `VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build`, restoring default `npm run build` afterward) pass cleanly; zero CSS gradients; zero prices/checkout/payment copy.
  - Selecting a package from `PackageCard` or `PackageDialog` toggles `packageIds` without duplicates, synchronizes `aria-pressed`, preserves zero nested `<button>` elements, emits polite `aria-live` announcements, and updates smart Khmer counts across `Header`, `BasketFloatingButton`, and `BasketDialog`.
  - `localStorage` persists `{ dishIds }` or `{ dishIds, packageIds }` only (never `EventInquiry`), loads legacy `{ dishIds }` payloads smoothly, and prunes stale/unpublished `packageIds` & `dishIds`.
  - Package-only, dish-only, and mixed baskets work across `BasketDialog` (copy list, single remove with focus safety, inline clear-all), Telegram `@vannceo` link, and real `%PDF-` «សន្លឹកមុខម្ហូប.pdf» (verified visually via `pdftoppm` for Khmer shaping and multi-page pagination).
  - Headless Chrome across `320`–`1440`px (portrait & landscape) + `200%` text zoom confirms zero horizontal overflow, clean wrapping inside mobile `84%` snap strip and desktop cards/dialogs, and all images loading (`HTTP 200`).
- Developer report: Updated `spec.md` (§3.8–§3.10, §4, §7 #7–#9, §8 #4), `SelectionBasket` (`{ dishIds, packageIds? }`), `resolvePackages.ts`, `basketLogic.ts` / `basketStorage.ts` / `useSelectionBasket.ts` (backward-compatible legacy JSON load, omit empty `packageIds`, prune stale/unpublished IDs, smart Khmer count labels), `PackageCard` / `PackageDialog` / `PackagesSection` (`រើសឈុតនេះ` / `✓ បានរើសឈុត`, `aria-pressed`, `aria-live="polite"`, zero nested buttons), `Header` / `BasketFloatingButton` / `BasketDialog` (cross-section remove focus safety), `handoffSummary.ts` (`@vannceo`), `pdfSummary.ts` (multi-page package + extra dish PDF «សន្លឹកមុខម្ហូប»), `App.tsx`, and 7 test suites. Verified `typecheck`, `vitest` (`18` files, `64/64` tests), zero CSS gradients, subpath build + Chrome responsive (`320`–`1440`px & `200%` zoom, `84/84` images loaded), and real `pdftoppm` 1-page package-only & 2-page mixed PDF renders.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; verified shared helper reuse, legacy/stale pruning, focus safety across mixed removals, `typecheck`, `vitest` `64/64`, zero CSS gradients, `25` genuine WebP files, subpath Chrome checks across `320`–`1440`px + `200%` zoom, and `pdftoppm` 1-page & 2-page Khmer PDF renders).

## T013a — Phase 0: Per-dish image routing (`photoSource`), 8-dish re-homing, local WebP optimizer/verifier scripts, and CI/test guardrails

- Status: done
- Assignee: none
- Scope:
  - **`src/data/dishes.ts`** (zero edits to any UI component, `MenuSection.tsx`, `filterDishes.ts`, `categories.ts`, `packages.ts`, or `site.ts` per `spec.md` §7 #11):
    - Replace `usePlaceholder?: boolean` on `CreateDishOptions` with `photoSource?: 'unique' | 'category-temp' | 'placeholder'` (defaulting transitional pending dishes to `'category-temp'` until `T013b`–`T013g` complete; mark `'unique'` for `/images/dishes/${id}-{480,960}.webp`; `'placeholder'` for `/images/fallback.webp` with no `image960`).
    - Mark the 8 matching dishes as `'unique'`: `dish-02` (`appetizers`), `dish-03` (`salads`), `dish-24` (`stir-fries`), `dish-29` (`specials`), `dish-51` (`soups`), `dish-extra-roti` (`sides`), `dish-82` (`rice`), `dish-83` (`desserts`).
    - Keep the 7 unknown published dishes (`dish-08`, `dish-39`, `dish-63`, `dish-64`, `dish-66`, `dish-74`, `dish-extra-khtei`) and 2 unpublished dishes (`dish-11`, `dish-75`) as `'placeholder'`; keep the remaining 66 known published dishes as `'category-temp'`.
  - **`public/images/dishes/`**: copy the 8 existing `.webp` pairs to their exact per-dish filenames (`dish-02-*`, `dish-03-*`, `dish-24-*`, `dish-29-*`, `dish-51-*`, `dish-extra-roti-*`, `dish-82-*`, `dish-83-*` = `16` files) while keeping existing category files intact for the transitional `'category-temp'` entries until `T013g`.
  - **`scripts/optimize-dish-image.mjs`** & **`scripts/verify-dish-images.mjs`**:
    - `optimize-dish-image.mjs`: accepts `<input-image> <dish-id>`, uses `python3` (Pillow EXIF transpose + center `4:3` crop) + `cwebp -metadata none` to write `<dish-id>-480.webp` (`480x360`, `<= 60 KB` targeting `<= 45 KB`) & `<dish-id>-960.webp` (`960x720`, `<= 150 KB` targeting `<= 120 KB`), and validates WebP dimensions.
    - `verify-dish-images.mjs`: loads `src/data/{dishes,packages,site}.ts` using bundled TypeScript CommonJS transpilation, parses `RIFF...WEBP` binary headers & `VP8`/`VP8L`/`VP8X` dimensions natively in Node (`>= 22`, portable across macOS and Ubuntu CI), checks existence, byte budgets (`480w <= 60 KB`, `960w <= 150 KB`, `og-thumbnail` `1200x630`), and enforces zero duplicate image paths or SHA-256 hashes across `'unique'` dishes.
  - **`package.json`**, **`.github/workflows/deploy-pages.yml`**, **`brain/OWNER_IMAGE_GUIDE.md`**, and **tests (`filterDishes.test.ts`, `MenuSection.test.tsx`)**.
- Spec reference: `spec.md` §4, §6, §7 (#2, #6, #10–#12), `brain/RULES.md`
- Acceptance criteria:
  - `npm run typecheck`, `npm test`, `npm run verify:images`, default `npm run build`, and subpath `/wedding_chef_menu/` build pass cleanly with zero UI component edits; `.github/workflows/deploy-pages.yml` YAML validates cleanly.
  - All 8 `'unique'` dishes resolve to `/images/dishes/${id}-{480,960}.webp` (`16` genuine `RIFF...WEBP` files with 8 distinct 480w and 8 distinct 960w hashes); `7` unknown + `2` unpublished resolve to `/images/fallback.webp`; `66` transitional dishes stay valid.
  - `npm run optimize:dish-image` verified end-to-end on a temporary sample image (`480x360`, `960x720`, WebP budgets) and temp artifacts cleaned up afterward.
  - Headless Chrome under `/wedding_chef_menu/` preview confirms `84/84` rendered images load (`HTTP 200`), `dish-02`/`dish-82`/`dish-83` load per-dish `.webp` & `960w` in `DishDialog`, unknown dishes load `fallback.webp`, and `320`–`1440`px + `200%` zoom passes cleanly.
- Developer report: Updated `src/data/dishes.ts` (`DishPhotoSource` `'unique' | 'category-temp' | 'placeholder'`, 8 `'unique'`, 9 `'placeholder'` including 7 published unknowns + 2 unpublished, 66 transitional `'category-temp'`), copied 16 re-homed `.webp` files into `public/images/dishes/`, created `scripts/lib/webp.mjs`, `scripts/optimize-dish-image.mjs`, `scripts/verify-dish-images.mjs`, and `brain/OWNER_IMAGE_GUIDE.md`, updated `package.json` & `.github/workflows/deploy-pages.yml` (`verify:images`), and updated `filterDishes.test.ts` + `MenuSection.test.tsx`. Zero UI component files modified. Verified `typecheck`, `vitest` (`18` files, `64/64`), `npm run verify:images` (`37` WebP assets, `8` distinct 480w/960w hashes), YAML validation, end-to-end `optimize:dish-image` test, subpath Chrome preview (`84/84` HTTP 200, `0` overflow across `320`–`1440`px + `200%` zoom), and default `npm run build`.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; verified zero UI component edits, `typecheck`, `vitest` `64/64`, `verify:images`, YAML, native `VP8`/`VP8L`/`VP8X` parser checks, `optimize:dish-image` EXIF+4:3 smoke & invalid-ID rejection, subpath Chrome `84/84` HTTP 200 + `0` overflow across `320`–`1440`px & `200%` zoom).

## T013b — Phase 1: Open-license Wikimedia Commons / CC0 real dish sourcing + authentic Khmer visual specs

- Status: skipped
- Assignee: none
- Scope:
  - Query Wikimedia Commons MediaWiki API (`commons.wikimedia.org/w/api.php`) strictly for verified `CC0` / `Public Domain` (`PD-*`) high-resolution authentic photographs matching `'category-temp'` dishes (rejecting `CC-BY`, `CC-BY-SA`, `NC`, watermarks, text overlays, AI-generated Commons uploads, `< 480px`, and wrong regional lookalikes).
  - Process accepted raw downloads (from `/tmp`) with `npm run optimize:dish-image -- <raw> <dish-id>`, inspect converted `480x360` & `960x720` `.webp` visually via `read_file`, flip matched dishes to `{ photoSource: 'unique' }` in `src/data/dishes.ts`, and log URL, author, exact license string, dimensions, and SHA-256 hashes in `brain/IMAGE_SOURCES.md`. Leave zero raw scratch files in workspace or `/tmp`.
  - Author `brain/DISH_VISUAL_SPECS.md` covering authentic Cambodian culinary visuals (ingredients, cuts, broth clarity, herbs, banquet plating/tableware, natural daylight, anti-CGI negatives) for all remaining `'category-temp'` dishes across `T013c`–`T013g`, plus the `3` researched clarification candidates (`dish-08`, `dish-63`, `dish-66`), remaining placeholders (`dish-39`, `dish-64`, `dish-74`, `dish-extra-khtei`), and provisional spelling notes (`dish-46`, `dish-64`) without modifying dish names in `src/data/dishes.ts`.
  - Update `src/features/menu/filterDishes.test.ts` (and `MenuSection.test.tsx` only if needed for transitional IDs) to match exact updated `'unique'` (`8 + N`), `'category-temp'` (`66 - N`), `'placeholder'` (`9` / `7` published), and `Set.size` uniqueness assertions; zero UI component edits (`spec.md` §7 #11) and zero `image-generator` calls.
- Spec reference: `spec.md` §3.2, §3.5, §4, §6, §7 (#2, #6, #10–#12), `brain/RULES.md`
- Acceptance criteria:
  - Every new `'unique'` dish added in `T013b` is backed by a verified `CC0` or `Public Domain` source in `brain/IMAGE_SOURCES.md` and visually verified via `read_file`; zero `image-generator` calls and zero non-`.webp` assets in the repo.
  - `brain/DISH_VISUAL_SPECS.md` completely covers every remaining `'category-temp'` dish for `T013c`–`T013g` plus placeholder/spelling notes.
  - `npm run typecheck`, `npm test`, `npm run verify:images`, default + subpath `/wedding_chef_menu/` builds, and headless Chrome (`84/84` HTTP `200`, `0` overflow across `320`–`1440`px + `200%` zoom) pass cleanly with zero UI component edits.
- Developer report: Canceled in progress by direct user instruction (`T015`) prioritizing placeholder icons over external/generated images until real owner photography is supplied; `/tmp/t013b` scratch workspace cleaned up.
- Reviewer verdict: pending

## T015 — Remove all sample dish and package photos, route all items to `/images/fallback.webp`, and keep one-command real-photo readiness

- Status: done
- Assignee: none
- Scope:
  - Delete all `32` `.webp` files in `public/images/dishes/` and all `6` `.webp` files in `public/images/packages/` (removing those empty dirs) while keeping ONLY `public/images/fallback.webp`, `public/images/favicon.webp`, and `public/images/og-thumbnail.webp`.
  - **`src/data/dishes.ts`**: simplify `DishPhotoSource` to `'unique' | 'placeholder'` (default `'placeholder'`), remove `'category-temp'`, and route all `83/83` dishes (`81` published + `2` unpublished) to `/images/fallback.webp` with `image960: undefined`.
  - **`src/data/packages.ts`**: add `PackagePhotoSource` (`'unique' | 'placeholder'`, default `'placeholder'`) + `resolvePackageImages`, and route all `3/3` packages (`pkg-traditional`, `pkg-special`, `pkg-family`) to `/images/fallback.webp` with `image960: undefined`.
  - **`scripts/optimize-dish-image.mjs`**, **`scripts/verify-dish-images.mjs`**, and **`brain/OWNER_IMAGE_GUIDE.md`**: support both `dish-*` (`public/images/dishes/`) and `pkg-*` (`public/images/packages/`), remove `'category-temp'` verifier logic, add strict orphan-file guard in `public/images/`, and update the Khmer guide for adding real photos for dishes and packages.
  - **Tests (`filterDishes.test.ts`, `MenuSection.test.tsx`, `resolvePackages.test.ts`, `PackagesSection.test.tsx`)**: update seeded-data assertions to `83/83` dish placeholders & `3/3` package placeholders (`/images/fallback.webp`, no `image960`). Zero UI component/CSS edits unless Chrome reveals `fallback.webp` clipping.
- Spec reference: `spec.md` §3.2, §3.4, §3.5, §4, §5, §6, §7 (#2, #4, #6, #10–#12), `brain/RULES.md`
- Acceptance criteria:
  - `public/images/` contains ONLY `fallback.webp`, `favicon.webp`, and `og-thumbnail.webp` (zero `dishes/` or `packages/` sample `.webp` leftovers).
  - All `83` dishes and `3` packages resolve to `/images/fallback.webp` with `image960 === undefined` while preserving all IDs, names, categories, descriptions, and `isPublished` flags.
  - `npm run optimize:dish-image` smoke-tested temporarily for both a `dish-*` ID and a `pkg-*` ID (`480x360 <= 60 KB`, `960x720 <= 150 KB`, cleaned afterward); `npm run verify:images` passes and enforces zero orphan files.
  - `npm run typecheck`, `npm test`, `npm run verify:images`, default + subpath `/wedding_chef_menu/` builds, and headless Chrome (`320`–`1440`px + `200%` zoom, `84/84` `/wedding_chef_menu/images/fallback.webp` HTTP `200`, `0` console/overflow errors, unclipped lotus-platter icon on cards/dialogs, Telegram `@vannceo` & Khmer PDF «សន្លឹកមុខម្ហូប» intact) pass cleanly.
- Developer report: Deleted all 32 sample dish `.webp` files (`public/images/dishes/`) and 6 sample package `.webp` files (`public/images/packages/`), leaving only `fallback.webp`, `favicon.webp`, and `og-thumbnail.webp` in `public/images/`. Updated `src/data/dishes.ts` (`83/83` `'placeholder'`, removed `'category-temp'`) and `src/data/packages.ts` (`PackagePhotoSource`, `resolvePackageImages`, `3/3` `'placeholder'`). Extended `scripts/optimize-dish-image.mjs` for `dish-*` & `pkg-*`, added shared `validateCatalogImages` + recursive orphan-file guard in `scripts/verify-dish-images.mjs`, updated `brain/OWNER_IMAGE_GUIDE.md`, and updated 4 test suites (`filterDishes.test.ts`, `MenuSection.test.tsx`, `resolvePackages.test.ts`, `PackagesSection.test.tsx`). Zero UI/CSS/component edits. Verified `typecheck`, `vitest` (`18` files, `64/64`), `verify:images`, zero CSS gradients, `optimize:dish-image` smoke (`dish-*` & `pkg-*`) + invalid-ID + orphan failure checks, subpath build + Playwright Chromium (`84/84` `/wedding_chef_menu/images/fallback.webp` `HTTP 200`, `0` overflow across `320`–`1440`px + `200%` zoom, unclipped lotus icon visual screenshot check, Telegram `@vannceo` & `%PDF-` download), and restored default `npm run build`.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; verified 38 sample `.webp` files deleted, zero UI/CSS edits, `83/83` dishes & `3/3` packages routed to `/images/fallback.webp` with identical catalog metadata, `typecheck`, `vitest` `64/64`, `verify:images` with orphan guard, `optimize:dish-image` smoke on `dish-*` & `pkg-*`, subpath build + Chrome `84/84` `HTTP 200`, unclipped lotus icon screenshots across mobile/desktop/basket, and `@vannceo` / `%PDF-` flow).

## T016 — Add five confidently matched owner dish photos to the live menu data

- Status: done
- Assignee: none
- Scope:
  - Use only the five clear matches from `menus/image_match_review.md`: `dish-14` (បង្គារបំពង; choose `IMG_7572.PNG` or `IMG_7598.PNG`), `dish-24` (ឆាចំរុះ; `IMG_7594.PNG`), `dish-34` (ឆាមឹកម្រេច; `IMG_7582.PNG`), `dish-51` (តុងយ៉ាំបង្គារ; `IMG_7589.PNG`), and `dish-73` (ទាអាំង; choose `IMG_7583.PNG` or `IMG_7593.PNG`). Inspect generated crops and choose a source that shows the dish clearly.
  - Generate `480x360` and `960x720` genuine optimized WebP files for those five IDs using `npm run optimize:dish-image`, then set `{ photoSource: 'unique' }` on exactly those five records in `src/data/dishes.ts`. Preserve every dish ID, name, category, publication state, order, and all package data. Keep ambiguous images and the original `menus/IMG_*.PNG` files untouched.
  - Update only seeded-data integrity tests that assume all dishes use placeholders, plus `brain/OWNER_IMAGE_GUIDE.md` and `brain/NOW.md` to reflect the new photo count. Do not change UI components, CSS, package photos, or product behavior.
- Spec reference: `spec.md` §3.2, §4 (`Dish.image` and `.webp`), §6 image rules, §7 image checks; `menus/image_match_review.md`; `brain/RULES.md`.
- Acceptance criteria:
  - The five named published dishes render distinct per-dish `480w` WebP images, and their detail dialogs use the matching `960w` images; the other 78 records and all three packages still use `/images/fallback.webp`.
  - All ten generated files have genuine RIFF/WEBP data, `480x360` or `960x720` dimensions, meet existing byte budgets, and display the intended food without an obviously damaging center crop. No JPEG/PNG source files enter `public/` or `dist/`.
  - `npm run typecheck`, `npm test`, `npm run verify:images`, and `npm run build` pass. Inspect rendered menu cards and detail dialogs on a narrow phone and desktop viewport, including the site's configured subpath if practical.
  - The existing 33 owner source images remain unmodified and uncommitted. No push or deploy.
- Developer report: Converted `IMG_7572` → `dish-14`, `IMG_7594` → `dish-24`, `IMG_7582` → `dish-34`, `IMG_7589` → `dish-51`, and `IMG_7583` → `dish-73`; generated ten `480x360`/`960x720` WebP files with no damaging crop, routed the five dish IDs to `photoSource: 'unique'`, updated seeded integrity tests and owner documentation. `npm run typecheck`, all 64 Vitest tests, `npm run verify:images` (13 assets / 5 unique), `npm run build`, and `git diff --check` pass. Original source images untouched. Reviewer to inspect rendered card/dialog visuals.
- Reviewer verdict: APPROVED (0 blocking findings; independently verified 5 unique / 78 placeholder dishes, 13 genuine WebP assets with distinct hashes and valid dimensions/byte budgets, 64/64 tests, typecheck, subpath build, and Chrome card/dialog rendering at 375px and 1440px with no page overflow. `dish-14` is softer but retains the full plate. Source originals untouched and uncommitted.)

## T017 — Create a reusable skill for adding confirmed owner menu photos

- Status: done
- Assignee: none
- Scope:
  - Create one canonical, versioned project skill at `.codex/skills/wedding-menu-images/SKILL.md` with YAML `name` and discriminating `description`; link the same canonical path from `AGENTS.md`, `GEMINI.md`, and `CLAUDE.md` for image-addition tasks and make it discoverable on this machine via a symlink at `~/.codex/skills/wedding-menu-images` to that canonical directory. Do not duplicate skill content.
  - Cover both owner dish and wedding-package photos: identify exact catalog ID from `src/data/dishes.ts` or `src/data/packages.ts`, require confident visual/name matching (leave ambiguous assets as placeholders until owner confirms), preserve source originals, use existing `npm run optimize:dish-image` and `npm run verify:images`, inspect 4:3 crops, wire `photoSource: 'unique'`, and verify rendered card/detail dialog on phone and desktop.
  - Define narrow staging and review rules: keep untracked source PNGs and unrelated files out of commits; follow `AGENTS.md` coordinator → developer → reviewer loop; commit reviewed work and push only when the user has authorized that push. Note that pushing `main` starts the GitHub Pages workflow.
  - Reconcile project instructions with the user's newer standing direction to commit and push completed, reviewed work: update `AGENTS.md`, `GEMINI.md`, and `brain/RULES.md` so they no longer require a fresh push request for every change; record the decision in `brain/DECISIONS.md`. Clarify that `main` push starts Pages deployment and the result should be verified.
  - Validate the skill with the system skill-creator `quick_validate.py`, inspect the symlink target, and update `brain/NOW.md` / `brain/DECISIONS.md` only if needed for durable discovery. No product code changes unless a concrete obstacle requires them.
- Spec reference: `spec.md` §4 and §6 image rules; `brain/OWNER_IMAGE_GUIDE.md`; `menus/image_match_review.md`; `AGENTS.md` and skill-creator guidance.
- Acceptance criteria:
  - Skill frontmatter and structure pass `quick_validate.py`; its description targets this repo's owner-photo import requests without attracting unrelated image work.
  - Skill instructions use the existing optimizer/verifier rather than reimplementing conversion; state crop inspection, genuine WebP validation, exact data wiring, rendered card/dialog checks, and preservation of untracked originals.
  - Canonical skill is tracked in Git, linked from all three project instruction roots, and `~/.codex/skills/wedding-menu-images` resolves to it on this machine; no duplicate canonical copies or unintended repo modifications.
  - Project instructions consistently reflect the standing commit-and-push preference, while preserving user overrides and review before push.
  - Independent reviewer approves; only intended files are staged, then commit and push per current user authorization. Source PNGs remain untouched and uncommitted.
- Developer report: Created `.codex/skills/wedding-menu-images/SKILL.md` as the canonical skill and linked `~/.codex/skills/wedding-menu-images` to it. Updated `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `brain/RULES.md`, `brain/DECISIONS.md`, and `brain/NOW.md` for cross-agent discovery and the user's standing reviewed commit-and-push direction. System `quick_validate.py`, symlink target check, and `git diff --check` pass. No product code or original PNG changed; no commit or push yet.
- Reviewer verdict: APPROVED (0 blocking findings; independently validated skill frontmatter with the system `quick_validate.py`, local symlink target, concise match/crop/optimizer/verifier/data/render/staging rules, and consistent standing commit-and-push instructions across AGENTS/GEMINI/CLAUDE/RULES/DECISIONS/NOW. `git diff --check` passes; original PNGs remain untouched and untracked.)

## T018 — Add the clearly matched white-and-fried rice photo from the current catalog

- Status: done
- Assignee: none
- Scope:
  - Audit `menus/image_match_review.md` against the current `src/data/dishes.ts` for any additional exact, visually supported match. The owner has explicitly said the six probable rows remain unconfirmed; do not promote any probable or ambiguous match. `IMG_7586.PNG` visibly shows both white rice and fried rice and matches current `dish-82` (`បាយស + បាយឆា`), a dish added to the app after the original paper list.
  - Use `.codex/skills/wedding-menu-images/SKILL.md` and the existing optimizer to create `public/images/dishes/dish-82-{480,960}.webp`; inspect both 4:3 crops and route only `dish-82` to `{ photoSource: 'unique' }` in `src/data/dishes.ts`. Preserve all IDs/names/categories/packages and the 33 untracked owner source PNGs.
  - Update seeded-data image counts/ID assertions in tests, `brain/OWNER_IMAGE_GUIDE.md`, and `brain/NOW.md`. Update `menus/image_match_review.md` to distinguish matching the original paper list from matching the current app catalog, move `IMG_7586.PNG` to a confirmed current-catalog match, and note that the six probable matches still need owner confirmation. Record this decision in `brain/DECISIONS.md` if useful.
- Spec reference: `spec.md` §4 and §6 image requirements; `brain/OWNER_IMAGE_GUIDE.md`; `menus/image_match_review.md`; `brain/RULES.md`.
- Acceptance criteria:
  - `dish-82` card/detail dialog use the exact distinct 480w/960w WebP variants; six dishes now have unique photos, the other 77 dish records and all three packages retain `/images/fallback.webp`.
  - Generated assets are genuine WebP with the existing 480×360/960×720 budgets; both white and fried rice remain visible after cropping. Original PNG remains untouched and outside the commit/build.
  - Independent audit does not publish any owner-unconfirmed probable or ambiguous image mapping; review document clearly records why `IMG_7586.PNG` now matches `dish-82` despite not being in the original paper list.
  - `npm run verify:images`, `npm run typecheck`, `npm test`, and `npm run build` pass; reviewer checks rendered card/detail on phone and desktop. After review approval, stage only intended files, commit and push under the owner's standing direction, and verify Pages workflow/live asset.
- Developer report: Audited the current catalog and found only one additional visually clear match, `IMG_7586.PNG` → `dish-82` (`បាយស + បាយឆា`); the owner-unconfirmed six probable rows and other ambiguous photos remain unassigned. Generated and visually inspected `dish-82` 480/960 WebP crops (31 KB / 84 KB), routed that one dish to `photoSource: 'unique'`, updated seeded tests, review mapping, owner guide, NOW, and DECISIONS. `npm run verify:images` reports 6 unique / 77 placeholders, `npm run typecheck`, 64/64 tests, `npm run build`, and `git diff --check` pass; production build contains no PNG. Source originals untouched and uncommitted. Reviewer to check rendered card/dialog.
- Reviewer verdict: APPROVED (0 blocking findings; independently verified 15 genuine WebPs, 6 unique / 77 placeholder dishes, 3 package placeholders, distinct hashes, typecheck, 64/64 tests, subpath build, and Chrome dish-82 card/960w dialog at 375px and 1440px with no overflow. Both rice types are visible in the crops; six probable matches remain unconfirmed and 33 source PNGs remain untouched/untracked.)

## T019 — Apply owner-confirmed menu image matches, mismatch/spelling fixes, 10 new dishes, and 4:3 crop audit

- Status: done
- Assignee: none
- Scope:
  - Follow `.codex/skills/wedding-menu-images/SKILL.md` while keeping all 33 original files in `menus/*.PNG` untouched and untracked:
    - Keep `dish-14` (`បង្គារបំពង`, leaving `menus/បង្ការបំពង.PNG` unused), `dish-24` (`ឆាចំរុះ (ផ្សិត, ពោត, មឹក, បង្គារ)`), and `dish-82` (`បាយស + បាយឆា`, 1st rice variant) as-is; keep the 1st photo for 2-variant pairs (`គ្រឿងក្លែមសាមគ្គី.PNG`, `បាយស-បាយឆា.PNG`, `ហ៊ួគឹង.PNG`), leaving all `*២.PNG` files unused.
    - Fix 3 prior mismatches: delete `public/images/dishes/dish-34-{480,960}.webp` (revert `dish-34` `ឆាមឹកម្រេច` to placeholder) and use `menus/ស្តេកសាច់គោម្រេច.PNG` for `dish-89`; replace `public/images/dishes/dish-51-{480,960}.webp` using `menus/តុងយ៉ាំបង្គារ.PNG` and import `menus/តុងយ៉ាំបង្កង.PNG` for `dish-53` (`តុងយ៉ាំបង្កង`); delete `public/images/dishes/dish-73-{480,960}.webp` (revert `dish-73` `ទាអាំង` to placeholder) and use `menus/ទាខ្វៃ.PNG` for `dish-90`.
    - Run `npm run optimize:dish-image -- <input> <dish-id>` for the 5 spelling-fixed existing dishes (`dish-03`, `dish-46`, `dish-50`, `dish-63`, `dish-68`), the remaining 9 exact-match existing dishes (`dish-01`, `dish-02`, `dish-09`, `dish-10`, `dish-28`, `dish-41`, `dish-43`, `dish-44`, `dish-49`), and the 10 new dishes (`dish-84`–`dish-93`).
    - Inspect every generated `480x360` and `960x720` `.webp` crop. For wide plates (such as `ដុតត្រីសាបាក់.PNG` and `ត្រីបឹងកញ្ឆែត.PNG`) or tall portrait plates where a naive center 4:3 crop clips food, prepare a non-destructive temporary 4:3 framed copy outside `menus/`/`public/` (e.g. in `<appDataDir>/brain/<conversation-id>/scratch/` or `/tmp`) before running `npm run optimize:dish-image`, then remove all temporary copies afterward.
  - Update `src/data/dishes.ts` only (keep `src/data/categories.ts`, `src/data/packages.ts`, `src/data/site.ts`, all UI components, and all CSS files untouched):
    - Revert `dish-34` and `dish-73` to `placeholder`.
    - Fix 5 spellings and set `photoSource: 'unique'`: `dish-03` (`ញ៉ាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក`), `dish-46` (`ស្ងោរឈន់ឆាយ`), `dish-50` (`ស្ងោរជ្រក់បង្កង`), `dish-63` (`ហ៊ួគឹង`), `dish-68` (`ត្រីបឹងកញ្ឆែត`).
    - Set `photoSource: 'unique'` on `dish-01`, `dish-02`, `dish-09`, `dish-10`, `dish-28`, `dish-41`, `dish-43`, `dish-44`, `dish-49`, `dish-51`, `dish-53` alongside kept `dish-14`, `dish-24`, `dish-82` (`19` existing unique dishes).
    - Append `10` new published dishes (`order` `84`–`93`, `photoSource: 'unique'`): `dish-84` `គ្រាប់ចន្ទី` (`appetizers`), `dish-85` `មហាសម្បត្តិទាំង៥` (`appetizers`), `dish-86` `ឆាគ្រឿងសមុទ្រ` (`stir-fries`), `dish-87` `ឆាមីគីឡូសាច់គោ` (`stir-fries`), `dish-88` `ឆាមីគ្រឿងសមុទ្រ` (`stir-fries`), `dish-89` `ស្តេកសាច់គោម្រេច` (`specials`), `dish-90` `ទាខ្វៃ` (`specials`), `dish-91` `ទាប៉េកាំង` (`specials`), `dish-92` `មាន់ត្រជាក់` (`specials`), `dish-93` `បាយហាយណាំ` (`rice`) — totaling `93` dishes (`91` published, `2` unpublished `dish-11`/`dish-75`; `29` unique, `64` placeholders).
  - Update seeded tests in `src/features/menu/filterDishes.test.ts`, `src/features/menu/MenuSection.test.tsx`, and `src/features/packages/PackagesSection.test.tsx` (totals `93`/`91`/`29`/`64`, reverted `dish-34`/`dish-73`, 5 spelling fixes, `dish-84`–`dish-93` + `rice` `2 មុខ`, and `dish-02` thumbnail inside `pkg-traditional`).
  - Update `menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/NOW.md`, and `brain/DECISIONS.md` to record the 33-image audit, pair decisions, mismatch/spelling fixes, and `29`-dish photo state.
- Spec reference: `spec.md` §3.2, §3.3, §3.5, §4 (`Dish` & image policy), §5, §6, §7 (#2, #3, #6, #10–#12); `.codex/skills/wedding-menu-images/SKILL.md`; `brain/RULES.md`
- Acceptance criteria:
  - `npm run verify:images` passes with `61` WebP assets (`3` site assets + `58` dish WebPs across `29` unique dishes, `29` distinct `480w` hashes, `29` distinct `960w` hashes, `0` orphan files including removed `dish-34-*` & `dish-73-*`), `93` dishes (`91` published, `64` placeholders), and `3` package placeholders.
  - All `29` unique dishes (`19` existing + `dish-84`–`dish-93`) render their `480w`/`960w` WebP assets with clean, unclipped 4:3 food framing verified visually across generated crops; `dish-34` (`ឆាមឹកម្រេច`), `dish-73` (`ទាអាំង`), the other `62` placeholder dishes, and all `3` packages render `/images/fallback.webp`.
  - The 5 corrected spellings (`dish-03`, `dish-46`, `dish-50`, `dish-63`, `dish-68`) and 10 new dishes (`dish-84`–`dish-93`) appear in their exact categories (`91` published total; `rice` shows `2 មុខ`), with zero UI component or CSS edits.
  - `npm run typecheck`, `npm test` (including updated `filterDishes.test.ts`, `MenuSection.test.tsx`, and `PackagesSection.test.tsx`), default `npm run build`, and subpath build (`VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build`) pass cleanly with zero PNG/JPEG assets in `public/` or `dist/`.
  - Headless Chrome verification under `/wedding_chef_menu/` preview passes on phone (`375px`) and desktop (`1440px`) viewports: updated/new dish cards, `DishDialog` `960w` modals (including `dish-41`/`dish-68` wide plates, `dish-51`/`dish-53`, `dish-84`–`dish-93`, reverted `dish-34`/`dish-73`), and `pkg-traditional`/`pkg-special` thumbnails load with HTTP `200`, zero console/404 errors, and zero horizontal page overflow.
  - All 33 original `menus/*.PNG` files remain unmodified and untracked, temporary framing copies are removed, and `menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/NOW.md`, and `brain/DECISIONS.md` match the verified state.
- Developer report: Deleted mis-assigned `dish-34-{480,960}.webp` and `dish-73-{480,960}.webp` (reverting `dish-34` `ឆាមឹកម្រេច` and `dish-73` `ទាអាំង` to `placeholder`), replaced `dish-51-{480,960}.webp` with `menus/តុងយ៉ាំបង្គារ.PNG`, fixed 5 dish spellings (`dish-03` `ញ៉ាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក`, `dish-46` `ស្ងោរឈន់ឆាយ`, `dish-50` `ស្ងោរជ្រក់បង្កង`, `dish-63` `ហ៊ួគឹង`, `dish-68` `ត្រីបឹងកញ្ឆែត`), optimized & wired all 19 existing photographed dishes plus 10 new dishes (`dish-84`–`dish-93`) using 4:3 white-padded cutouts and shifted vertical crops where naive center cropping clipped plating, updated `src/data/dishes.ts` (`93` total / `91` published / `29` unique / `64` placeholders), updated `filterDishes.test.ts`, `MenuSection.test.tsx`, `PackagesSection.test.tsx`, `menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/NOW.md`, and `brain/DECISIONS.md` with zero UI/CSS edits. Verified `npm run verify:images` (`61` WebP assets, `29` distinct 480w/960w hashes, `0` orphans), `npm run typecheck`, `npm test` (`18` files, `64/64`), default & subpath builds (`0` PNG/JPEG), `git diff --check`, and headless Chrome at `375px` & `1440px` (`94/94` images loaded, HTTP `200`/`304`, `0` console/404/overflow errors, `DishDialog` & `PackageDialog` inspected). Original `menus/*.PNG` remain untouched and untracked; `/tmp` framing copies removed.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified zero UI/CSS edits, `33` `menus/*.PNG` files untouched & untracked, `93` dishes / `91` published / `29` unique / `64` placeholders, reverted `dish-34`/`dish-73`, `5` spelling fixes, `19` existing + `10` new dishes `dish-84`–`dish-93`, `61` genuine WebPs with `29` distinct `480w`/`960w` hashes, visual inspection of crops/cutouts, `typecheck`, `vitest` `64/64`, default & `/wedding_chef_menu/` builds, and headless Chrome at `375px` & `1440px` with `94/94` loaded images and `0` console/404/overflow errors).

## T020 — Import 49 owner-confirmed dish photos from `menus/មីនុយថែមថ្មី/`, replace 3 low-res photos, add `dish-94`–`dish-99`, and audit 4:3 crops

- Status: done
- Assignee: none
- Scope:
  - Follow `.codex/skills/wedding-menu-images/SKILL.md` using a fast parallel batch execution of `scripts/optimize-dish-image.mjs`, keeping all 56 original files in `menus/មីនុយថែមថ្មី/` (and existing `menus/*.PNG`) untouched and untracked:
    - **Replace `3` low-res existing `T019` photos (`dish-28`, `dish-49`, `dish-68`):**
      - `dish-28` (`មាន់ទឹម`) ← `menus/មីនុយថែមថ្មី/មាន់ទឹម.PNG`
      - `dish-49` (`ស្ងោរជ្រក់បង្គារ`) ← `menus/មីនុយថែមថ្មី/ស្ងោរជ្រក់បង្គារ.png`
      - `dish-68` (`ត្រីបឹងកញ្ឆែត`) ← `menus/មីនុយថែមថ្មី/ត្រីបឹងកញ្ឆែត.PNG`
      - Keep overlapping `T019` photos on `dish-14`, `dish-43`, `dish-44`, `dish-46` untouched (leave `បង្គារបំពង.PNG`, `ត្រីសុងហឺចំហុយ.png`, `ត្រីក្រហមចំហុយ.png`, `សម្លរឈន់ឆាយ.png` unused).
    - **Import `40` existing placeholder dishes (`photoSource: 'unique'`):**
      - `28` exact matches: `dish-06` (`ញាំមីសួរ.PNG`), `dish-07` (`ពងទាកូនបំពង.png`), `dish-08` (`សាច់គោទ្រនួច.png`), `dish-12` (`ចាបបំពង.png`), `dish-13` (`មាន់ស្ពៃខៀវ.png`), `dish-15` (`មាន់ដុតប្រហុកឆៅ.png`), `dish-17` (`ឆ្អឹងជំនីបំពងជូរអែម.png`), `dish-19` (`មឹកឆាគ្រឿង.png`), `dish-20` (`បង្គារសាំងហ្គាពួ.png`), `dish-21` (`ឆាឡុកឡាក់.png`), `dish-22` (`ឆាបិស្ទឹក.png`), `dish-23` (`ឆាផ្សិតស្នៀតពោត.png`), `dish-25` (`ឆាក្ដៅសាច់មាន់.png`), `dish-26` (`ឆាក្ដៅសាច់ទា.png`), `dish-27` (`ចំហុយផ្សិតខ្មៅនិងស្ពៃបូកគោ.png`), `dish-30` (`អាម៉ុកសាច់ត្រី.png`), `dish-31` (`អាម៉ុកសាច់មាន់.png`), `dish-32` (`ទាទឹម.png`), `dish-38` (`មាន់បំពងជូរអែម.png`), `dish-40` (`ឆាគ្រឿងការីសាច់មាន់.png`), `dish-42` (`មឹកបំពង់បំពង.png`), `dish-47` (`ឆាបន្លែបួនមុខ.png`), `dish-48` (`សម្លរជីឆាយ.png`), `dish-61` (`ស៊ុបមាន់ខ្មៅ.PNG`), `dish-62` (`ម្ជូរព្រៃសៀមរាប.PNG`), `dish-71` (`ត្រីជប៉ុនបំពង.png`), `dish-72` (`សម្លរម្ជូរយួនសាច់មាន់.png`), `dish-73` (`ទាអាំង.png`).
      - `8` spelling/variant matches: `dish-05` (`ញាំត្រចៀកកណ្ដុរស.png`), `dish-29` (`អាម៉ុកក្នុងដូង.png`), `dish-34` (`ឆាមឹកម្រេចខ្ចី.png`), `dish-35` (`ឆាម្រេចក្ដាម.png`), `dish-36` (`ឆាគ្រឿងក្ដាម.png`), `dish-37` (`ស៊ុបក្ដាម.png`), `dish-45` (`ឆាគ្រឿងការីក្ដាម.png`), `dish-70` (`មាំឆៅពោះតាន់.PNG`).
      - `4` close OCR-typo matches: `dish-16` (`គោដុតពោះពងប្រហុកឆៅ.png`), `dish-56` (`ម្ជូរស្លឹកតាមូងសាច់មាន់.PNG`), `dish-64` (`គ្រួចអាំង.JPG`), `dish-66` (`ភ្លាក្រៅអង្គារ.JPG`).
    - **Import `6` new published dishes (`dish-94`–`dish-99`, `order` `94`–`99`, `photoSource: 'unique'`):**
      - `dish-94` `គ្រួចបំពង` (`appetizers`) ← `គ្រួចបំពង.JPG`
      - `dish-95` `តុងយ៉ាំសាច់មាន់` (`soups`) ← `តុងយាំសាច់មាន់.PNG`
      - `dish-96` `ត្រីចំហុយ` (`specials`) ← `ត្រីចំហុយ.PNG`
      - `dish-97` `មាន់រ៉ូទី` (`specials`) ← `មាន់រ៉ូទី.png`
      - `dish-98` `យ៉ាហនសាច់ត្រី` (`soups`) ← `យ៉ាហនសាច់ត្រី.png`
      - `dish-99` `ស៊ុបបៅហឺ` (`soups`) ← `ស៊ុបបៅហឺ.PNG`
      - Pause `យ៉ាហនសាច់គោ.png` (text/emoji banner). Leave `ឆ្អឹងជំនីឆាជូរ.png` (binary duplicate of `មឹកឆាគ្រឿង.png`) and `ទាអាំង២.PNG` (2nd variant) unused; keep `dish-18` (`ឆ្អឹងជំនីឆាជូរ`) as placeholder.
    - **4:3 crop audit & temporary pre-framing:** prepare clean non-destructive temporary copies outside `menus/`/`public/` before calling `scripts/optimize-dish-image.mjs` wherever needed (remove temp copies/contact sheets afterward): trim pink/red graphic borders on `ម្ជូរព្រៃសៀមរាប.PNG` (`dish-62`), crop `គ្រួចអាំង.JPG` (`dish-64`) tightly around the bamboo tray to exclude dumbbells/foot, frame vertical/square/wide inputs cleanly (including `dish-06` `ញាំមីសួរ.PNG`, `dish-12` `ចាបបំពង.png`, `dish-66` `ភ្លាក្រៅអង្គារ.JPG`, `dish-94` `គ្រួចបំពង.JPG`, `dish-95` `តុងយាំសាច់មាន់.PNG`, wide `1688x932` `dish-56` `ម្ជូរស្លឹកតាមូងសាច់មាន់.PNG`), and visually verify all 49 generated `480x360` / `960x720` crops via contact sheets / `read_file`.
  - Update `src/data/dishes.ts` only (zero edits to `src/data/categories.ts`, `src/data/packages.ts`, `src/data/site.ts`, all UI components, or CSS):
    - Flip the `40` newly matched existing dishes to `{ photoSource: 'unique' }`.
    - Fix `2` dish names: `dish-29` `អាម៉ុកក្នុងដួង` → `អាម៉ុកក្នុងដូង` and `dish-64` `ក្រូចអាំង` → `គ្រួចអាំង`.
    - Append `dish-94`–`dish-99` (`order` `94`–`99`, `photoSource: 'unique'`), yielding `99` dishes (`97` published, `2` unpublished `dish-11`/`dish-75`; `75` unique photographed, `24` placeholders including `22` published + `2` unpublished).
  - Update seeded tests in `src/features/menu/filterDishes.test.ts`, `src/features/menu/MenuSection.test.tsx`, and `src/features/packages/PackagesSection.test.tsx` (new `99`/`97`/`75`/`24` totals, `dish-29`/`dish-64` name fixes, `dish-94`–`dish-99`, `dish-18` placeholder, `MenuSection` `97 មុខ` + updated placeholder/photographed samples, and `PackagesSection` `pkg-special` thumbnail for newly photographed `dish-73` plus `dish-17`/`dish-20`).
  - Update `menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/NOW.md`, and `brain/DECISIONS.md`.
- Spec reference: `spec.md` §3.2, §3.3, §3.5, §4 (`Dish` & image policy), §5, §6, §7 (#2, #3, #4, #6, #10–#12); `.codex/skills/wedding-menu-images/SKILL.md`; `brain/RULES.md`
- Acceptance criteria:
  - `npm run verify:images` passes with `153` WebP assets (`3` site assets + `150` dish WebPs across `75` unique dishes, `75` distinct `480w` hashes, `75` distinct `960w` hashes, `0` orphan files), `99` dishes (`97` published, `24` placeholders), and `3` package placeholders.
  - All `49` newly processed `480x360`/`960x720` WebP pairs (`3` replaced + `40` imported + `6` new) are genuine `RIFF...WEBP` binaries within size budgets (`480w <= 60 KB`, `960w <= 150 KB`) and visually verified for clean 4:3 framing (no pink/red border on `dish-62`, no dumbbells/foot on `dish-64`, unclipped plating on vertical/square/wide shots like `dish-06`, `dish-12`, `dish-56`, `dish-66`, `dish-94`, `dish-95`).
  - Public menu renders `97` published dishes (`dish-11` & `dish-75` hidden), renamed `dish-29` (`អាម៉ុកក្នុងដូង`) and `dish-64` (`គ្រួចអាំង`), new `dish-94`–`dish-99` in exact categories, and `dish-18` (`ឆ្អឹងជំនីឆាជូរ`) + remaining `21` published placeholders + `3` packages on `/images/fallback.webp`; zero UI component or CSS files changed.
  - `npm run typecheck`, `npm test` (`filterDishes.test.ts`, `MenuSection.test.tsx`, `PackagesSection.test.tsx`, and full suite), default `npm run build`, and subpath build (`VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build`) pass cleanly with zero PNG/JPEG assets in `public/` or `dist/`.
  - Headless Chrome verification under `/wedding_chef_menu/` preview on phone (`375px`) and desktop (`1440px`) viewports confirms replaced/imported/new dish cards, `DishDialog` `960w` modals, and `pkg-special`/`pkg-family` thumbnails load with HTTP `200`, zero 404/console errors, and zero horizontal page overflow.
  - All 56 files in `menus/មីនុយថែមថ្មី/` and 33 files in `menus/*.PNG` remain untouched and untracked, temporary framing copies/contact sheets are deleted, and `menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/NOW.md`, and `brain/DECISIONS.md` accurately reflect the verified state.
- Developer report: Replaced 3 low-res cutouts (`dish-28`, `dish-49`, `dish-68`), imported 40 existing placeholder dishes (`28` exact, `8` spelling/variant, `4` close OCR matches), fixed `dish-29` (`អាម៉ុកក្នុងដូង`) & `dish-64` (`គ្រួចអាំង`), appended `dish-94`–`dish-99`, left `dish-18` (`ឆ្អឹងជំនីឆាជូរ`) & 23 others on `/images/fallback.webp`, and updated `filterDishes.test.ts`, `MenuSection.test.tsx`, `PackagesSection.test.tsx`, `menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/NOW.md`, and `brain/DECISIONS.md` with zero UI/CSS edits. Pre-framed crops trimmed pink/red borders (`dish-62`), excluded dumbbells/foot (`dish-64`), and adjusted portrait/square/wide framing (`dish-06`, `12`, `29`, `56`, `66`, `94`, `95`). Verified `npm run verify:images` (`153` WebP assets across `99` dishes / `97` published, `75` unique, `24` placeholders, `75` distinct 480w/960w hashes, `0` orphans), `typecheck`, `vitest` (`18` files, `64/64`), `git diff --check`, default & subpath `/wedding_chef_menu/` builds (`0` PNG/JPEG), and headless Chrome at `375px` & `1440px` (`100/100` loaded images, HTTP `200`/`304`, `0` 4xx/5xx/console/overflow errors). Source originals untouched & untracked; `/tmp` temp files deleted.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified zero UI/CSS edits, `56` `menus/មីនុយថែមថ្មី/*` and `33` `menus/*.PNG` source files untouched & untracked, `99` dishes / `97` published / `75` unique / `24` placeholders including `dish-18`, renames `dish-29` `អាម៉ុកក្នុងដូង` & `dish-64` `គ្រួចអាំង`, `dish-94`–`dish-99`, `153` genuine WebPs with `75` distinct `480w`/`960w` hashes, visual inspection of all 49 generated crops/contact sheets, `verify:images`, `typecheck`, `vitest` `64/64`, default & `/wedding_chef_menu/` builds, and headless Chrome at `375px` & `1440px` with `100/100` loaded images and `0` console/4xx/5xx/overflow errors).

## T021: Import updated dish-18, dish-79, dish-81, clean banner/emoji crop for dish-100, and rename dish-79
- Status: done
- Assignee: none
- Summary: Import the updated/newly added photos in `menus/មីនុយថែមថ្មី/` (`ឆ្អឹងជំនីឆាជូរ.png` -> `dish-18`, `ខបង្គារនំប៉័ង.PNG` -> `dish-79`, `ម្ជូរពងត្រី+ត្រីឆ្អើរ.PNG` -> `dish-81`, and `យ៉ាហនសាច់គោ.png` -> new `dish-100`), rename `dish-79` in `src/data/dishes.ts` from `បង្កងខ្ទិះនំប៉័ង` to `ខបង្គារនំប៉័ង`, cleanly crop below the top banner (`y >= 230`) and patch the 3 background emojis on `dish-100` without touching food/pot/tray, update affected tests and docs, and verify offline/browser/build checks without modifying UI/CSS or staging `menus/` source originals.
- Acceptance criteria:
  - Generate `480x360` and `960x720` genuine `.webp` pairs in `public/images/dishes/` via `scripts/optimize-dish-image.mjs` for `dish-18` (`ឆ្អឹងជំនីឆាជូរ.png`), `dish-79` (`ខបង្គារនំប៉័ង.PNG`), `dish-81` (`ម្ជូរពងត្រី+ត្រីឆ្អើរ.PNG`), and pre-framed `dish-100` (`យ៉ាហនសាច់គោ.png`, top banner removed at `y >= 230`, 3 background corner emojis patched strictly over wall/bamboo mat using adjacent pixels without altering pot/meat/vegetables/tray).
  - Visually inspect all 8 generated `.webp` files in `public/images/dishes/` via `read_file` to confirm authentic dishes, zero duplicate/mismatched assets, clean framing, and clean banner/emoji removal on `dish-100`.
  - Update `src/data/dishes.ts`: set `{ photoSource: 'unique' }` on `dish-18`, rename `dish-79` to `ខបង្គារនំប៉័ង` with `{ photoSource: 'unique' }`, set `{ photoSource: 'unique' }` on `dish-81`, and append `createDish(100, 'dish-100', 'យ៉ាហនសាច់គោ', 'soups', { photoSource: 'unique' })` (`100` total dishes, `98` published, `dish-11`/`dish-75` hidden, `79` unique dishes, `21` placeholders).
  - Update affected tests (`src/features/menu/filterDishes.test.ts`, `src/features/menu/MenuSection.test.tsx`, `src/features/packages/resolvePackages.test.ts`, `src/features/packages/PackagesSection.test.tsx`) and docs (`menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/NOW.md`, `brain/DECISIONS.md`) while keeping UI components, CSS, `src/data/categories.ts`, `src/data/packages.ts`, and `src/data/site.ts` untouched.
  - Keep all `58` image files in `menus/មីនុយថែមថ្មី/` and `33` files in `menus/*.PNG` completely untouched and untracked; delete any temporary framing files in `/tmp` before handoff.
  - Pass `npm run verify:images` (`161` WebP assets, `79` unique, `21` placeholders, `0` orphans), `npm run typecheck`, `npm test`, `git diff --check`, both `npm run build` and `VITE_BASE_PATH=/wedding_chef_menu/ npm run build` (`0` PNG/JPEG), and headless Chrome verification at `375px` & `1440px` (`0` broken images, `0` console/4xx/5xx/overflow errors), then restore default `npm run build`.
- Developer report: Generated 8 genuine `.webp` assets (`dish-18`, `dish-79`, `dish-81`, and pre-framed `1396x1047` `4:3` `dish-100` cropped below `y >= 230` with the 3 background corner emojis cleanly patched over orange wall / bamboo mat and visually verified via `read_file`), updated `src/data/dishes.ts` (`dish-18`, `dish-79` renamed to `ខបង្គារនំប៉័ង`, `dish-81`, and `dish-100` `យ៉ាហនសាច់គោ`), updated `filterDishes.test.ts`, `MenuSection.test.tsx`, `resolvePackages.test.ts`, `PackagesSection.test.tsx`, `menus/image_match_review.md`, `brain/OWNER_IMAGE_GUIDE.md`, `brain/NOW.md`, and `brain/DECISIONS.md` with zero UI/CSS edits, deleted all `/tmp/` temp images, and verified `verify:images` (`161` WebP assets, `100` dishes / `98` published, `79` unique, `21` placeholders, `79` distinct 480w/960w hashes, `0` orphans), `typecheck`, `vitest` (`18` files, `64/64`), `git diff --check`, subpath `/wedding_chef_menu/` + default builds (`0` PNG/JPG), and headless Chrome (`375px`/`1440px`: `101` rendered `<img>`, `0` broken/console/4xx/5xx/overflow errors).
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified zero UI/CSS edits, `58` `menus/មីនុយថែមថ្មី/*` and `33` `menus/*.PNG` source files untouched & untracked, clean `/tmp`, zero stale `បង្កងខ្ទិះនំប៉័ង` entries, `100` dishes / `98` published / `79` unique / `21` placeholders, `161` WebPs across 8 new `480w`/`960w` files visually inspected with clean banner/emoji removal on `dish-100`, `verify:images`, `typecheck`, `vitest` `64/64`, `git diff --check`, subpath & default builds, and headless Chrome at `375px` & `1440px` with `101/101` loaded images, `pkg-traditional` modal, search `'យ៉ាហន'`, and `0` console/4xx/5xx/overflow errors).

## T022: Fast-track content workflow, parallel batch dish importer, and data-driven tests
- Status: done
- Assignee: none
- Summary: Speed up routine menu additions from ~15-20 minutes to ~1-3 minutes via (1) an explicit Fast-Track Rule in `brain/RULES.md` (referenced from `AGENTS.md`, `GEMINI.md`, and `.codex/skills/wedding-menu-images/SKILL.md`), (2) shared `scripts/lib/` helpers + parallel `scripts/import-dishes.mjs` (`npm run import:dishes`) with Khmer matching, `--crop`, Pillow `--contact-sheet`, and TS-AST `--update-data`, and (3) data-driven seeded assertions across the 4 menu/package test suites.
- Acceptance criteria:
  - Define the Fast-Track Rule canonically in `brain/RULES.md` (reference briefly from `AGENTS.md`, `GEMINI.md`, `.codex/skills/wedding-menu-images/SKILL.md`): eligible only for menu photo/dish/package content updates without edits to UI, CSS, app logic, types, scripts, tests, config, or rules; skips subagent loop, Chrome UI re-runs, and multi-file `brain/` log churn while keeping crop/contact-sheet visual review, `verify:images`, `typecheck`, `npm test`, `npm run build`, `git diff --check`, `menus/` exclusion, push, and live Pages verification mandatory.
  - Extract `loadTsModule` into `scripts/lib/ts-loader.mjs` (shared by `scripts/verify-dish-images.mjs` and `scripts/import-dishes.mjs`); extract async Pillow/WebP helpers, `resolveItemTarget`, `mapWithConcurrency`, `--crop x,y,w,h` (applied post-EXIF transpose before 4:3 crop), and `buildContactSheet` into `scripts/lib/optimize-image.mjs` while keeping `npm run optimize:dish-image` 100% CLI-compatible.
  - Create `scripts/lib/dish-matcher.mjs` (Khmer normalizer + `្ដ`↔`្ត`, zero-width/`+`/variant-numeral handling, `--<category>` suffix parsing, SHA-256 & target deduplication, ambiguity safety -> `MATCH` / `NEW` / `SKIPPED`), `scripts/lib/dishes-updater.mjs` (TypeScript-AST `updateDishesSource` toggling `{ photoSource: 'unique' }` and appending new `createDish(...)` rows cleanly), and `scripts/import-dishes.mjs` (`npm run import:dishes` in `package.json`, defaulting to `--dry-run`, supporting `--apply`, `--update-data`, `--concurrency <n>`, `--contact-sheet <path>` rejecting `public/` paths, `--dir`, `--manifest`, `--default-category`, `--force`, `--skip-existing`, `--crop`).
  - Add `scripts/import-dishes.test.mjs` (`// @vitest-environment node`) covering parser, Khmer matcher, TS-AST `updateDishesSource` idempotency, `--dry-run`, `--apply --update-data --concurrency --contact-sheet`, and `--crop` conversion in `os.tmpdir()`.
  - Refactor seeded-data checks in `src/features/menu/filterDishes.test.ts`, `src/features/menu/MenuSection.test.tsx`, `src/features/packages/resolvePackages.test.ts`, and `src/features/packages/PackagesSection.test.tsx` to derive expected counts, categories, image paths, and package items dynamically from `CATEGORIES`, `DISHES`, and `WEDDING_PACKAGES` (keeping deterministic `TEST_*` tests untouched, preserving hidden `dish-11`/`dish-75`/`175-8`, single `ចាបបំពង`, and `unique`/`placeholder` path invariants).
  - Zero edits to UI components, CSS, `src/data/*`, `public/images/*`, or `menus/*`. Pass `npm run verify:images`, `npm run typecheck`, `npm test`, `npm run build`, `git diff --check`, and `npm run import:dishes -- --help`.
- Developer report: Added canonical Fast-Track Content Rule to `brain/RULES.md` with cross-references in `AGENTS.md`, `GEMINI.md`, and `.codex/skills/wedding-menu-images/SKILL.md`; extracted shared `scripts/lib/{ts-loader,optimize-image}.mjs` (async `execFile`, concurrent `480w`/`960w`, `--crop x,y,w,h` post-EXIF transpose, `buildContactSheet` rejecting `public/` paths); added `scripts/lib/{dish-matcher,dishes-updater}.mjs`, `scripts/import-dishes.mjs` (`npm run import:dishes`), and 9 Node Vitest tests in `scripts/import-dishes.test.mjs`; and refactored seeded checks in `filterDishes.test.ts`, `MenuSection.test.tsx`, `resolvePackages.test.ts`, and `PackagesSection.test.tsx` to derive expectations dynamically from live data while keeping all `TEST_*` fixtures and UI/CSS/`src/data/*`/`public/images/*`/`menus/*` untouched. Verified `verify:images`, `typecheck`, `npm test` (`19` files, `73/73` passing), `npm run build`, `git diff --check`, `import:dishes --help`, `--dir menus/មីនុយថែមថ្មី --dry-run`, `optimize:dish-image --crop`, and temporary `--contact-sheet` visual inspection.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified Fast-Track rule consistency, clean `git status`/`diff` scope excluding UI/CSS/`src/data/*`/`public/images/*`/`menus/*` and `/tmp`, `scripts/lib/*`, `scripts/import-dishes.mjs`, `scripts/optimize-dish-image.mjs`, `scripts/verify-dish-images.mjs`, all 4 dynamic test suites + `TEST_*` fixtures intact, `verify:images`, `typecheck`, `vitest` `73/73`, `npm run build`, `git diff --check`, `import:dishes --help`, `optimize:dish-image --help`, and `import:dishes --dir menus/មីនុយថែមថ្មី --dry-run`).

## T023: Pure-Node dependency injection and CI-safe image pipeline tests
- Status: done
- Assignee: none
- Summary: Refactor `scripts/lib/optimize-image.mjs`, `scripts/import-dishes.mjs`, and `scripts/import-dishes.test.mjs` so all tests run 100% in pure Node without `PIL` or `cwebp` binaries (or `it.skipIf`), keeping `.github/workflows/deploy-pages.yml` lean and fixing GitHub Actions `ubuntu-latest` failures.
- Acceptance criteria:
  - Add clean optional `deps` injection (`execFileImpl`, `spawnSyncImpl`, `ensurePillowImpl`, `findCwebpImpl`) in `scripts/lib/optimize-image.mjs` (skipping module-global cache when `deps.spawnSyncImpl` is supplied and skipping real probes when `deps.execFileImpl` is supplied cleanly) and preserve CLI compatibility.
  - Export `importDishes(options, deps = {})` from `scripts/import-dishes.mjs` (forwarding `deps` / `optimizeItemImpl`, `renderPreviewCropImpl`, `contactSheetImpl`) without breaking `npm run import:dishes`.
  - Rewrite subprocess-dependent fixtures/tests in `scripts/import-dishes.test.mjs` to use pure-Node PNG (`node:zlib`) and minimal valid WebP (`inspectWebpFile`) generators plus `deps` injection covering SHA-256 duplicates, `--crop` bounds/low-res warnings/propagation, `VARIANTS` retry/hard-limit loop, `buildContactSheet` `public/` guard, `--dry-run`, `--apply --update-data --concurrency 2 --contact-sheet`, `--manifest` per-item crop, and simulated missing `PIL`/`cwebp` errors — with ZERO `python3`, `PIL`, `cwebp`, or `skipIf` calls in tests.
  - Leave `.github/workflows/deploy-pages.yml`, `src/`, CSS, `public/images/`, and `menus/` untouched.
  - Pass `npm run verify:images`, `npm run typecheck`, `npm test`, `npm run build`, `git diff --check`, AND verify `npm test` passes when simulated without `PIL` (`import PIL` fails) and without `cwebp` on `PATH`.
- Developer report: Added clean `deps` injection (`execFileImpl`, `spawnSyncImpl`, `ensurePillowImpl`, `findCwebpImpl`) across `scripts/lib/optimize-image.mjs` (keeping module probe cache strictly on default calls) and `importDishes(options, deps)` in `scripts/import-dishes.mjs`; rewrote `scripts/import-dishes.test.mjs` using pure-Node PNG (`node:zlib`) + valid `VP8L` WebP fixtures (`inspectWebpFile`) with zero `child_process`/`PIL`/`cwebp`/`skipIf` calls across `13/13` tests (`77/77` total suite tests), verified under both default macOS and a simulated stripped Ubuntu CI environment (no `PIL`, no `cwebp` on `PATH`), plus local `--crop` CLI smoke test, `verify:images`, `typecheck`, `build`, and `git diff --check`.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified `4`-file scoped diff with zero `.github/`, `src/`, CSS, `public/images/`, or `menus/` edits, zero `child_process`/`python3`/`PIL`/`cwebp`/`skipIf` calls in `scripts/import-dishes.test.mjs`, clean `deps` & probe-cache isolation across `scripts/lib/optimize-image.mjs` and `scripts/import-dishes.mjs`, `verify:images`, `typecheck`, `vitest` `77/77` including `13/13` in `import-dishes.test.mjs`, simulated stripped `/tmp/ci-sim-bin` CI run passing `77/77` with zero `python3`/`cwebp` invocations while default `ensurePythonPillow()` still throws when `PIL` is missing, `npm run build`, `git diff --check`, `--help`, and `--dry-run`).

## T024: Multi-layer guard preventing `menus/` photos and raw source images from entering git or GitHub
- Status: done
- Assignee: none
- Summary: Enforce the owner's rule so original/source image files (`menus/` photos, camera/Desktop exports, and any raw non-`.webp` images or misplaced `.webp` files outside `public/images/`) are never staged, committed, or pushed to GitHub — backed by `.gitignore`, tracked `.githooks/{pre-commit,pre-push}`, `scripts/check-git-images.mjs` + `scripts/verify-dish-images.mjs`, canonical rules in `brain/RULES.md`, and isolated Node Vitest tests.
- Acceptance criteria:
  - Update `.gitignore` to ignore all image files under `menus/**` (case variants `.png`/`.jpg`/`.jpeg`/`.webp`/`.heic`/`.gif`/`.bmp`/`.tif`/`.tiff`/`.avif`/`.svg`/`.ico`) and raw non-`.webp` image files repo-wide (`*.png`, `*.PNG`, `*.jpg`, `*.JPG`, `*.jpeg`, `*.JPEG`, `*.heic`, `*.HEIC`, `*.tif`, `*.TIF`, `*.tiff`, `*.TIFF`, `*.bmp`, `*.BMP`) without ignoring `menus/*.md` or `public/images/**/*.webp`. Confirm `git status --short` shows zero untracked `menus/` photos while all existing `menus/` files stay untouched.
  - Create `scripts/lib/git-image-guard.mjs` (`findDisallowedRepoImages(paths)` + NUL-delimited UTF-8-safe git query helpers) and `scripts/check-git-images.mjs` (`npm run check:git-images`) supporting `--staged`, `--tracked`, `--pre-push`, default (`--tracked` + `--staged`), `--repo-root <path>`, and `--help`.
  - Integrate `findDisallowedRepoImages` into `scripts/verify-dish-images.mjs` (checking `git ls-files -z` when `.git` is present) so `npm run verify:images` and `.github/workflows/deploy-pages.yml` automatically block tracked source images on CI.
  - Create tracked executable `.githooks/pre-commit` (`100755`) and `.githooks/pre-push` (`100755`), add `"prepare": "git config core.hooksPath .githooks || true"` and `"check:git-images": "node scripts/check-git-images.mjs"` to `package.json`, and configure local `git config core.hooksPath .githooks`.
  - Update `brain/RULES.md` (`## Fast-Track Content Rule` and `## Commits`) canonically with the explicit source-image push/commit prohibition and keep `AGENTS.md`, `GEMINI.md`, and `.codex/skills/wedding-menu-images/SKILL.md` concise and aligned without prose duplication.
  - Add `scripts/git-image-guard.test.mjs` (`// @vitest-environment node`) covering pure rule checks (`findDisallowedRepoImages`) and isolated temporary `git init` + bare-remote hook checks (`--staged`, `--tracked`, `--pre-push` including zero-SHA new branches & multi-commit history leaks, `.gitignore` behavior, and allowed `menus/*.md` + `public/images/**/*.webp`).
  - Leave `src/`, `public/images/`, and `menus/*` untouched; pass `npm run check:git-images`, `npm run verify:images`, `npm run typecheck`, `npm test`, `npm run build`, and `git diff --check`.
- Developer report: Created `scripts/lib/git-image-guard.mjs` (`findDisallowedRepoImages`, UTF-8 `-z` git runners, partial-commit `GIT_INDEX_FILE`-safe `buildGitEnv`, `inspectPrePushUpdates`), `scripts/check-git-images.mjs` (`npm run check:git-images`), executable `.githooks/{pre-commit,pre-push}` (mode `755`), and `scripts/git-image-guard.test.mjs` (`9/9` unit + isolated temp bare-remote hook tests); updated `.gitignore`, `scripts/verify-dish-images.mjs`, `package.json` (`"check:git-images"`, `"prepare"`), `brain/RULES.md`, `AGENTS.md`, `GEMINI.md`, and `.codex/skills/wedding-menu-images/SKILL.md`; activated `git config core.hooksPath .githooks`. Left `src/`, `public/images/`, and all `115` files in `menus/` untouched; confirmed zero untracked `menus/` photos in `git status --short`; verified `check:git-images`, `verify:images` (`311` tracked files, `193` WebP assets), `typecheck`, `vitest` (`20` files, `86/86`), `build`, and `git diff --check`.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified untouched `src`/`public/images`/`.github`/`menus/*` (`115` disk files intact), `.gitignore` hiding all `menus/` images while keeping `menus/*.md` tracked, `core.hooksPath=.githooks`, `755` permissions on `.githooks/{pre-commit,pre-push}`, Khmer UTF-8 `-z` parsing, `GIT_INDEX_FILE` partial-commit safety, `pre-push` evil-merge/tag/new-branch/subdir/worktree edge cases, `check:git-images`, `verify:images` (`311` tracked files), `typecheck`, `vitest` `86/86`, `build`, and `git diff --check`).

## T025: Fix Khmer spelling, Unicode coeng ordering (`កន្ត្រក`), and cross-file dictionary consistency
- Status: done
- Assignee: none
- Spec reference: `spec.md` §1, §3.2, §3.4, §3.8–§3.13, §4, §5, §6, §7 (#2, #4, #6, #11, #13, #15, #16); `brain/RULES.md`
- Summary: Fix Khmer Unicode coeng ordering (`កន្រ្តក` → `កន្ត្រក`), OCR/spelling errors (`ជាងថតវីដេអូរសន្លឹក`, `សំរាប់ជួល`, `ឆាចំរុះ`, `ទឹកស៊ីអ៉ីវ`), and dictionary standardization (`សម្អាងការ`, `ខ្នារសណ្ដាយ`, `កុម្ម៉ង់`, `បង្គា`, `សម្ល`, `ញាំ`, `មីសួ`, `លតឆិត`, `កណ្ដុរ`, `ក្ដាម`) across UI components, `src/data/{site,dishes}.ts`, `scripts/lib/dish-matcher.mjs`, and affected Vitest suites while preserving Section 3 colloquial dish names and keeping `dish-*` IDs, `public/images/*`, `menus/*`, `.github/*`, and CSS untouched.
- Acceptance criteria:
  - Zero occurrences of `\u1793\u17D2\u179A\u17D2\u178F` (`កន្រ្តក`) remain anywhere in `src/` (replaced with `\u1793\u17D2\u178F\u17D2\u179A` `កន្ត្រក` across all 9 UI components and all tests).
  - `src/components/Footer/Footer.tsx` uses `សេវាកម្ម និងការកុម្ម៉ង់`; `src/data/site.ts` uses `ខ្នារសណ្ដាយ`, `កុម្ម៉ង់`, `សម្អាងការ`, `ជាងថតវីដេអូ និងរូបសន្លឹក`, and `សម្រាប់ជួល`.
  - `src/data/dishes.ts` updates the 20 targeted dishes (`dish-03`, `dish-05`, `dish-06`, `dish-14`, `dish-20`, `dish-24`, `dish-35`, `dish-36`, `dish-37`, `dish-45`, `dish-48`, `dish-49`, `dish-51`, `dish-54`, `dish-69`, `dish-72`, `dish-78`, `dish-79`, `dish-80`, `dish-83`) while leaving all `dish-*` IDs, image routing, publication flags, and all 11 Section 3 colloquial/menu items (`ត្រយ៉ូងចេក`, `ត្រីតុកែ`, `សាំងហ្គាពួ`, `ស៊ុបបៅហឺ`, `ឆាបិស្ទឹក`, `ចែយ៉ពពា`, `សាច់គោទ្រនួច`, `ភ្លាក្រៅអង្គការ`, `ម៉ាំង៉ូវ`, `ឈន់ឆាយ`, `យាវគោពោះគោ`) unchanged.
  - `scripts/lib/dish-matcher.mjs` normalizes `បង្គារ`/`បង្ការ` → `បង្គា`, `ចំរុះ` → `ចម្រុះ`, `មីសួរ` → `មីសួ`, and `លោតឆិត` → `លតឆិត` cleanly alongside `សម្លរ` → `សម្ល` and `្ដ` ↔ `្ត`.
  - All affected Vitest tests in `src/` and `scripts/` pass with regression assertions guarding the fixed spellings and preserved Section 3 items.
  - `public/images/*`, `menus/*`, `.github/*`, and all `.css` files remain unmodified (`git status` / `git diff` verified).
  - Full checks pass: `npm run check:git-images`, `npm run verify:images`, `npm run typecheck`, `npm test`, `npm run build`, subpath build (`VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build`), `git diff --check`, and headless Chrome smoke test at mobile (`375px`) and desktop (`1440px`) viewports (confirming updated footer, package/dish search, basket `កន្ត្រក` labels, Telegram URL/PDF readiness without sending a real Telegram message, zero 404/console errors, and zero horizontal page overflow), with default `npm run build` restored afterward.
- Developer report: Updated 24 files across 9 basket UI components (`កន្រ្តក` → `កន្ត្រក`), `Footer.tsx` (`សេវាកម្ម និងការកុម្ម៉ង់`), `src/data/site.ts`, 20 dishes in `src/data/dishes.ts` (keeping all `dish-*` IDs, `photoSource`, `isPublished`, and all 11 Section 3 colloquial names intact), `scripts/lib/dish-matcher.mjs`, and 11 test files under `src/` and `scripts/` (adding regression assertions in `Footer.test.tsx`, `filterDishes.test.ts`, and `scripts/import-dishes.test.mjs`) while leaving `public/images/*`, `menus/*`, `.github/*`, and `.css` untouched. Verified zero remaining `\u1793\u17D2\u179A\u17D2\u178F`, `check:git-images` (`316` tracked files), `verify:images` (`193` WebP assets), `typecheck`, `vitest` (`20` files, `88/88`), `/wedding_chef_menu/` + default builds, `git diff --check`, and headless Chrome at `375x812` & `1440x900` (`98/98` images, `0` console/HTTP/overflow errors).
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified `24`-file scope with zero `.css`/`public/*`/`menus/*`/`.github/*` diffs, zero `\u1793\u17D2\u179A\u17D2\u178F`, all 20 target dishes updated + all 11 Section 3 items preserved, `npm run import:dishes -- --dir menus --dry-run --force` & `menus/មីនុយថែមថ្មី` clean matching, `check:git-images`, `verify:images`, `typecheck`, `vitest` `20` files `88/88`, `/wedding_chef_menu/` + default builds, `git diff --check`, and real Chrome CDP smoke check at `375x812` & `1440x900` confirming `0` broken images/`consoleErrors`/`overflow` plus interactive search, `កន្ត្រក` controls, Telegram `@vannceo` link, and `69,868`-byte `%PDF-` blob generation).

## T026: Add snappy GPU-composited menu view transition, tactile category chip feedback, and guarded sticky scroll restoration
- Status: done
- Assignee: none
- Spec reference: `spec.md` §3.3, §5, §6, §7 (#1, #3, #6, #10, #13); `brain/RULES.md`
- Scope:
  - Add motion tokens `--ease-out-snappy: cubic-bezier(0.22, 1, 0.36, 1)` and `--transition-view: 170ms var(--ease-out-snappy)` in `src/app/tokens.css` (zero CSS gradients).
  - Wrap the menu results area (`grid` / `emptyState`) in `src/features/menu/MenuSection.tsx` with a `.resultsTransition` element (`ref={resultsRef}`, `key={viewTransitionId}`, `data-transition={viewTransitionId > 0 ? 'enter' : 'idle'}`) so initial load paints immediately with zero animation, while category switches (except clicking the already-active chip), `empty <-> results` transitions, and clearing a non-empty search trigger a crisp GPU-composited `@keyframes menuResultsEnter` (`opacity: 0.35` -> `1`, `translate3d(0, 6px, 0)` -> `translate3d(0, 0, 0)`, `170ms`, `backwards`), never firing on normal typing keystrokes inside `SearchInput`.
  - Add guarded smart vertical scroll restoration in `MenuSection.tsx` (`useLayoutEffect` when switching categories): scroll synchronously (`behavior: 'auto'`) to `Math.max(0, Math.round(window.scrollY + resultsRect.top - stickyRect.bottom - 12))` only when `isStickyEnabled`, `stickyRect.height > 0`, `stickyRect.top <= 1`, and `resultsRect.top < stickyRect.bottom - 8`, avoiding jumps near top, avoiding jsdom `window.scrollTo` calls when unpinned/unmocked, and keeping `PackagesSection.tsx`, `DishCard.module.css`, and `global.css` untouched.
  - Add subtle tactile press feedback (`transform var(--transition-fast)`, `.chip:active { transform: scale(0.97); }`) and `@media (prefers-reduced-motion: reduce)` (`transform: none`) in `src/components/CategoryFilter/CategoryFilter.module.css`, plus optional `allButtonRef` in `src/components/CategoryFilter/CategoryFilter.tsx` so clicking «បង្ហាញប្រភេទទាំងអស់» returns focus cleanly with `focus({ preventScroll: true })`.
  - Add explicit `@media (prefers-reduced-motion: reduce)` (`animation: none;`) in `src/features/menu/MenuSection.module.css`.
  - Expand `src/features/menu/MenuSection.test.tsx` to cover initial idle state, category transition remounting vs active-chip no-op, typing stability without remounting cards, `empty <-> results` and clear-search transitions, focus preservation on clear-search / «បង្ហាញប្រភេទទាំងអស់», and guarded `window.scrollTo` behavior (scrolled deep in sticky mode vs near top / non-sticky).
- Acceptance criteria:
  - `src/app/tokens.css`, `src/features/menu/MenuSection.{tsx,module.css,test.tsx}`, and `src/components/CategoryFilter/CategoryFilter.{tsx,module.css}` implement the transition without CSS gradients, without per-card stagger delays, and without touching `src/data/*`, `public/images/*`, `menus/*`, or `PackagesSection.tsx`.
  - Switching categories runs a crisp `170ms` `opacity` + `translate3d` entrance on `.resultsTransition` starting from `0.35` opacity (`6px` vertical settle), while initial render is `idle` (`opacity: 1`) and typing in `SearchInput` with matching results never remounts cards or flickers photos.
  - Category chips give tactile `150ms` active press feedback; clicking «បង្ហាញប្រភេទទាំងអស់» restores focus to «ទាំងអស់» without scrolling unexpectedly; live dish count announcements and `DishDialog` focus return remain intact.
  - Guarded vertical scroll restoration aligns the top of results beneath sticky controls only when scrolled down inside sticky mode, never jumps when near top or on `<= 480px` short landscape, and emits zero jsdom `window.scrollTo` warnings in tests.
  - `@media (prefers-reduced-motion: reduce)` disables keyframe/scale motion cleanly (`animation: none`, `transform: none`, plus `global.css` `0.01ms` fallback).
  - All checks pass: `npm run check:git-images`, `npm run verify:images`, `npm run typecheck`, `npm test`, `npm run build`, subpath build (`VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build`, restoring default `npm run build` afterward), `git diff --check`, and headless Chrome verification at `375px` and `1440px` (testing category switching near top, deep scroll restoration, search typing without flicker, `prefers-reduced-motion: reduce`, zero horizontal overflow, and zero 404/console errors).
- Developer report: Added `--ease-out-snappy` and `--transition-view` (`170ms`) in `src/app/tokens.css`, GPU-composited `.resultsTransition` entrance (`opacity: 0.35 -> 1`, `translate3d(0, 6px, 0) -> 0`) + StrictMode-safe `viewTransitionId` + guarded `useLayoutEffect` sticky scroll restoration + `prefers-reduced-motion` override in `src/features/menu/MenuSection.{tsx,module.css}`, tactile `.chip:active` (`scale(0.97)`) + optional `allButtonRef` in `src/components/CategoryFilter/CategoryFilter.{tsx,module.css}`, and comprehensive tests in `src/features/menu/MenuSection.test.tsx` (`12/12` passing, zero CSS gradients, zero edits to `src/data/*`, `public/images/*`, `menus/*`, `.github/*`, `global.css`, `DishCard.module.css`, or `PackagesSection.tsx`). Verified `check:git-images`, `verify:images`, `typecheck`, `vitest` (`20` files, `92/92`), `/wedding_chef_menu/` + default builds, `git diff --check`, and Chrome (`375x812` & `1440x900`).
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified scope, zero CSS gradients, StrictMode-safe transition & guarded scroll restoration, `allButtonRef` focus handling, `check:git-images`, `verify:images` `193` WebPs, `typecheck`, `vitest` `20` files `92/92`, `/wedding_chef_menu/` + default builds, `git diff --check`, and headless Chrome CDP checks across `375x812`, `1440x900`, and `568x320` short landscape confirming `98/98` loaded images, `0` overflow/console/HTTP errors, snappy `170ms` entrance, card stability while typing, deep scroll alignment, and `prefers-reduced-motion: reduce`).

## T027: Update shop addresses (3 locations) and add phone number `096 49 78 343` in `src/data/site.ts` and tests
- Status: done
- Assignee: none
- Spec reference: `spec.md` §1, §3.13, §5, §6, §7 (#6, #11, #13, #16); `brain/RULES.md`
- Scope:
  - Update `SITE_INFO` in `src/data/site.ts`:
    - Append `'096 49 78 343'` to `phones`: `['092 98 23 00', '012 67 30 49', '0888 98 23 00', '096 49 78 343']`.
    - Insert `'ភូមិខ្នារ សង្កាត់ជ្រាវ ក្រុង/ខេត្តសៀមរាប'` as `addresses[1]` (`អាសយដ្ឋានទី២`) and shift `'ភូមិបន្ទាយស្រី ឃុំដំដែក ស្រុកសូទ្រនិគម ខេត្តសៀមរាប'` to `addresses[2]` (`អាសយដ្ឋានទី៣`), keeping `'ឃុំខ្នារសណ្ដាយ ស្រុកបន្ទាយស្រី ខេត្តសៀមរាប'` as `addresses[0]` (`អាសយដ្ឋានទី១`).
  - Keep `src/components/Footer/Footer.{tsx,module.css}`, `src/features/handoff/{pdfSummary,handoffSummary}.ts`, `src/data/{categories,dishes,packages}.ts`, `public/images/*`, `menus/*`, `index.html`, and `.github/*` untouched unless headless Chrome or PDF verification reveals an actual layout defect.
  - Add/expand regression tests:
    - `src/components/Footer/Footer.test.tsx`: assert `SITE_INFO` renders all 3 addresses numbered `អាសយដ្ឋានទី១៖`, `អាសយដ្ឋានទី២៖`, `អាសយដ្ឋានទី៣៖` in exact order (`ឃុំខ្នារសណ្ដាយ ស្រុកបន្ទាយស្រី ខេត្តសៀមរាប`, `ភូមិខ្នារ សង្កាត់ជ្រាវ ក្រុង/ខេត្តសៀមរាប`, `ភូមិបន្ទាយស្រី ឃុំដំដែក ស្រុកសូទ្រនិគម ខេត្តសៀមរាប`) and all 4 phone links (`092 98 23 00`, `012 67 30 49`, `0888 98 23 00`, `096 49 78 343`, including `href="tel:0964978343"`).
    - `src/features/handoff/pdfSummary.test.ts`: import `SITE_INFO` and assert `buildPdfDocumentContent(..., SITE_INFO)` includes all 4 phones (`លេខទូរស័ព្ទ៖ 092 98 23 00 / 012 67 30 49 / 0888 98 23 00 / 096 49 78 343`) without prices/receipt wording, and `wrapTextLines` preserves all 4 phone numbers cleanly across constrained widths.
- Acceptance criteria:
  - `src/data/site.ts` exports the exact 4 `phones` (`['092 98 23 00', '012 67 30 49', '0888 98 23 00', '096 49 78 343']`) and 3 `addresses` in confirmed order `1`–`3` without touching unrelated shop fields, catalog data, or images.
  - `Footer` renders `អាសយដ្ឋានទី១៖`, `អាសយដ្ឋានទី២៖`, `អាសយដ្ឋានទី៣៖` in exact order and 4 clickable `tel:` links (including `tel:0964978343`), with clean wrapping, zero clipping, zero horizontal page overflow, and safe bottom clearance above `BasketFloatingButton`.
  - PDF «សន្លឹកមុខម្ហូប» (`buildPdfDocumentContent` + real rendered `%PDF-` A4 output) displays all 4 phones cleanly in the header (`092 98 23 00 / 012 67 30 49 / 0888 98 23 00 / 096 49 78 343`) without wrapping glitches, clipping, or divider overlap, and with zero prices or receipt text.
  - All checks pass: `npm run check:git-images`, `npm run verify:images`, `npm run typecheck`, `npm test`, subpath build (`VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build`), default `npm run build` restored afterward, `git diff --check`, and headless Chrome smoke test at `375px` and `1440px` verifying rendered Footer + real rendered PDF (`pdftoppm`), with zero console/404 errors and zero real Telegram messages sent.
- Developer report: Updated `src/data/site.ts` with 4 shared `phones` (appending `'096 49 78 343'`) and 3 `addresses` (`'ភូមិខ្នារ សង្កាត់ជ្រាវ ក្រុង/ខេត្តសៀមរាប'` placed as #2, previous #2 moved to #3), added regression tests in `src/components/Footer/Footer.test.tsx` (`3/3`) and `src/features/handoff/pdfSummary.test.ts` (`6/6`), and left UI/CSS/catalog/assets untouched. Verified `/wedding_chef_menu/` subpath build, headless Chrome at `375x812` & `1440x900` (`0` overflow, `98/98` loaded images, `0` console/HTTP errors, `51.55px` / `48.42px` clearance above `BasketFloatingButton`), real `សន្លឹកមុខម្ហូប.pdf` (`71,226` bytes) rendered via `pdftoppm` and visually inspected (`4` phones clean on one header line), restored default build, `check:git-images` (`316` tracked), `verify:images` (`193` WebP assets), `typecheck`, `vitest` (`20` files, `94/94`), and `git diff --check`.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified `src/data/site.ts`, `Footer.test.tsx`, `pdfSummary.test.ts`, zero CSS gradients, `check:git-images`, `verify:images` `193` WebPs, `typecheck`, `vitest` `20` files `94/94`, subpath & restored default builds, `git diff --check`, headless Chrome CDP checks at `375x812` & `1440x900` confirming ordered addresses, 4 clickable `tel:` links, safe clearance above `BasketFloatingButton`, `98/98` images, `0` console/HTTP/overflow errors, and real `97,696`-byte `%PDF-1.3` rendered via `pdftoppm` confirming all 4 phones cleanly above the header divider).

## T028: Make top AppBar (`Header`) sticky on scroll and coordinate stacked sticky controls
- Status: done
- Assignee: none
- Spec reference: `spec.md` §3.1, §5, §6, §7 (#1, #6, #13); `brain/RULES.md`
- Scope:
  - Update `src/components/Header/Header.tsx` and `src/components/Header/Header.module.css` to make `<header>` a sticky AppBar (`position: sticky; top: 0; z-index: 30;` — above `MenuSection.stickyControls` `z-index: 20` and below `BasketFloatingButton` `z-index: 40` and `Modal` `z-index: 50`) with zero CSS gradients and zero scroll-threshold height changes:
    - Set compact fixed vertical padding up front so sticky height fits comfortably without `scrollY` height jitter (`< 640px`: `.inner` `padding: var(--space-2) var(--space-4)`, `gap: var(--space-2) var(--space-3)`, `.brandGroup` `gap: 2px`; `>= 640px`: `.inner` `padding: var(--space-3) var(--space-6)`, `.brandGroup` `gap: var(--space-1)`; `>= 1024px`: `.inner` `padding: var(--space-3) var(--space-8)`), keeping the exact top-of-page visual design and `44px` tap targets.
    - Track `data-scrolled="true" | "false"` (`window.scrollY > 4`, passive scroll listener) and apply `box-shadow: var(--shadow-card)` + `transition: box-shadow var(--transition-fast)` only when `[data-sticky='true'][data-scrolled='true']`.
    - Track `data-sticky="true" | "false"` and CSS custom property `--appbar-sticky-offset` on `document.documentElement.style` via `ResizeObserver` + `window` `resize` (`viewportHeight > 480 && headerHeight <= viewportHeight * 0.25`, setting `${Math.ceil(headerHeight)}px` or `'0px'`, removing `--appbar-sticky-offset` on unmount), plus CSS fallbacks `[data-sticky='false'] { position: static; }` and `@media (max-height: 480px) { .header { position: static; box-shadow: none; } }`.
  - Update `src/features/menu/MenuSection.module.css`, `src/features/menu/MenuSection.tsx`, and `src/app/global.css` to coordinate stacked sticky behavior:
    - `MenuSection.module.css`: set `.stickyControls { top: var(--appbar-sticky-offset, 0px); }` so the search + category bar docks flush beneath the sticky AppBar (`0px` overlap/gap); keep `.heading { scroll-margin-top: var(--space-3); }` (avoiding double-adding `--appbar-sticky-offset` onto `html`'s `scroll-padding-top`).
    - `src/app/global.css`: update `html { scroll-padding-top: var(--menu-sticky-offset, var(--appbar-sticky-offset, 0px)); }` (keeping `overflow-x: clip` on `html` and `body`).
    - `MenuSection.tsx`: read `--appbar-sticky-offset` (and observe `--appbar-sticky-offset` changes on `document.documentElement` via `MutationObserver` without loops), enforce combined sticky budget `viewportHeight > 480 && controlsHeight <= viewportHeight * 0.34 && appbarOffset + controlsHeight <= viewportHeight * 0.44`, compute `--menu-sticky-offset` as `activeStickyBottom + 12px` (where `activeStickyBottom` is `appbarOffset + Math.ceil(controlsHeight)` when `.stickyControls` is sticky, or `appbarOffset` when only `Header` is sticky, or `'0px'` when neither is sticky), and update `T026`'s `useLayoutEffect` pinned threshold from `stickyRect.top <= 1` to `stickyRect.top <= pinnedTop + 1` (resolving `getComputedStyle(stickyEl).top` with fallback to `--appbar-sticky-offset`).
  - Add `src/components/Header/Header.test.tsx` (rendering, `data-sticky`, `--appbar-sticky-offset` sync/rounding/unmount cleanup, short-viewport & oversized-header disablement, and `data-scrolled` state on scroll) and expand `src/features/menu/MenuSection.test.tsx` (stacked `--appbar-sticky-offset` coordination, dynamic offset sync, combined-height disablement, and `T026` category-switch scroll restoration at `stickyRect.top <= pinnedTop + 1`).
  - Keep `src/data/*`, `public/images/*`, `menus/*`, `.github/*`, `scripts/*`, and `PackagesSection.tsx` untouched.
- Acceptance criteria:
  - `Header` stays sticky at `top: 0` (`z-index: 30`) on scroll across mobile (`375x812`, `375x667`), tablet (`768x1024`, `1024x768`), and desktop (`1440x900`), shows `data-scrolled="false"` without shadow at `y = 0` and `data-scrolled="true"` with solid `--shadow-card` when scrolled (`scrollY > 4`), and has zero height change / zero jitter near `y = 0`.
  - `.stickyControls` (`z-index: 20`) docks cleanly right beneath sticky `Header` (`top: var(--appbar-sticky-offset, 0px)`) with `0px` overlap or gap; `#menu-section-heading` jump link (`ទៅស្វែងរកមុខម្ហូប ↓`) lands comfortably below sticky `Header`; `T026` category-switch scroll restoration aligns new results cleanly below both stacked sticky bars (`12px` clearance) when pinned deep in the menu and does not jump near top.
  - On short landscape (`568x320`) and `200%` zoom, sticky guards disable pinning (`data-sticky="false"` / `position: static`) whenever `viewportHeight <= 480`, `headerHeight > 25%`, or combined sticky height exceeds `44%` of viewport height, keeping menu cards accessible; `Modal` (`z-index: 50`) and `BasketFloatingButton` (`z-index: 40`) stack above sticky `Header`.
  - Zero CSS gradients across `src/**/*.css`; zero horizontal page overflow; `src/data/*`, `public/images/*`, `menus/*`, `.github/*`, `scripts/*`, and `PackagesSection.tsx` remain unmodified.
  - All checks pass: `npm run check:git-images`, `npm run verify:images`, `npm run typecheck`, `npm test` (including new `Header.test.tsx` and expanded `MenuSection.test.tsx`), subpath build (`VITE_BASE_PATH=/wedding_chef_menu/ VITE_SITE_URL=https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/ npm run build`), default `npm run build` restored afterward, `git diff --check`, and headless Chrome verification across `375x812`, `375x667`, `1440x900`, `568x320`, and `200%` zoom (`0` console/HTTP/image/overflow errors).
- Developer report: Updated `src/components/Header/Header.{tsx,module.css}`, `src/features/menu/MenuSection.{tsx,module.css}`, and `src/app/global.css` (`overflow-x: clip`, `scroll-padding-top: var(--menu-sticky-offset, var(--appbar-sticky-offset, 0px))`), added `src/components/Header/Header.test.tsx` (`3/3`), and expanded `src/features/menu/MenuSection.test.tsx` (`14/14`). `Header` pins cleanly at `top: 0` (`z-index: 30`) with fixed jitter-free responsive padding, `data-scrolled` elevation shadow (`var(--shadow-card)`), `ResizeObserver` + `resize` viewport guard (`viewportHeight > 480 && headerHeight <= 25%`), and `--appbar-sticky-offset` cleanup; `MenuSection` coordinates via `MutationObserver`, combined `44%` sticky budget, `.stickyControls` docked flush beneath AppBar (`top: var(--appbar-sticky-offset, 0px)`), and `pinnedBottom` category-switch scroll restoration protecting deep tall-to-short switches. Verified zero gradients, `check:git-images`, `verify:images`, `typecheck`, `vitest` (`21` files, `99/99`), `/wedding_chef_menu/` + default builds, `git diff --check`, and Chrome CDP across `375x812`, `375x667`, `1440x900`, `568x320`, `720x450`, and `720x600`.
- Reviewer verdict: APPROVED (`0` Critical, `0` Major, `0` Minor; independently verified `7`-file UI/test scope, zero gradients, jitter-free padding, `--appbar-sticky-offset` & combined `44%` height guards, `MutationObserver` loop protection, `pinnedBottom` scroll restoration, `check:git-images` `316` tracked files, `verify:images` `193` WebPs, `typecheck`, `vitest` `21` files `99/99` [`Header.test.tsx` `3/3`, `MenuSection.test.tsx` `14/14`], subpath & default builds, `git diff --check`, and Chrome CDP across `375x812`, `375x667`, `768x1024`, `1024x768`, `1440x900`, `568x320`, `720x450`, `720x600`, and `200%` root zoom confirming `0.000px` height shift, flush stacked controls, `#menu-section-heading` & focus clearance, modal stacking above Header, `98/98` images, and `0` console/HTTP/overflow errors).

## Task template

```md
## T000 — Short task title

- Status: backlog
- Assignee: developer
- Scope: exact files/features to change
- Spec reference: relevant section of `spec.md`
- Acceptance criteria:
  - Observable result
- Developer report: pending
- Reviewer verdict: pending
```
