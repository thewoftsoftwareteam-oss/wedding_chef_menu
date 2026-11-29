---
name: wedding-menu-images
description: Add owner-supplied dish or wedding-package photos to this wedding chef menu with verified catalog matches and optimized WebP assets. Use for this repository's menu photo imports, not general image editing.
---

# Wedding menu images

Use this workflow when adding the owner's photos to the React menu. Read `spec.md` image rules, `brain/OWNER_IMAGE_GUIDE.md`, and `menus/image_match_review.md` when working with the current `menus/` photos.

1. Match each source image to one exact `Dish.id` in `src/data/dishes.ts` or `WeddingPackage.id` in `src/data/packages.ts`. Inspect the photo and name together. Use confirmed or visually clear matches; leave ambiguous photos as placeholders until the owner identifies them. Do not infer an entire package from a single dish photo.
2. Preserve the original `menus/IMG_*.PNG` files. For each accepted match, run the existing optimizer: `npm run optimize:dish-image -- <source-image> <dish-id|pkg-id>`. It writes 480×360 and 960×720 genuine WebP variants under `public/images/dishes/` or `public/images/packages/`. Inspect both generated crops; choose another source or prepare an adjusted copy if the 4:3 center crop hides the food. Never rename a JPEG/PNG extension to `.webp`.
3. Set `photoSource: 'unique'` on the matching catalog record. Keep IDs, names, categories, package contents, publication state, and unrelated UI unchanged. Retain `fallback.webp` for records without a reliable photo.
4. Run `npm run verify:images`, `npm run typecheck`, `npm test`, and `npm run build`. Verify the relevant card and detail dialog render the right image on a narrow phone and desktop, including the `/wedding_chef_menu/` base path when checking the deployed build. The image verifier enforces file type, dimensions, size budgets, distinct assets, and no orphan production images.
5. Follow `AGENTS.md`: coordinator assigns, developer implements, reviewer checks, and review findings are resolved before closing the task. Stage only intended catalog, test, documentation, and generated WebP files; keep untracked owner originals and unrelated files out of the commit. The owner's standing instruction authorizes committing and pushing completed reviewed work. A push to `main` starts GitHub Pages deployment; verify the workflow and live site after pushing. Follow any later user instruction that narrows or pauses publishing.
