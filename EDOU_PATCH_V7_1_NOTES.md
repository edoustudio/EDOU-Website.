# EDOU / Gallery Studio V7.1 patch

**Type:** Patch to approved V7 gallery release.  
**Scope:** Unified back-of-house editor, scroll fix, browser history, and preservation of Atlas positioning controls.

## What changes

- **One inline Content Studio** inside `/@dmjn/` → **Projects & Objects → Atlas Project Catalog**. Project picker, text fields, image grid, cropping, rearrange, gallery pages and visual visitor preview are together in one editing workspace. It no longer opens a separate photo-editor page or full-screen linked editor.
- **Decap catalog form simplified.** The old `Gallery images — one image per page` field and separate `Adaptive Gallery Studio` field are no longer in the editing form. Existing image files and both the `images` and `gallery_pages` data structures remain in GitHub.
- **Project editing preserved:** title, description, category, year, project stage, notes, Etsy/shop link, availability, plus Atlas diagram and X/Y percentages. Existing slug and all other project metadata are retained by the save logic.
- **Scrollable preview:** the V8 layout fix gives the inner workspace its own scroll area, including the footer and page-navigation controls. Decap's redundant split preview is disabled for this catalog entry.
- **Browser Back/Forward:** home → Atlas → project → gallery pages create navigable history entries; browser Back reverses them and Forward restores them. Direct links to `#atlas/slug` or `#atlas/slug/page-2` are supported without creating a fake homepage. Leaving from the homepage follows normal browser history.

## Publishing steps

1. Merge PR after review and confirm the Cloudflare Pages deployment succeeds.
2. Open `https://edoustudio.com/@dmjn/`, authenticate through Cloudflare Access and GitHub.
3. Open **Projects & Objects → Atlas Project Catalog**. The integrated EDOU Content Studio should load.
4. Select **Kintsugi D.** Edit a short description, then restore it; test the crop box, gallery page selector and re-arrange. Use the media picker to add an image (or test in a draft without publishing).
5. **Publish** from Decap when the content change is intentional. The editor's `EXPORT BACKUP` is optional; it does not publish.
6. Open EDOU's Atlas, test `Back` and `Forward` across the home view, Atlas, project and multiple gallery pages.
7. Test mobile/editor width and verify you can scroll the center preview to **END OF PROJECT / EDOU ARCHIVE**.

## Preservation and limits

No existing `data/projects.json` or image files were modified in this patch. The V7 visitor gallery is retained, with history support added. Wordmark geometry, idle animation, architecture interactions, section headings, and social links are unchanged. Cloudflare Access and the OAuth Worker are unchanged.

**Local checks:** JS syntax checks passed for the modified Content Studio app, Decap bridge, browser navigation implementation and gallery navigation. The V8 standalone scroll fix was previously previewed locally. **The authenticated Decap UI and full media publishing cannot be verified from this environment; test those after merging.** If the custom widget/media picker fails, revert the V7.1 patch merge on GitHub to restore the V7 CMS form and editor. No original photos are deleted.

Patch release maintains the user's future instruction: group all new changes and do not create subsequent PRs until **release final update** is explicitly requested again.
