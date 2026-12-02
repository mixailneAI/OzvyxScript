# Source Evidence Index — OzvyxScript archive

**Archive SHA-256:** `d9a03fe6b7cc11ce178ec490c543c2c0e6c1475f6b125c5ab5b90e6031d7e13a`

This index maps specification statements to the supplied source archive. Paths are relative to `OzvyxScript-v1.0.0/`.

| Topic | Primary evidence | What it establishes |
|---|---|---|
| Package version, ESM, exports, Node engine, scripts | `package.json` | package metadata, public root entry, CLI bin, Node `>=20`, build is check alias |
| Keywords, identifiers, numbers, strings, comments, operators, token shape | `compiler/lexer.mjs` | actual lexical rules and token metadata |
| Grammar, statement forms, precedence, patterns, declarations | `compiler/parser.mjs` | constructs accepted by Parser and AST node shapes |
| Scope, declarations, closures, loops, modules, runtime semantics | `compiler/interpreter.mjs` | actual execution behavior |
| Record types, Choice constructors, pattern matcher | `compiler/interpreter.mjs` (`execRecord`, `execChoice`, `evalRecordLiteral`, `matchPattern`) | declared type checks and matching behavior |
| Error representation | `compiler/errors.mjs` | `OzvyxError`, format, line/file/callStack |
| Global built-ins | `compiler/builtins.mjs` | global function implementations and conversion behavior |
| Callable arities | `compiler/callables.mjs` | min/max argument metadata |
| Standard library | `compiler/stdlib.mjs` | module functions and Node.js side effects |
| Public JS API | `compiler/index.mjs` | `run`, `check`, exported classes |
| CLI | `dist/cli.js` | commands, path handling, exit behavior |
| Normative existing prose syntax reference | `English-Docs/07-syntax-reference.md`; mirrored `Russian-Docs/07-syntax-reference.md` | existing documented syntax contract (subject to code comparison) |
| Standard library prose | `English-Docs/08-standard-library.md`; `Russian-Docs/08-standard-library.md` | documented API descriptions |
| Runtime errors and limitations | `English-Docs/09-errors.md` | documented runtime error behavior and omissions |
| Architecture notes | `English-Docs/10-architecture.md` | implementation description and known boundaries |
| Embedding/security boundary | `English-Docs/11-extending.md` | host API usage and explicit no-sandbox warning |
| Compatibility prose | `English-Docs/14-migration.md`; `Russian-Docs/14-migration.md` | current migration/1.x compatibility statements |
| Language fixture runner | `tests/run-tests.mjs` | `.expected` / `.error` behavior and exact case accounting |
| Runtime assertions | `tests/interpreter.test.mjs` | runtime regression assertion suite |
| Example runner | `tests/run-examples.mjs` | execution of `.ozvx` examples |
| Existing examples | `examples/*.ozvx` | real program samples and supported idioms |

## Confirmed rerun

Command: `npm test`  
Environment: Node.js `22.16.0`, npm `10.9.2`  
Result: project check PASS; 23/23 language fixtures PASS; 68 runtime assertions PASS; 7/7 examples PASS.

## Not inspected as authoritative release state

The archive does not contain `.git` metadata, so it cannot establish GitHub branch/tag/release status or the exact commit corresponding to GitHub's Beta label. `package.json` in the archive says `1.0.0`; this is distinct from the owner-reported GitHub prerelease label.


## Release delta

The working Release tree is derived from the exact Beta archive SHA-256 above. The following modified files implement the accepted Release decisions:

- `compiler/interpreter.mjs` — same-scope declaration checks, Choice namespace descriptors, qualified pattern matching.
- `compiler/lexer.mjs` — strict unknown/truncated escapes and token UTF-16 location metadata.
- `compiler/parser.mjs` — qualified Choice patterns and token-position syntax diagnostics.
- `compiler/errors.mjs` — column/start/end source location properties and formatted columns.
- `compiler/builtins.mjs` — Unicode code-point `len(Text)`.
- `compiler/stdlib.mjs` — Unicode code-point-safe `text.reverse`.
- `tests/release-regression.test.mjs` — Release-specific regression suite (42 assertions).
- `CHANGELOG.md`, `BREAKING-CHANGES.md`, `SECURITY.md`, `CONTRIBUTING.md` — release, migration, security, and contribution contracts.
- `scripts/check-project.mjs`, `.github/workflows/ci.yml`, `.github/ISSUE_TEMPLATE/` — project validation, Node.js 20/22/24 CI matrix, and issue intake templates.
- `spec/` and `architecture/RELEASE-DECISIONS-1.0.0*` — normative bilingual specification and accepted architecture decisions.

The Beta archive remains unchanged. Release tests were run locally on Node.js 22.16.0 / npm 10.9.2. No claim is made that GitHub-hosted matrix jobs or npm publication have occurred.


## Release verification

On the Release tree, `npm test` passed locally on Node.js 22.16.0 / npm 10.9.2:

- Project check: 14 JavaScript files, 42 Markdown files, local links, release metadata.
- Language fixtures: 23/23.
- Legacy interpreter assertions: 68.
- Release regression assertions: 42.
- Examples: 7/7.
- npm tarball: `ozvyxscript-1.0.0.tgz` built; a clean temporary consumer installed it and passed ESM imports, `run`, `check`, `Interpreter`, `Lexer`, `Parser`, and CLI `run`/`check`/`--version` smoke tests.

The CI workflow is configured for Node.js 20/22/24, but only Node.js 22.16.0 was executed in this environment. Fuzzing, security penetration testing, comparative benchmarks, Windows/macOS tests, mobile/embedded support, npm publication, and GitHub publication are not claimed.
