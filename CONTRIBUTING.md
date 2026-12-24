# Contributing to OzvyxScript

Thank you for considering a contribution. OzvyxScript is developed in the open, and reproducible technical work is valued over large unverified rewrites.

Before contributing, read the [Code of Conduct](CODE_OF_CONDUCT.md), [Governance](GOVERNANCE.md), [Security Policy](SECURITY.md) and the language specification in `spec/`.

## Development requirements

- Node.js 20 or newer.
- npm.
- Python 3.10+ and the pinned dependency in `requirements-site.txt` only when rebuilding the documentation website.
- No third-party runtime dependencies are required.

## Local verification

```bash
npm ci
npm test
npm run site:check
npm pack --dry-run
```

Focused checks are available:

```bash
npm run check
npm run test:cases
npm run test:interpreter
npm run test:release
npm run test:features
npm run test:examples
```

When Markdown is changed, rebuild and verify the generated website pages:

```bash
npm run site:build
npm run site:check
```

## Language and runtime changes

1. Read the relevant normative specification and accepted architecture decisions.
2. For a bug, add a focused regression test that fails before the fix.
3. Do not delete, skip or weaken an existing assertion to obtain a passing result.
4. Update Russian and English documentation together when public behavior changes.
5. Preserve existing public APIs and valid 1.0.0 programs unless a reviewed compatibility decision explicitly allows a change.
6. Keep `check()` described as syntax validation; do not present it as semantic or type checking.
7. Do not describe the runtime as a sandbox, memory-safe by language guarantee, JIT or native compiler.
8. Avoid new dependencies unless their maintenance, security and platform impact is justified.
9. Keep host extensions explicit about argument arity, value conversion, resource ownership and lifecycle.
10. Include commands actually executed and report any unavailable environments honestly.

## Documentation conventions

- Markdown is the source of truth; generated `.html` pages are build outputs.
- Use code examples that run against the current implementation.
- Mark future or incomplete capabilities as planned, not implemented.
- Keep links relative where possible and run `npm run check` after changing documents.

## Pull requests

Keep each pull request focused. Describe the problem, design, compatibility impact, tests and known limitations. Include a small reproducer for language/runtime changes. For security-sensitive changes, use the private reporting process in `SECURITY.md` rather than disclosing vulnerability details publicly.

A pull request is a proposal and may be revised or declined by the maintainer. Please do not include unrelated formatting changes or generated files unless the change requires the generated site to be updated.
