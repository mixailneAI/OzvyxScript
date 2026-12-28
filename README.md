<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.jpg">
  <source media="(prefers-color-scheme: light)" srcset="assets/logo-light.jpg">
  <img alt="OzvyxScript logo" src="assets/logo-light.jpg" width="480">
</picture>

# OzvyxScript

### A language for clear code, practical tools and creative projects.

**Readable by design. Embeddable by nature. Built to grow.**

<br>

[![CI](https://github.com/mixailneAI/OzvyxScript/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mixailneAI/OzvyxScript/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/mixailneAI/OzvyxScript?display_name=tag&label=latest%20release)](https://github.com/mixailneAI/OzvyxScript/releases)
[![License](https://img.shields.io/github/license/mixailneAI/OzvyxScript?label=license)](LICENSE)
[![Stars](https://img.shields.io/github/stars/mixailneAI/OzvyxScript?style=flat&label=stars)](https://github.com/mixailneAI/OzvyxScript/stargazers)
[![Forks](https://img.shields.io/github/forks/mixailneAI/OzvyxScript?style=flat&label=forks)](https://github.com/mixailneAI/OzvyxScript/network/members)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-brightgreen?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Next target](https://img.shields.io/badge/next%20target-1.2.0-7258e8)](CHANGELOG.md)

<br>

[Documentation](https://mixailneai.github.io/OzvyxScript/) · [English guide](https://mixailneai.github.io/OzvyxScript/English-Docs/01-overview.html) · [Русская документация](https://mixailneai.github.io/OzvyxScript/Russian-Docs/01-overview.html) · [Language specification](spec/README.md)

</div>

---

<h2 align="center">📖 What is OzvyxScript?</h2>

<div align="center">

OzvyxScript is an independent, dynamically evaluated programming language designed for readable programs that can start as small scripts and grow into reusable modules. The reference implementation is written in JavaScript and runs on Node.js. Its public API also allows trusted host applications to execute OzvyxScript source and expose selected host capabilities.

</div>

<br>

<div align="center">

The project focuses on a practical balance:

</div>

<div align="center">

- **A small, approachable language core** — familiar control flow, functions, collections and explicit modules.
- **A real interpreter** — a lexer, recursive-descent parser, AST and runtime with defined behavior.
- **Useful built-ins** — data processing, text, files, JSON, time, environment access and path operations.
- **An embeddable runtime** — use the interpreter from JavaScript and add trusted host modules.
- **Room to experiment** — the optional OzvyxGame browser host demonstrates how games can be scripted in `.ozvx`.

</div>

<br>

<div align="center">

OzvyxScript is not presented as a static language, native compiler, JIT, memory-safe runtime or security sandbox. Those capabilities are not part of the current implementation.

</div>

---

<h2 align="center">📊 At a glance</h2>

| Area | Current implementation |
|---|---|
| Execution model | Dynamically evaluated, interpreted AST |
| Source files | UTF-8 `.ozvx` |
| Runtime | Node.js 20+ |
| Package format | ECMAScript modules (ESM) |
| Dependencies | No third-party runtime dependencies |
| CLI | `run`, `check`, `--help`, `--version`, program arguments after `--` |
| Embedding | `run()`, `check()`, `Interpreter`, trusted host extensions |
| Game host | Optional browser Canvas 2D adapter |
| Editor support | VS Code TextMate syntax, comments and snippets; no LSP |
| License | MIT |

---

<h2 align="center">💻 Language overview</h2>

```ozvx
import list

fn is_even(value) {
  return value % 2 == 0
}

fn square(value) {
  return value * value
}

let numbers = list.range(1, 11)
let even_numbers = list.filter(numbers, is_even)
let squared = list.map(even_numbers, square)

print(squared)
```

<details>
<summary align="center"><b>🔽 Language syntax reference</b> (click to expand)</summary>

### Declarations

```ozvx
let x = 42          # mutable binding
const Y = 10        # immutable binding
```

`let` and `const` are lexically scoped and reject same-scope redeclaration.

### Functions

```ozvx
fn add(a, b = 1) {
  return a + b
}
```

- Named functions, default arguments, return values.
- Functions are first-class values (passable as arguments).
- Anonymous function expressions are not part of the current syntax.

### Control flow

```ozvx
if condition {
  # ...
} else {
  # ...
}

until done {
  # ...
}

for item in list {
  # ...
}

repeat 5 {
  # ...
}
```

`break`, `continue` and `switch` with pattern matching are supported.

### Collections and value types

- **Lists** — ordered sequences.
- **Maps** — key-value collections.
- **Records** — named fields.
- **Choices** — sum types.
- **Maybe** — `some(value)` / `none`.
- **Outcome** — `ok(value)` / `fail(error)`.

### Modules

```ozvx
import math
import list

export fn public_api() {
  # ...
}
```

Explicit imports and exports, module caching and cycle detection.

### Diagnostics

- Source-aware diagnostics with line/column information.
- Call-stack information.
- Checked callable arity.

</details>

---

<h2 align="center">📚 Standard library</h2>

| Module | Examples |
|---|---|
| `math` | `abs`, `sqrt`, `pow`, trigonometry, random values |
| `text` | casing, search, replace, split, join, Unicode-aware reverse |
| `list` | `range`, `map`, `filter`, `reduce`, sort and aggregate helpers |
| `map` | keys, values, lookup, merge and immutable-copy helpers |
| `io` | read, write, append, list lines, check existence and remove files |
| `json` | parse and stringify Ozvyx values, with cyclic-reference detection |
| `time` | current timestamp, blocking sleep and local-time formatting |
| `env` | process environment and CLI arguments |
| `path` | join, resolve, normalize, basename, dirname, extension and relative paths |

<div align="center">

Paths follow the host operating system's Node.js path rules. The runtime does not silently convert Windows paths into POSIX paths or vice versa.

</div>

<details>
<summary align="center"><b>🔽 Full standard library reference</b> (click to expand)</summary>

Full description of all modules and functions — in [Standard library](https://mixailneai.github.io/OzvyxScript/English-Docs/08-standard-library.html) / [Стандартная библиотека](https://mixailneai.github.io/OzvyxScript/Russian-Docs/08-standard-library.html).

Key behaviors:

- `json.parse` / `json.stringify` detect cyclic references and report an error.
- `time.sleep()` blocks the JavaScript thread (synchronous wait).
- `io` works with files via Node.js `fs` rules without hidden path conversions.
- `path` follows the host OS rules: Windows paths are not converted to POSIX and vice versa.

</details>

---

<h2 align="center">📘 Documentation</h2>

<div align="center">

The documentation is maintained in Russian and English. The language reference describes implemented behavior; roadmap ideas are not language guarantees.

</div>

| Русский | English |
|:--|:--|
| [Обзор](https://mixailneai.github.io/OzvyxScript/Russian-Docs/01-overview.html) | [Overview](https://mixailneai.github.io/OzvyxScript/English-Docs/01-overview.html) |
| [Установка](https://mixailneai.github.io/OzvyxScript/Russian-Docs/02-installation.html) | [Installation](https://mixailneai.github.io/OzvyxScript/English-Docs/02-installation.html) |
| [Быстрый старт](https://mixailneai.github.io/OzvyxScript/Russian-Docs/03-quickstart.html) | [Quickstart](https://mixailneai.github.io/OzvyxScript/English-Docs/03-quickstart.html) |
| [Язык и синтаксис](https://mixailneai.github.io/OzvyxScript/Russian-Docs/05-language.html) | [Language and syntax](https://mixailneai.github.io/OzvyxScript/English-Docs/05-language.html) |
| [CLI](https://mixailneai.github.io/OzvyxScript/Russian-Docs/06-cli.html) | [CLI](https://mixailneai.github.io/OzvyxScript/English-Docs/06-cli.html) |
| [Стандартная библиотека](https://mixailneai.github.io/OzvyxScript/Russian-Docs/08-standard-library.html) | [Standard library](https://mixailneai.github.io/OzvyxScript/English-Docs/08-standard-library.html) |
| [Ошибки](https://mixailneai.github.io/OzvyxScript/Russian-Docs/09-errors.html) | [Errors](https://mixailneai.github.io/OzvyxScript/English-Docs/09-errors.html) |
| [Архитектура](https://mixailneai.github.io/OzvyxScript/Russian-Docs/10-architecture.html) | [Architecture](https://mixailneai.github.io/OzvyxScript/English-Docs/10-architecture.html) |
| [Расширение и встраивание](https://mixailneai.github.io/OzvyxScript/Russian-Docs/11-extending.html) | [Extending and embedding](https://mixailneai.github.io/OzvyxScript/English-Docs/11-extending.html) |
| [Миграция](https://mixailneai.github.io/OzvyxScript/Russian-Docs/14-migration.html) | [Migration guide](https://mixailneai.github.io/OzvyxScript/English-Docs/14-migration.html) |

<details>
<summary align="center"><b>🔽 Additional references</b> (click to expand)</summary>

- [Russian language specification 1.1.0](spec/OzvyxScript-Language-Specification-1.1.0-RU.md) · [English language specification 1.1.0](spec/OzvyxScript-Language-Specification-1.1.0-EN.md)
- [Architecture decisions](architecture/RELEASE-DECISIONS-1.1.0.md) · [Compatibility strategy](architecture/COMPATIBILITY-STRATEGY-1.0.0-RU.md)
- [VS Code syntax support](editors/vscode/README.md) — TextMate grammar, comments and snippets; no Language Server Protocol.
- [Documentation website](https://mixailneai.github.io/OzvyxScript/)

</details>

---

<h2 align="center">🏗️ Architecture</h2>

```text
                 .ozvx source
                      |
                    Lexer
                      |
                    Parser
                      |
                     AST
                      |
                 Interpreter
             _________|___________
            |         |           |
         Built-ins  Stdlib   Host extensions
                       |           |
                    Modules    OzvyxGame host
                                  |
                       Canvas 2D / browser input
```

<div align="center">

The interpreter remains the language runtime. The game adapter is separate JavaScript host code and does not change the core grammar or introduce asynchronous language semantics.

</div>

<details>
<summary align="center"><b>🔽 Architecture details</b> (click to expand)</summary>

- **Lexer** — tokenizes `.ozvx` source code.
- **Parser** — recursive descent, builds the AST.
- **AST** — program representation used for diagnostics.
- **Interpreter** — evaluates the AST with lexical scopes, call stack and modules.
- **Built-ins** — core built-in functions.
- **Stdlib** — standard library modules (`math`, `text`, `list`, `map`, `io`, `json`, `time`, `env`, `path`).
- **Host extensions** — extension points for trusted JavaScript applications.
- **OzvyxGame host** — separate browser adapter for Canvas 2D / input.

See [Architecture](https://mixailneai.github.io/OzvyxScript/English-Docs/10-architecture.html) / [Архитектура](https://mixailneai.github.io/OzvyxScript/Russian-Docs/10-architecture.html) for details.

</details>

---

<h2 align="center">🚦 Project status</h2>

<div align="center">

**Current release:** `1.1.0` — officially published on GitHub. **Next target:** `1.2.0` — planned development target; its features and release date are not yet guaranteed.

</div>

| Implemented in 1.1.0 | Not included in the current implementation |
|---|---|
| Host extension API and synchronous callbacks | Static type checking or semantic analysis |
| Browser Canvas 2D host and Snake example | Bytecode VM, JIT or native code generation |
| Path module and CLI argument forwarding | Async/await language semantics |
| Buffered input, safer ranges and JSON cycle detection | Sandbox or language-enforced memory safety |
| Bounded call depth and source excerpts | Native desktop game renderer or full physics engine |
| VS Code TextMate syntax support | Language Server Protocol or debugger |

---

<h2 align="center">🤝 Contributing, policies and license</h2>

<div align="center">

Contributions are welcome. Please read the project policies before opening a change:

</div>

<div align="center">

- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Support Policy](SUPPORT.md)
- [Governance](GOVERNANCE.md)

</div>

<div align="center">

OzvyxScript is distributed under the [MIT License](LICENSE).

</div>

---

<div align="center">

**OzvyxScript** · A language that stays readable as your ideas grow.

[GitHub repository](https://github.com/mixailneAI/OzvyxScript) · [Documentation](https://mixailneai.github.io/OzvyxScript/) · [Issues](https://github.com/mixailneAI/OzvyxScript/issues)

</div>
