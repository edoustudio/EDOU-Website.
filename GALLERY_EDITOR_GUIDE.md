# EDOU / Gallery 002 — Editing guide

This update adds a paged photograph gallery and a visual editor preview without changing the EDOU SVG logo, idle animation, scrolling section headings, or Atlas entry navigation.

## In Decap CMS

1. Open `https://edoustudio.com/@dmjn/` and sign in.
2. Choose **Projects & Objects → Atlas Project Catalog**.
3. Expand a project, then **Gallery images — one image per page**.
4. For each image, select **Photograph** and optionally set its accessible **Description**.
5. Choose **Display in the website gallery**:
   - **Fit entire image** (default): shows all of your artwork, with neutral margins as needed.
   - **Crop to fill the frame**: fills the rectangular viewing frame and crops edges.
   - If cropping, select **Crop alignment** (center/top/bottom/left/right).
6. Drag the repeated image records up or down to change the gallery order. **The first image is the cover (page 1).**
7. Use the **Gallery Preview** pane to choose a project and check how each page will look before publishing. New uploaded files should preview using Decap's asset proxy.
8. Click **Publish**. After Cloudflare Pages deploys the update, refresh EDOU if your existing tab shows old data.

## Visitor gallery

- Displays **one image per page**, with previous/next arrows, an image count and thumbnails.
- **Click the main image** to view the whole image in a full-screen overlay, even when the gallery frame is cropped.
- Use keyboard **Left/Right** arrows to change images, **Escape** to close the full-screen image.
- Below the gallery, the existing **Previous Project / Next Project** navigation still changes projects.
- Existing plain-string `images` entries are also accepted by the visitor script for backward compatibility.

## Maintenance notes

Files used by this change:
- `gallery.js` and `gallery.css` — visitor-facing gallery.
- `@dmjn/preview.js` and `@dmjn/preview.css` — CMS editor preview.
- `@dmjn/config.yml` — per-image fields.
- `data/projects.json` — migrated image records.
- `index.html`, `script.js` — minimal integration.

No automatic video uploads in this phase. Video / process archive remains a future feature.

## Testing / rollback

Review the code and preview before merging. Branch: `feature/gallery-pages-and-editor-preview-2026-12`.

Test the Kintsugi gallery (three images), image-fit selection, preview, publication, mobile layout and lightbox.
To roll back, revert the merged change in GitHub. Existing uploaded image files remain in `images/uploads` and should not be deleted.
