# Rules for agents working in this repo

Read this before adding, replacing, renaming or removing any file.
The rest of the project (architecture, design system, SEO, data) is described in [CLAUDE.md](CLAUDE.md).

## The one idea

**Git holds only what the website uses, already optimised for the web. Everything else lives in `originals/`, which is gitignored.**

- This GitHub repo is public and everything in `public/` is published. Anything committed can be seen by anyone, and git keeps it forever, even after it is deleted.
- Every push to `main` republishes the site.

## Where a file goes

| File | Goes to |
|------|---------|
| Photo shown on a page | `public/images/photos/` through `pnpm add-photo` |
| Photo or floor plan of an office for rent | `public/images/offices/<office>/` through `pnpm add-photo --to` |
| Plan or drawing, territory map, tenant logo | `public/images/drawings/`, `map/`, `tenants/` through `pnpm add-photo --to` |
| Link-preview image (JPG) | `public/images/og/` through `pnpm add-photo --og` |
| Site logo | `public/images/logo-icon.svg` |
| Video and its poster | `public/video/` |
| Font (woff2) | `public/fonts/` |
| Office listings | `public/data/offices.json` |
| Raw photo, video master, PSD, PDF, presentation, archive, draft, old version | `originals/` |
| Screenshots and test output you make while working | outside the repo |
| Component, script or data file nothing uses any more | `originals/unused-code/` |

## Always

1. Every file in `public/` is used by a page. "Might be useful later" means `originals/`.
2. Images are WebP, videos H.264 MP4, icons SVG. Only `public/images/og/` holds JPG, because some messengers do not show WebP previews.
3. File names are English kebab-case that says what is in the picture: `fidel-meeting-room`. No spaces, Cyrillic, dates, `(1)`, `final`, `v2` or camera names.
4. Images enter `public/` only through `pnpm add-photo`. It resizes, converts, fixes phone rotation and removes GPS data. Never copy a raw file in, and never edit `src/data/media.json` by hand except to delete an entry.
5. Limits: 1 MB per image, 12 MB per video.
6. Encode from the original, never from a WebP or JPG that is already in `public/`: each re-encode loses quality.

## Never

- Never commit `originals/`, `dist/`, `node_modules/`, `.env` files or passwords, and never use `git add -f` to get around `.gitignore`.
- Never put confidential material (contracts, internal drawings, unapproved plans) in `public/` or in any committed file.
- Never delete anything from `originals/`. It is the only copy and has no backup in git. Ask the owner first.
- Never force-push or rewrite history that is already on GitHub.
- Never edit the `gh-pages` branch. GitHub Actions generates it.
- Never weaken `scripts/check-media.mjs` to make it pass. Fix the file it names.

## How to

### Add a photo to a page

```bash
pnpm add-photo fidel-roof "originals/new/IMG_1234.jpg"
```

Then show it with `<Img name="fidel-roof" alt="..." sizes="..." />` in both languages. Sources should be at least 1600px wide. HEIC files from an iPhone need converting first: `sips -s format jpeg IMG_1234.HEIC --out IMG_1234.jpg`.

### Replace a photo

Run the same command with the existing name. If `public/images/og/<name>.jpg` exists, add `--og` so the link preview changes too. Put the new source in `originals/`.

### Remove or rename a photo

1. Remove or change every use: `grep -rn "<name>" src public/data`.
2. Check that its source is in `originals/`. If it is not, move the WebP there instead of deleting it.
3. Delete `<name>.webp`, `<name>-sm.webp`, `og/<name>.jpg` if there is one, and its entry in `src/data/media.json`.
4. To rename, run `pnpm add-photo` with the new name, then do steps 1-3 for the old one.

### Add or change an office for rent

```bash
pnpm add-photo kitchen "originals/new/kitchen.jpg" --to offices/anm-602
pnpm add-photo floor-plan "originals/new/plan.png" --to offices/anm-602
```

List the printed paths in `photos` in `public/data/offices.json`. A file name containing `plan` is shown as the floor plan, so never use that word for an ordinary photo. When an office is let, set `"available": false` and keep its photos, so it can be listed again.

### Change the hero video

`anm-top-scrub.mp4` follows the scroll, so it needs a keyframe every 12 frames, no audio, 1920px, 24 fps. `anm-top-mobile.mp4` is a 1280px loop. Encode both from the master `originals/public/territory/ANM_Top.mp4`:

```bash
ffmpeg -i "originals/public/territory/ANM_Top.mp4" -an -vf "scale=1920:-2,fps=24,format=yuv420p" -c:v libx264 -preset slow -crf 26 -g 12 -keyint_min 12 -sc_threshold 0 -movflags +faststart public/video/anm-top-scrub.mp4
```

The current files are already well compressed: re-encoding them made them bigger. The current video was also colour-corrected, so a fresh encode from the master will look different.

## Before every commit

```bash
pnpm build && pnpm check:media    # must pass
git status                        # only files you meant to change
```

`check:media` fails on files that are unused, missing, too heavy, badly named, in the wrong format or not in `media.json`. GitHub runs it too and does not publish when it fails. It cannot judge looks, so also open the changed pages with `pnpm dev` at `http://localhost:4321/anm-website/`, in Russian and English, on desktop and phone width.

Commit when the work is done. Ask the owner before pushing, because a push publishes the site.

## When `originals/` is not there

It exists only on the owner's Mac, in the main project folder. A fresh clone, a git worktree or a cloud session does not have it. Then ask the owner for the source file, do not upscale or re-encode the WebP, and tell the owner about anything that should be moved into `originals/`.

What is inside: `public/` (the complete old media folder, with raw photos and the 8K video master), `unused-code/`, `exports/`, `screenshots/`, `logo/`. New sources go in `originals/new/`.
