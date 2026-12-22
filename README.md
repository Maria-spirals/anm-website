# ANM website

Website of the Aleksandro-Nevskaya Manufaktura business centres, in Russian and English.
Astro, static output. File rules: [AGENTS.md](AGENTS.md). Project guide: [CLAUDE.md](CLAUDE.md).

```bash
pnpm install
pnpm dev                          # http://localhost:4321
pnpm build && pnpm check:media    # must pass before every commit
pnpm add-photo <name> <source>    # add or replace a photo
```

Git holds only the files the site uses. Raw photos and video masters live in the
gitignored `originals/` folder, which needs its own backup.
