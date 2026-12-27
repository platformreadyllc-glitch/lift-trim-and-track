# Lift Trim and Track

PWA that trims lifting videos on the phone. Read `docs/PROJECT_BRIEF.md` for
scope and `docs/adr/` before changing an architectural decision.

## Commands

- `pnpm check`: lint, typecheck, unit tests, build. Run before every commit.
- `pnpm test:e2e`: Playwright tests in emulated Android Chrome.
- `pnpm format`: apply formatting and safe lint fixes.

## Architecture

- `src/core`: detection, trim points, file names, bitrate. Pure functions, no
  browser APIs or UI imports. Biome and `tsconfig.core.json` enforce this.
- `src/media`: classes that read, export and share video, behind small interfaces.
- `src/app`: batch workflow connecting core and media.
- `src/ui`: React components.

Create a folder when its first real code arrives.

## Rules

- Write core code test-first, one behaviour at a time.
- Use a class only for state or a swappable part; otherwise write a function.
- Times are in seconds. Use real frame timestamps; phone video has a variable
  frame rate, so never derive time from a frame index and an assumed fps.
- Never commit real lifting footage; this repo is public. It belongs in the
  git-ignored `local-videos/`. Committed fixtures must be generated.
- Never modify or delete the user's original videos.
- Use conventional commit messages. Do not credit Claude in commits or
  pull requests.
