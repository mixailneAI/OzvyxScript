# OzvyxScript

![Version](https://img.shields.io/badge/version-1.0.0%20Release-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933)

**OzvyxScript** is a compact, readable scripting language for automation, prototyping, and data processing. It is implemented in JavaScript, runs on Node.js, and can be embedded into JavaScript or TypeScript applications.

The language deliberately favors clear statements and small reusable functions over ceremony. Its syntax is intentionally moderate: scripts can grow into modules without requiring classes, decorators, or a large object-oriented framework.

## Highlights

- A complete lexer, parser, AST interpreter, and command-line interface.
- Variables, constants, functions, default parameters, conditionals, and loops.
- Lists and maps, shallowly immutable record fields, namespaced algebraic choices, and `switch` pattern matching.
- Module imports and explicit exports, with module caching and circular-import detection.
- `Maybe` and `Outcome` result values.
- Built-in functions and standard-library modules for math, text, lists, maps, files, JSON, time, and environment variables.
- Source-aware errors, token columns/offsets for syntax diagnostics, validated function arity, and readable call stacks.
- A JavaScript API for running source text, checking syntax, and embedding host values.

## 1.0.0 Release contract

The stable release rejects repeated declarations in the same scope while preserving shadowing in child scopes. `ChoiceName.Variant` is the canonical constructor form; the short `Variant` form remains available when its name is unambiguous. Unknown string escapes are errors. `len(text)` and `text.reverse(text)` operate on Unicode code points; `text.find` returns a JavaScript-compatible UTF-16 offset. Record fields cannot be rebound, but nested Lists and Maps remain mutable. See the [normative Russian specification](spec/OzvyxScript-Language-Specification-1.0.0-RU.md), [English specification](spec/OzvyxScript-Language-Specification-1.0.0-EN.md), and [release decisions](architecture/RELEASE-DECISIONS-1.0.0.md).

**Security boundary:** OzvyxScript 1.0.0 is not a sandbox. Its standard library can access the host filesystem and process environment. Run only trusted scripts, or isolate execution in a separately restricted process/container.

## Requirements

- Node.js 20 or newer.
- npm (included with Node.js).

The interpreter has no third-party runtime dependencies.

## Quick start

Clone the repository and run its checks:

```bash
git clone https://github.com/mixailneAI/OzvyxScript.git
cd OzvyxScript
npm install
npm run build
npm test
```

Create `hello.ozvx`:

```ozvx
let name = "OzvyxScript"

fn greet(person = "developer") {
  return "Hello, " + person + "! Welcome to " + name + "."
}

print(greet())
print(greet("Mikhail"))
```

Run it:

```bash
node dist/cli.js run hello.ozvx
```

Check syntax without executing the script:

```bash
node dist/cli.js check hello.ozvx
```

## A small language example

```ozvx
import list

fn is_even(value) {
  return value % 2 == 0
}

let numbers = list.range(1, 11)
let even_numbers = list.filter(numbers, is_even)
print(even_numbers)
```

Named functions are first-class values and can be passed to standard-library functions such as `list.map` and `list.filter`. Anonymous function expressions are not part of the v1.0 syntax.

## CLI reference

| Command | Purpose |
|---|---|
| `ozvyx --version` | Print the installed version. |
| `ozvyx --help` | Show command help. |
| `ozvyx run <file>` | Execute an `.ozvx` file. |
| `ozvyx check <file>` | Parse a file without executing it. |

Run the CLI from a repository checkout with `node dist/cli.js ...`. To expose the `ozvyx` command globally from a local checkout, run `npm link`. The CLI currently accepts one file path per `run` or `check` command; passing script arguments is not supported.

## Embed OzvyxScript in JavaScript

The package exports `run`, `check`, `Lexer`, `Parser`, and `Interpreter`:

```js
import { Interpreter, run, check } from "ozvyxscript";

check('print("syntax is valid")');

const result = run('let answer = 40 + 2\nanswer', {
  file: "embedded.ozvx"
});
console.log(result); // 42

const interpreter = new Interpreter({ file: "host.ozvx" });
interpreter.setVariable("hostName", "Node.js");
interpreter.run('print("Hello from " + hostName)');
```

`Interpreter.setVariable(name, value)` defines a global value for a host application. `getVariable(name)` reads a global value. Host values should use JavaScript primitives supported by the language (`string`, `number`, `boolean`, or `null`); `undefined` is rejected in favor of the explicit OzvyxScript value `null`.

The standard-library `io` and `env` modules perform real filesystem and process-environment operations. Do not run untrusted scripts with access to these modules. The interpreter is not a security sandbox; applications that execute user-authored scripts should expose only the capabilities they intend to allow.

## Release manifest

See [RELEASE-MANIFEST.md](RELEASE-MANIFEST.md) for provenance, verification results, and publication status.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for the Release history and compatibility notes in [BREAKING-CHANGES.md](BREAKING-CHANGES.md).

## Documentation

The full documentation set is available in both languages. Each language contains the same 14-document sequence.

### English

1. [Overview](English-Docs/01-overview.md)
2. [Installation and setup](English-Docs/02-installation.md)
3. [Quickstart](English-Docs/03-quickstart.md)
4. [Practical practices](English-Docs/04-practices.md)
5. [Language and syntax](English-Docs/05-language.md)
6. [CLI](English-Docs/06-cli.md)
7. [Syntax reference](English-Docs/07-syntax-reference.md)
8. [Standard library](English-Docs/08-standard-library.md)
9. [Errors](English-Docs/09-errors.md)
10. [Architecture](English-Docs/10-architecture.md)
11. [Extending and embedding](English-Docs/11-extending.md)
12. [FAQ](English-Docs/12-faq.md)
13. [Changelog](English-Docs/13-changelog.md)
14. [Migration guide](English-Docs/14-migration.md)

### Русский

1. [Обзор](Russian-Docs/01-overview.md)
2. [Установка и настройка](Russian-Docs/02-installation.md)
3. [Быстрый старт](Russian-Docs/03-quickstart.md)
4. [Практические приёмы](Russian-Docs/04-practices.md)
5. [Язык и синтаксис](Russian-Docs/05-language.md)
6. [CLI](Russian-Docs/06-cli.md)
7. [Справочник по синтаксису](Russian-Docs/07-syntax-reference.md)
8. [Стандартная библиотека](Russian-Docs/08-standard-library.md)
9. [Руководство по ошибкам](Russian-Docs/09-errors.md)
10. [Архитектура](Russian-Docs/10-architecture.md)
11. [Расширение и встраивание](Russian-Docs/11-extending.md)
12. [Частые вопросы](Russian-Docs/12-faq.md)
13. [История изменений](Russian-Docs/13-changelog.md)
14. [Руководство по миграции](Russian-Docs/14-migration.md)

The documentation website is published from the repository root through GitHub Pages: [Open the OzvyxScript documentation](https://mixailneai.github.io/OzvyxScript/). The site contains rendered, readable HTML pages with chapter navigation, a generated table of contents, full-text search, language switching, code-copy buttons, reading progress, and light/dark themes. The original Markdown files remain in the repository and each rendered chapter provides a direct Markdown download link.

The rendered pages are committed beside their source files (`.html` next to `.md`) so GitHub Pages can serve them without a runtime Markdown CDN or Jekyll dependency. To rebuild the site after editing documentation, install the build-only Python dependency and run:

```bash
python -m pip install -r requirements-site.txt
npm run site:build
npm run site:check
```

`mistune` is only used to generate static documentation HTML. It is not a dependency of the OzvyxScript runtime or npm package execution.

## Development and tests

```bash
npm run check          # Check JavaScript syntax and release metadata
npm run build          # Run the project checks (no transpilation step is required)
npm run test:cases     # Language-level fixtures
npm run test:interpreter # Existing runtime regression tests
npm run test:release # Release-specific regression tests
npm run test:examples  # Execute every example
npm test               # Run all checks and test suites
```

The test runner is independent of the current working directory. All test fixtures and examples are stored in the repository and are run with the Node.js built-in test utilities; no external test framework is required.

## Project layout

```text
OzvyxScript/
├── compiler/          # Lexer, parser, interpreter, errors, built-ins, standard library
├── dist/              # CLI entry point
├── examples/          # Runnable .ozvx examples
├── tests/             # Language fixtures and runtime regressions
├── spec/              # Normative RU/EN language specifications
├── architecture/      # Accepted decisions, compatibility, QA and audit records
├── scripts/           # Project verification and static-site build scripts
├── English-Docs/      # English documentation (14 chapters)
├── Russian-Docs/      # Russian documentation (14 chapters)
├── index.html         # GitHub Pages landing page and interactive documentation entry point
├── 404.html           # Branded not-found page
├── site/assets/       # Offline CSS, JavaScript reader and generated search index
├── requirements-site.txt # Build-only Markdown renderer dependency
├── sitemap.xml        # Search-engine sitemap for rendered pages
├── robots.txt         # Search-engine crawl policy
├── .nojekyll          # Serve repository files without Jekyll processing
├── package.json       # Package metadata and npm scripts
└── LICENSE            # MIT license
```

## Versioning

OzvyxScript follows Semantic Versioning. Version `1.0.0` freezes the language syntax described in the [syntax reference](English-Docs/07-syntax-reference.md). Compatible changes within the `1.x` line must preserve existing documented programs. Any future syntax-breaking change requires a new major version.

## License

OzvyxScript is released under the [MIT License](LICENSE).
