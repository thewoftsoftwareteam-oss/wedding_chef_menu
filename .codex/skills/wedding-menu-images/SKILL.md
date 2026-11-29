---
name: wedding-menu-images
description: Add owner-supplied dish or wedding-package photos to this wedding chef menu with verified catalog matches and optimized WebP assets. Use for this repository's menu photo imports, not general image editing.
---

# Wedding menu images

Use this workflow when adding the owner's photos to the React menu. Read `spec.md` image rules, `brain/OWNER_IMAGE_GUIDE.md`, and `menus/image_match_review.md` when working with the current `menus/` photos.

1. Match each source image to one exact `Dish.id` in `src/data/dishes.ts` or `WeddingPackage.id` in `src/data/packages.ts`. Inspect the photo and name together. Use confirmed or visually clear matches; leave ambiguous photos as placeholders until the owner identifies them. Do not infer an entire package from a single dish photo.
2. Preserve the original `menus/IMG_*.PNG` (and `menus/*/*`) files. For batches, preview with `npm run import:dishes -- --dir <folder> --dry-run` (or `--manifest <json>`) and `--contact-sheet <temp-path-outside-public>`, then apply with `--apply --update-data` (adding `--crop x,y,w,h` per item when framing needs adjustment); for single items, run `npm run optimize:dish-image -- [--crop x,y,w,h] <source-image> <dish-id|pkg-id>`. Both write 480×360 and 960×720 genuine WebP variants under `public/images/dishes/` or `public/images/packages/`. Inspect generated crops or the contact sheet via `read_file`, then delete temporary contact sheets before staging. Never rename a JPEG/PNG extension to `.webp`.
3. Set `photoSource: 'unique'` on the matching catalog record (automated for `dishes.ts` when `--update-data` is used). Keep IDs, names, categories, package contents, publication state, and unrelated UI unchanged unless adding confirmed new dishes. Retain `fallback.webp` for records without a reliable photo.
4. Run `npm run check:git-images`, `npm run verify:images`, `npm run typecheck`, `npm test`, `npm run build`, and `git diff --check`. The verifier and git guard enforce WebP validity, dimensions, size budgets, distinct assets, zero orphan production images, and zero tracked/staged source images.
5. Routine photo/data-only imports may use the **Fast-Track Content Rule** in `brain/RULES.md` (direct main-session execution, skipping headless Chrome UI re-runs when UI/CSS is untouched); any code, UI, CSS, test, script, config, or rule change requires the full `AGENTS.md` `coordinator` → `developer` → `reviewer` loop. Stage only intended catalog, optional `brain/NOW.md`, and generated `.webp` files under `public/images/` — never `git add -f` owner originals or `menus/` images (`brain/RULES.md`), then commit, push `main` (unless publishing is paused), and verify GitHub Pages + live HTTP 200 assets.
