# Contributing to OzvyxScript

Thank you for taking the time to improve OzvyxScript. The language specification and tests define the accepted behavior; implementation changes must follow both.

## Development requirements

- Node.js 20 or newer.
- npm.
- No third-party runtime dependencies are required.

## Before submitting a change

```bash
npm ci
npm test
```

For focused work, run the relevant suite as well:

```bash
npm run check
npm run test:cases
npm run test:interpreter
npm run test:release
npm run test:examples
```

## Language and runtime changes

1. Read the normative files in `spec/` and the accepted decisions in `architecture/RELEASE-DECISIONS-1.0.0.md`.
2. Add a failing regression test before fixing a defect.
3. Do not delete, skip, or weaken an existing test to obtain a passing result.
4. Update Russian and English documentation together.
5. Preserve the public `run`, `check`, `Lexer`, `Parser`, and `Interpreter` exports unless a separately reviewed compatibility decision allows an addition/removal.
6. Do not describe `check()` as semantic/type checking or the runtime as a sandbox.
7. Avoid introducing dependencies without explaining maintenance, security, and platform impact.
8. Include exact commands and actual outputs in the pull request description.

## Pull requests

Keep each change focused. Explain the problem, implementation, compatibility impact, regression coverage, and remaining limitations. Do not combine an unrelated architecture rewrite with a bug fix.
