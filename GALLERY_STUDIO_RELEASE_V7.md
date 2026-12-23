# EDOU / Adaptive Gallery Studio — V7 release

This release integrates the approved **V7 back-of-house gallery prototype** into Decap CMS and the public EDOU Atlas.

## Publishing workflow

1. Sign in at `https://edoustudio.com/@dmjn/`.
2. Open **Projects & Objects → Atlas Project Catalog**, and expand the relevant project.
3. Under **Adaptive Gallery Studio — pages, grids and dynamic crops**, select **Open Visual Gallery Editor**.
4. Choose **+ UPLOAD** to open Decap's media library, select or upload photographs, and arrange them on the page. Use **Add Page** for multiple pages.
5. Reposition, resize, re-arrange and align frames; tick **Allow proportional resizing** to permit size changes during re-arrangement.
6. Click **Crop Photo** for drag-edge and corner cropping, **Ctrl/Command-drag** to scale the crop proportionally, or use 1:1, 4:3, 16:9, 9:16 Tall or custom 1–10 ratio.
7. Use desktop/mobile Preview and Undo/Redo. Close the studio to return to Decap.
8. Decap holds the edits as an unpublished **draft**. Select **Publish** in Decap to save changes to GitHub and trigger a Cloudflare Pages deployment.

## Public gallery

The website displays **multiple images per grid page** using the saved 12-column coordinates, spacing and per-photo crop rectangles. Visitors move between pages or click any image to open its full, uncropped original. Mobile layout stacks image frames. Existing projects without `gallery_pages` fall back to their legacy `images` arrays.

## Preservation

- All three Kintsugi images and their original paths are preserved and migrated into one 3-image editorial page. Original `images` lists are retained; no source files are deleted.
- Existing EDOU logo, idle animation, Atlas navigation, section-heading animation, portfolio and social links are unchanged.
- Cloudflare Access and the GitHub OAuth Worker remain unchanged.
- The older Decap image list is retained as a compatibility/backup field. Prefer **+ UPLOAD inside Gallery Studio** to add new gallery photographs; photos added only to the old list will not appear in `gallery_pages` until selected and placed in the studio.
- This release intentionally does **not** include browser Back/Forward history changes, interactive Projects & Objects rows, video uploads, or direct ecommerce.

## Files

New: `@dmjn/gallery-studio/`, `@dmjn/gallery-studio-bridge.js`, `gallery-layout.js`, `gallery-layout.css`.

Updated: `@dmjn/index.html`, `@dmjn/config.yml`, `@dmjn/preview.js`, `index.html`, `data/projects.json`.

## Testing and rollback

Local tests passed for desktop gallery composition, page switching, full-image overlay, exact square crop ratio, editor Re-arrange/Undo, JavaScript syntax, and a mocked Decap bridge (draft synchronization and media picker request). **The real Decap/GitHub media picker and publishing path still require a post-merge login test**, because they cannot be exercised with the private live session here.

To roll back, revert the release merge commit on GitHub. The original uploaded photos and legacy `images` data remain intact.
