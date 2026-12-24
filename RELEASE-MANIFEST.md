# OzvyxScript 1.1.0 — Review Build Manifest

**Package:** `ozvyxscript`  
**Candidate version:** `1.1.0`  
**Build date:** 2026-12-24  
**Status:** source archive for owner review; not published to GitHub Releases or npm.

## Source baseline

- Repository: https://github.com/mixailneAI/OzvyxScript
- Base branch: `main`
- Base commit: `c411bb91a39c31427f93e5a72a01d622e7c29191`
- Base tag: `v1.0.0`
- Base package version: `1.0.0`
- Source archive supplied for this work: `OzvyxScript.tar.gz`
- SHA-256 of supplied source archive: `b181fb9f3e111d12b6a8b9aadfb4451929cc0d3f37d3d2e0e0e0bbd3687b5fb5`

The local source tree was checked against the embedded Git metadata: `HEAD` resolves to the same commit as tag `v1.0.0`, and the local Git history contains 37 commits. The candidate was prepared from this supplied tree, not from a guessed replacement snapshot.

## Candidate scope

The 1.1.0 review candidate adds a synchronous Host Extension API, buffered stdin, opt-in strict numeric string conversion, bounded ranges and call depth, cyclic JSON detection, date-format improvements, line-ending normalization, native path helpers, CLI argument forwarding, source-excerpt diagnostics, a browser Canvas 2D game host, a Breakout demonstration, VS Code TextMate syntax support and updated bilingual documentation.

The repository also contains separate contributor policies: Code of Conduct, Security Policy, Support Policy and Governance. The README uses live GitHub badges for the workflow, published release, license, stars and forks. No avatar, logo or generated project identity artwork is included; the project owner will provide the final visual identity.

## Local build environment

- Node.js `22.16.0`
- npm `10.9.2`
- Python `3.13.5`
- Mistune `3.2.1` (documentation build only)
- Runtime dependencies: none
- Declared Node.js engine: `>=20`

## Local verification results

| Check | Result |
|---|---:|
| `npm ci` | PASS; 0 vulnerabilities reported by npm audit |
| `npm run check` | PASS; 21 JavaScript files, 55 Markdown files and local-link/release metadata checks |
| `npm run test:cases` | PASS; 23/23 |
| `npm run test:interpreter` | PASS; 68 assertions |
| `npm run test:release` | PASS; 42 assertions |
| `npm run test:features` | PASS; 79 assertions |
| `npm run test:examples` | PASS; 8/8 |
| `npm test` | PASS; all suites above |
| `npm run site:build` | PASS; 50 HTML pages, search index and sitemap generated |
| `npm run site:check` | PASS; generated site is up to date |
| `npm pack --dry-run` | PASS; 139 package files, 652 kB packed / 2.6 MB unpacked |
| Clean consumer install from packed tarball | PASS; root ESM API, `./ozvyx-game` subpath, host module registration, CLI version |

The standalone Breakout `.ozvx` program is also exercised through the real Interpreter and OzvyxGame host adapter by the feature regression suite.

## Verification boundaries

- Only Node.js 22.16.0 was available locally. Node.js 20 and 24 were not run in this environment.
- Termux/Android, Windows and macOS were not available for local verification.
- Browser navigation to local development URLs was blocked by the build environment. The game host and game logic were integration-tested, but visual browser acceptance on real hardware remains for owner review. No synthetic gameplay screenshot is included.
- GitHub Actions was not run for this local candidate. The workflow is configured for Node.js 20/22/24 and push/pull-request events; only an actual remote run can establish remote CI status.
- The runtime is not a sandbox. Host extensions and standard modules execute with the permissions of the hosting process.

## Compatibility and security

This is an intended MINOR candidate, not an authorized public release. The owner should review the protective defaults for `list.range()` and recursion depth, the empty Record literal form, stdin behavior and the new host extension contract. `BREAKING-CHANGES.md` describes behavior additions and preserved defaults.

The interpreter is not a security sandbox. See `SECURITY.md` before executing third-party source or exposing host capabilities.

## Publication state

No remote push, GitHub commit, tag, Release, npm publication or repository settings change was performed. The archive retains the source repository's original Git metadata at the 1.0.0 baseline so the owner can inspect the working-tree changes locally. Publication remains the project owner's decision.
