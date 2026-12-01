# Project — Wedding Chef Menu

**Code / files:** `/Users/vanthiev/Documents/website/chef_food_wedding`  
**Full specification:** [`../spec.md`](../spec.md)

## What it is

A public digital menu for a wedding catering chef/business. Guests browse dishes and packages, select dishes into a basket, then open a prepared Telegram chat with the owner or download a PDF summary.

## Goal / definition of done

A clean, modern, Khmer-first menu that works well on phone, tablet, and desktop. Category filtering, package details, a browser-local selection basket, Telegram handoff, and a Khmer-readable PDF summary work; images are optimized WebP. Guests confirm sending in Telegram. There are no automatic website ordering or payment flows. See `spec.md` for detailed acceptance criteria.

## Tech / tools

- User-selected stack: React + Vite. `spec.md` proposes TypeScript, CSS Modules, and static hosting.
- The project maintainer edits menu data and images directly in code, then builds and deploys. No backend or admin is planned.
- Keep data, menu/package logic, and reusable UI components in separate layers.

## Key facts

- Wedding packages are part of the first release, alongside dishes by category.
- Guests can select individual dishes into a basket, review/remove them, and copy the list. The selection persists in the same browser; it is not a checkout or server submission.
- Telegram is the owner's preferred channel; the owner Telegram phone target is `096 49 78 343` (`+855964978343`). The site prepares a message to that chat, and the guest sends it in Telegram. The PDF is titled «សន្លឹកមុខម្ហូប»; it is not a paid receipt.
- All image files used by the site, including dish, package, logo, and fallback images, must be real `.webp` files and optimized before deployment.
- Design: clean and modern, no gradients; responsive across device sizes and orientations.
- Brand details, real dish/package content, images, domain, and final inquiry fields are still needed; do not invent them as final content.

## Milestones

- [x] Draft and refine `spec.md` with confirmed scope and acceptance criteria.
- [x] Add the Brain&Rule template to the project and populate project context.
- [x] Configure coordinator, developer, and reviewer project roles for Claude Code, Codex, and Gemini CLI.
- [x] Seed contact details and menu items from `menus/menu_and_services_list.md` (provisional categories, sample packages, and sample `.webp` images await final owner confirmation).
- [x] Build the React + TypeScript + Vite menu, wedding packages, local basket, `@vannceo` Telegram handoff, Khmer PDF «សន្លឹកមុខម្ហូប», and optimized WebP assets (`T001`–`T005`).
- [x] Verify responsive layouts (320–1440px, portrait/landscape, 200% zoom), accessibility, real Khmer PDF output, and production build locally.
- [x] Configure GitHub Pages workflow (`T006`) and deploy public site to `https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/`.
- [ ] Replace provisional brand/packages/sample photos with final owner-supplied assets and print QR code.
