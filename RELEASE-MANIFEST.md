# OzvyxScript 1.0.0 Release — Build Manifest

**Package:** `ozvyxscript`  
**Version:** `1.0.0`  
**Release tree status:** prepared and locally verified; not published to npm or GitHub by this build process.

## Source provenance

The Release tree was created from the user-provided Beta source archive:

- Archive: `OzvyxScript-v1.0.0-source.tar(1).gz`
- SHA-256: `d9a03fe6b7cc11ce178ec490c543c2c0e6c1475f6b125c5ab5b90e6031d7e13a`
- The original Beta archive was preserved unchanged.

## Local verification environment

- Node.js: `22.16.0`
- npm: `10.9.2`
- Runtime dependencies: none
- Declared engine: Node.js `>=20`

## Verification results

`npm test` completed successfully in the Release tree:

| Check | Result |
|---|---:|
| Project integrity, JS syntax, Markdown/HTML links, package metadata | PASS — 15 JavaScript files, 43 Markdown files |
| Existing language fixtures | 23/23 |
| Existing interpreter regression assertions | 68 |
| New Release regression assertions | 42 |
| Runnable examples | 7/7 |
| npm package tarball | PASS — 111 files, including rendered HTML, original Markdown and site assets |
| Clean npm consumer installation | PASS — ESM exports and embedding smoke |
| Public ESM API and embedding smoke | PASS — `run`, `check`, `Interpreter`, `Lexer`, `Parser` |
| Installed CLI `--version`, `--help`, `check`, `run` | PASS — version, syntax check and hello example |
| Static documentation build | PASS — 43 HTML pages + full-text search index |
| `npm run site:check` | PASS |
| `npm pack --dry-run` | PASS |

## Documentation website

- The homepage and 43 rendered documentation pages are committed as static files for GitHub Pages.
- The 43 Markdown source documents remain in the repository and are linked from the rendered pages as direct downloads.
- Navigation, search, table of contents, code copying, theme switching, reading progress, and mobile navigation are implemented with local HTML/CSS/JavaScript. No browser CDN is required.
- The site renderer is build-time only (`mistune==3.2.1`) and is not a runtime dependency of `ozvyxscript`. `npm run site:check` verifies that generated pages match their Markdown sources. The static HTML pages and original Markdown files are both included in the npm tarball.

## CI and publication status

- `.github/workflows/ci.yml` defines Node.js 20/22/24 jobs. These remote GitHub Actions jobs were not executed in the local build environment.
- Only Node.js 22.16.0 was tested locally. Windows, macOS, Linux variants beyond this environment, Android, iOS, and embedded targets are not certified by this manifest.
- The runtime is not a security sandbox. Do not run untrusted programs in the same Node.js process with host capabilities enabled.
- Fuzzing, penetration testing, comparative performance benchmarks, and full coverage analysis remain outstanding.
- npm registry availability could not be queried from the build environment because registry DNS resolution failed. No npm or GitHub publication was performed.

## Release scope

This Release stabilizes the implemented AST Interpreter, CLI, JavaScript embedding API, documentation, and regression baseline. It does **not** claim a Bytecode VM, JIT, native backend, language-owned garbage collector, async runtime, universal FFI, package registry, Debugger, Profiler, or hardened sandbox.
