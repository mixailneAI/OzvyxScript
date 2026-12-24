# Changelog

All notable changes are recorded here. This file describes the source review candidate and does not announce a published release.

## [1.1.0] — review candidate, 2026-12-24

### Added
- Host Extension API: `Interpreter.registerModule()` and `hostBuiltin()` for trusted host modules.
- `OzvyxGame`, a separate browser Canvas 2D host with a requestAnimationFrame loop, delta time, named callbacks, scene switching, canvas shapes/text/images, keyboard/pointer input, AABB helper, camera offset and Web Audio tones.
- A playable Breakout example written in `.ozvx`, including menu/play/win/loss scenes, paddle and ball movement, collision handling, score and lives.
- Standard `path` module with platform-native path operations.
- CLI argument forwarding after `--`, exposed through `env.args` and `env.arg()`.
- Buffered multi-call stdin input, source-line runtime diagnostics, configurable interpreter call-depth and range-item limits.
- Cycle detection for JSON serialization and improved date formatting and line-ending normalization.
- An opt-in strict flag for numeric string conversions, preserving 1.0.0 prefix parsing by default.
- Basic VS Code syntax support (TextMate grammar, comments, brackets and snippets; no LSP).
- Bilingual 1.1.0 language delta specifications, architecture notes and regression tests.
- Separate Code of Conduct, Governance, Support and Security policy documents; an updated contribution guide and pull-request template.
- A redesigned README with live GitHub CI, release, license, stars and forks badges; no generated avatar or logo artwork is included.

### Fixed
- `input()` no longer loses extra lines from a single stdin read, truncates long input at the fixed 4096-byte read chunk, or splits UTF-8 characters at a chunk boundary.
- `list.range()` detects non-progress caused by JavaScript Number precision and bounds memory growth.
- `json.stringify()` reports cyclic Ozvyx Lists/Maps as a language error rather than overflowing the JavaScript stack.
- `time.format()` replaces repeated tokens and validates invalid dates and unsupported token sequences.
- `io.read_lines()` normalizes LF, CRLF and CR.
- Empty Record declarations can now be instantiated with an empty literal.
- Recursive function calls stop at the configured maximum depth with an `OzvyxError`.

### Compatibility
- `int(value)` and `float(value)` preserve their 1.0.0 prefix-parsing behavior; pass `true` as the second argument for full-string validation.
- `input(prompt)` retains default trailing-whitespace trimming; pass `true` as the second argument to preserve whitespace.
- `io.read_lines(path)` retains its legacy terminal-empty-line shape; pass `true` as the second argument to remove the terminal empty element.
- Existing `.ozvx` syntax and old CLI commands remain supported.
- `list.range()` is now capped at 1,000,000 items by default, and interpreter call depth at 256. Both limits are configurable through JavaScript `Interpreter` options; review these defaults before a stable release.

### Not included
Static typing, a semantic analyzer, bytecode/JIT, async language semantics, sandboxing, a native desktop game renderer, full physics, LSP and a package registry are not part of this candidate.

## [1.0.0] — 2026-12-02

- First public release of the lexer, recursive-descent parser, AST interpreter, standard library, CLI, regression suite and bilingual documentation site.
