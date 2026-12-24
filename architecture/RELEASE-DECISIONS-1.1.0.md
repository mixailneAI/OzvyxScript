# OzvyxScript 1.1.0 — release decisions

**Status:** review candidate; owner approval required before publication.

## Implementation baseline

- Base commit: `c411bb91a39c31427f93e5a72a01d622e7c29191` (`main`, 2026-12-02).
- Version: `1.1.0` in the candidate package manifest only.
- Language remains a dynamic AST interpreter on Node.js.
- `check()` remains lexing + parsing only; there is no semantic/type analyzer.

## Decisions

1. Keep `int` / `float` legacy parsing by default; add opt-in strict conversion through a Boolean second argument.
2. Keep default `input(prompt)` trailing-space trim; add `input(prompt, true)` to preserve whitespace. Use per-Interpreter buffered stdin.
3. Normalize line endings in `io.read_lines`; keep its 1.0.0 result shape by default and add explicit final-empty removal as second argument.
4. Add a 1,000,000 item default `list.range` output cap and detect stalled floating-point progress. The cap is configurable through `Interpreter.maxRangeItems`.
5. Add a 256 default call-depth limit configurable through `Interpreter.maxCallDepth` (1..512).
6. Add empty Record literal support so empty declaration and construction are consistent.
7. Introduce `path` backed by Node.js `path`; it follows the actual host OS rather than emulating other OS path syntax.
8. Add CLI arguments only after `--`, exposed as `env.args` and `env.arg()`.
9. Add a host module registration API; do not mutate parser grammar for platform capabilities.
10. OzvyxGame is browser Canvas 2D only. Its callbacks are synchronous and its rendering/input/assets/audio are JavaScript host code.
11. VS Code support is TextMate syntax highlighting/snippets only; no LSP.
12. Keep generated HTML derived from Markdown via `scripts/build-site.py`.

## Required owner decisions

- Approve or change the default `maxRangeItems` and `maxCallDepth` before stable publication.
- Decide whether `input()` should eventually default to whitespace preservation (this candidate intentionally keeps legacy trimming).
- Review browser support and game API shape on target devices.
- Confirm `hostBuiltin` / `registerModule` should be considered public semver API.
- Decide whether the tagged runtime Map contract needs a versioned external ABI or should remain explicitly unstable.
