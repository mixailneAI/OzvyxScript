# Changelog


## Contents

- [1.0.0 — 2026-12-02](#100--2026-12-02)
- [0.x development history](#0x-development-history)
- [Compatibility policy for 1.x](#compatibility-policy-for-1x)
- [Release verification](#release-verification)

[Русская версия](../Russian-Docs/13-changelog.md) · [Project README](../README.md)

This file records user-visible changes. Dates use ISO format (`YYYY-MM-DD`). OzvyxScript follows [Semantic Versioning](https://semver.org/): MAJOR for incompatible language or API changes, MINOR for backward-compatible features, and PATCH for backward-compatible fixes.

## 1.0.0 — 2026-12-02

Stable Release build prepared from the GitHub Beta source. The archive does not claim that the package has been published to npm or that a GitHub Release has been created.

### Language and runtime

- Retained the Lexer, recursive-descent Parser, and AST Interpreter; the public execution architecture was not rewritten.
- Rejected same-scope redeclarations while preserving child-scope shadowing.
- Added qualified `ChoiceName.Variant` constructors and patterns; unqualified aliases remain when unambiguous.
- Unknown and unfinished string escapes now raise errors.
- `len(Text)` and `text.reverse` operate on Unicode code points; `text.find` retains UTF-16 offsets.
- Lexer tokens now include `column`, `start`, and `end`; parser diagnostics include token columns and UTF-16 source offsets.
- Kept the v1.0 grammar aligned with the published syntax reference; anonymous function expressions are not part of this release.
- Added strict argument-count validation for user functions, built-ins, standard-library functions, collection methods, and choice constructors.
- Accounted for positional default parameters and evaluate defaults in parameter order.
- Reject invalid calls before evaluating argument expressions.
- Improved runtime validation for record fields and choice payloads.
- Added source-aware errors and language-level function call stacks; wrapped host errors raised by standard-library callables.
- Improved module loading state cleanup, circular-import detection, and source attribution for functions defined in imported modules.
- Corrected nominal equality between choice values and made map storage safe for prototype-like keys.
- Added interpreter embedding helpers for source-text execution and host globals (`setVariable` / `getVariable`).

### Tooling and tests

- Published CLI commands `run` and `check`, plus `--version` and `--help`.
- Preserved the existing 23 language fixtures, 68 runtime assertions, and 7 examples; added a separate 42-assertion Release suite for redeclarations, Choice namespaces and typed pattern matching, escapes, Unicode, and source locations.
- Added runnable examples and a project verification command.
- Updated package metadata, CLI version reporting, and lockfile to `1.0.0`.

### Documentation and website

- Completed the 14-chapter Russian and English documentation sets.
- Reworked the English README and added a documentation landing page for GitHub Pages.
- Preserved `.nojekyll` and the MIT license.

## 0.x development history

The repository's 0.x documents were working notes and development milestones, not a sequence of published stable npm releases. Their planned milestones have been superseded by the completed 1.0.0 implementation. Use the current documentation set as the normative reference.

## Compatibility policy for 1.x

- Existing documented syntax and behavior must remain compatible within the 1.x line.
- New backward-compatible built-ins and standard-library functions may be added in MINOR releases.
- Bug fixes and diagnostic improvements may be released as PATCH versions.
- Breaking syntax, runtime, or public API changes require a new MAJOR version.
- Any grammar change must update `07-syntax-reference.md` and include lexer/parser regression tests.

## Release verification

The repository's release check is `npm test`. It runs project metadata and JavaScript syntax checks, language fixtures, interpreter regression tests, and all examples. `npm run build` is a verification alias; it does not create a transpiled distribution bundle.

## Related documentation

[Language overview](01-overview.md) · [Installation](02-installation.md) · [Migration](14-migration.md)

## 1.1.0 review candidate — 2026-12-23

This unreleased review candidate adds the host extension API, browser Canvas 2D OzvyxGame host and Breakout sample, `path`, CLI arguments through `env`, safer input buffering, JSON cycle detection, range and recursion guards, additional diagnostics, opt-in strict numeric conversions, VS Code syntax support and bilingual 1.1.0 delta specifications. It has not been published.
