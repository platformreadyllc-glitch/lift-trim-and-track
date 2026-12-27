# Lift Trim and Track

A phone app that trims lifting videos down to the working set, ready to send to
a coach. Bar velocity tracking is planned for v2. Videos are processed on the
phone and never uploaded.

**Status:** early development. Trimming does not work yet.

## Development

Requires Node 26 and pnpm.

```sh
pnpm install
pnpm dev         # start the app locally
pnpm check       # lint, typecheck, unit tests, build
pnpm exec playwright install chromium   # once, before the first browser test
pnpm test:e2e    # browser tests
```

See the [project brief](docs/PROJECT_BRIEF.md) for scope and milestones, and
[docs/adr](docs/adr) for the reasoning behind the main decisions.

## License

[MIT](LICENSE)
