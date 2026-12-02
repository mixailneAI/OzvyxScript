# Changelog

All notable changes to OzvyxScript are documented here. This project follows Semantic Versioning; see [the compatibility policy](architecture/COMPATIBILITY-STRATEGY-1.0.0-RU.md).

## [1.0.0] — 2026-12-02

### Stable release

- Frozen the implemented language contract in Russian and English specifications.
- Reject same-scope redeclarations of `let`, `const`, `fn`, `record`, and `choice`; preserve shadowing in child scopes.
- Added Choice namespace access through `ChoiceName.Variant`; retained unqualified aliases only when unambiguous and made unqualified pattern matching validate the alias's Choice type.
- Reject unknown and unfinished string escapes instead of silently discarding backslashes.
- Make `len(Text)` and `text.reverse(Text)` operate on Unicode code points; document that `text.find` returns UTF-16 code-unit offsets.
- Add token `column`, `start`, and `end` source positions and include columns in parser syntax diagnostics.
- Preserve the AST Interpreter and JavaScript embedding API; no Bytecode VM, JIT, sandbox, native FFI, or async runtime is claimed.
- Add Release regression coverage, a Node.js CI workflow, security guidance, contribution instructions, and issue templates.
- Add Beta-to-Release migration notes and explicit compatibility policy.
- Replace the documentation landing page with a responsive bilingual reader that provides full-text search, per-page navigation, an automatic table of contents, language switching, light/dark themes, reading progress, print support, and one-click code copying.
- Generate 43 static documentation HTML pages from the Markdown sources; keep every original Markdown file available for download and offline use.
- Add a build-time-only pinned Markdown renderer, a deterministic site check, GitHub Actions validation, a sitemap, robots.txt, and a branded 404 page. The website has no browser CDN dependency and the language runtime gains no external dependency.

### Compatibility notes

The intentional behavior changes are listed in [`BREAKING-CHANGES.md`](BREAKING-CHANGES.md). No Beta compatibility mode is shipped.

### Verification

The Release tree was verified locally with Node.js 22.16.0 and npm 10.9.2. Run `npm test` for the reproducible test suite. The Node.js 20/22/24 CI matrix is configured but must be executed by GitHub Actions before claiming cross-version CI verification.

## [1.0.0-beta] — source baseline

The Beta baseline is preserved separately and identified by the SHA-256 digest documented in `architecture/REGRESSION-BASELINE-1.0.0-RU.md`.
