# Changelog


## Contents

- [1.0.0 — 2026-11-30](#100--2026-11-30)
- [0.x development history](#0x-development-history)
- [Compatibility policy for 1.x](#compatibility-policy-for-1x)
- [Release verification](#release-verification)

[Русская версия](../Russian-Docs/13-changelog.md) · [Project README](../README.md)

This file records user-visible changes. Dates use ISO format (`YYYY-MM-DD`). OzvyxScript follows [Semantic Versioning](https://semver.org/): MAJOR for incompatible language or API changes, MINOR for backward-compatible features, and PATCH for backward-compatible fixes.

## 1.0.0 — 2026-11-30

First stable release.

### Language and runtime

- Stabilized the lexer, recursive-descent parser, and AST interpreter.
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
- Added regression coverage for arity, defaults, call stacks, module failures, runtime types, collection boundaries, and embedding behavior.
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
