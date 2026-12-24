# OzvyxScript

### A language for clear code, practical tools and creative projects.

**Readable by design. Embeddable by nature. Built to grow.**

[![CI](https://github.com/mixailneAI/OzvyxScript/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mixailneAI/OzvyxScript/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/mixailneAI/OzvyxScript?display_name=tag&label=latest%20release)](https://github.com/mixailneAI/OzvyxScript/releases)
[![License](https://img.shields.io/github/license/mixailneAI/OzvyxScript?label=license)](LICENSE)
[![Stars](https://img.shields.io/github/stars/mixailneAI/OzvyxScript?style=flat&label=stars)](https://github.com/mixailneAI/OzvyxScript/stargazers)
[![Forks](https://img.shields.io/github/forks/mixailneAI/OzvyxScript?style=flat&label=forks)](https://github.com/mixailneAI/OzvyxScript/network/members)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-brightgreen?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Candidate](https://img.shields.io/badge/source%20candidate-1.1.0-7258e8)](CHANGELOG.md)

**Русский:** независимый язык программирования с понятным синтаксисом, собственным Runtime, стандартной библиотекой, CLI и возможностью встраивания в JavaScript-приложения.

[Documentation](https://mixailneai.github.io/OzvyxScript/) · [English guide](English-Docs/01-overview.md) · [Русская документация](Russian-Docs/01-overview.md) · [Language specification](spec/README.md) · [Roadmap & status](#project-status)

---

## What is OzvyxScript?

OzvyxScript is an independent, dynamically evaluated programming language designed for readable programs that can start as small scripts and grow into reusable modules. The reference implementation is written in JavaScript and runs on Node.js. Its public API also allows trusted host applications to execute OzvyxScript source and expose selected host capabilities.

The project focuses on a practical balance:

- **A small, approachable language core** — familiar control flow, functions, collections and explicit modules.
- **A real interpreter** — a lexer, recursive-descent parser, AST and runtime with defined behavior.
- **Useful built-ins** — data processing, text, files, JSON, time, environment access and path operations.
- **An embeddable runtime** — use the interpreter from JavaScript and add trusted host modules.
- **Room to experiment** — the optional OzvyxGame browser host demonstrates how games can be scripted in `.ozvx`.

OzvyxScript is not presented as a static language, native compiler, JIT, memory-safe runtime or security sandbox. Those capabilities are not part of this source candidate.

## At a glance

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

## Quick start

### Requirements

- Node.js **20 or newer**.
- npm (included with Node.js).

### Get the source

```bash
git clone https://github.com/mixailneAI/OzvyxScript.git
cd OzvyxScript
npm ci
npm test
```

To make the `ozvyx` command available from this checkout:

```bash
npm link
```

Create `hello.ozvx`:

```ozvx
let language = "OzvyxScript"

fn greet(name = "developer") {
  return "Hello, " + name + ". Welcome to " + language + "!"
}

print(greet())
print(greet("Mikhail"))
```

Run the program and check its syntax:

```bash
ozvyx run hello.ozvx
ozvyx check hello.ozvx
ozvyx --version
```

Without `npm link`, use `node dist/cli.js` instead of `ozvyx`.

## A look at the language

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

The example uses named functions as values. Anonymous function expressions are not part of the current syntax. The same program is available as [`examples/readme-language-tour.ozvx`](examples/readme-language-tour.ozvx).

### Language features

- `let` and `const` declarations with lexical scopes and same-scope redeclaration checks.
- Named functions, default arguments, return values and first-class function values.
- `if` / `else`, `until`, `for`, `repeat`, `break` and `continue`.
- Lists, maps, Records, Choices and `switch` pattern matching.
- `Maybe` (`some` / `none`) and `Outcome` (`ok` / `fail`) values.
- Explicit module imports and exports, module caching and cycle detection.
- Source-aware diagnostics, call-stack information and checked callable arity.

## CLI and program arguments

Arguments after `--` are delivered to the executed program. The separator itself is not included:

```bash
ozvyx run app.ozvx -- input.json output.json
```

Read them from OzvyxScript:

```ozvx
import env

print(env.args)
let input_file = env.arg(0, "input.json")
let output_file = env.arg(1, "output.json")
print("Input:", input_file)
print("Output:", output_file)
```

`env.args` is a List of strings. `env.arg(index, default = null)` returns an argument or its fallback. Script arguments are supported by `run`; `check` checks the source without executing it.

## OzvyxGame — browser-based 2D games

OzvyxGame is an optional browser host extension. It connects the existing interpreter to a Canvas 2D renderer, browser input events, image assets and a small Web Audio tone interface. The game rules and callbacks are written in OzvyxScript; the JavaScript host supplies browser facilities.

```ozvx
fn update(delta) {
  # delta is elapsed time in seconds.
}

fn draw() {
  game.clear("#10182b")
  game.rect(40, 40, 160, 24, "#55d8ff")
  game.text("Hello, OzvyxGame", 40, 110, 22, "#ffffff")
}

fn on_key(key) {
  print("Key pressed:", key)
}

game.create("My first Ozvyx game", 960, 540)
game.on_update(update)
game.on_draw(draw)
game.on_key_down(on_key)
game.start()
```

The repository includes a playable **Breakout** example with a title screen, paddle and ball movement, collisions, score, lives and end states.

**Run the demo:**

```bash
python -m http.server 8000
```

Open `http://127.0.0.1:8000/examples/games/breakout/` in a browser. The demo fetches `.ozvx` source and uses ES modules, so it must be served over HTTP rather than opened directly as a `file://` page.

See the [OzvyxGame guide](libraries/ozvyx-game/README.md), [API reference](libraries/ozvyx-game/API.md) and [Breakout instructions](examples/games/breakout/README.md).

> OzvyxGame is a browser extension, not a native desktop-window backend or a feature of the Node CLI. It uses synchronous callbacks. It does not include a general physics solver, sprite-sheet animation framework, skeletal animation, tilemap editor, controller abstraction or audio-file playback.

## Embed OzvyxScript in JavaScript

Install the package in a Node.js application when it is available from the npm registry, or use the local checkout during development. The package entry point exports `run`, `check`, `Lexer`, `Parser` and `Interpreter`.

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

Trusted applications can register a namespaced host module with `Interpreter.registerModule()` and create callable host values with `hostBuiltin()`. This is an extension boundary, not a sandbox: host functions run with the authority of the hosting process.

See [Extending and embedding](English-Docs/11-extending.md) for the value model and API contract.

## Standard library highlights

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

Paths follow the host operating system's Node.js path rules. The runtime does not silently convert Windows paths into POSIX paths or vice versa.

## Documentation

The documentation is maintained in Russian and English. The language reference describes implemented behavior; roadmap ideas are not language guarantees.

| Русский | English |
|:--|:--|
| [Обзор](Russian-Docs/01-overview.md) | [Overview](English-Docs/01-overview.md) |
| [Установка](Russian-Docs/02-installation.md) | [Installation](English-Docs/02-installation.md) |
| [Быстрый старт](Russian-Docs/03-quickstart.md) | [Quickstart](English-Docs/03-quickstart.md) |
| [Язык и синтаксис](Russian-Docs/05-language.md) | [Language and syntax](English-Docs/05-language.md) |
| [CLI](Russian-Docs/06-cli.md) | [CLI](English-Docs/06-cli.md) |
| [Стандартная библиотека](Russian-Docs/08-standard-library.md) | [Standard library](English-Docs/08-standard-library.md) |
| [Ошибки](Russian-Docs/09-errors.md) | [Errors](English-Docs/09-errors.md) |
| [Архитектура](Russian-Docs/10-architecture.md) | [Architecture](English-Docs/10-architecture.md) |
| [Расширение и встраивание](Russian-Docs/11-extending.md) | [Extending and embedding](English-Docs/11-extending.md) |
| [Миграция](Russian-Docs/14-migration.md) | [Migration guide](English-Docs/14-migration.md) |

Additional references:

- [Russian language specification 1.1.0](spec/OzvyxScript-Language-Specification-1.1.0-RU.md) · [English language specification 1.1.0](spec/OzvyxScript-Language-Specification-1.1.0-EN.md)
- [Architecture decisions](architecture/RELEASE-DECISIONS-1.1.0.md) · [Compatibility strategy](architecture/COMPATIBILITY-STRATEGY-1.0.0-RU.md)
- [VS Code syntax support](editors/vscode/README.md) — TextMate grammar, comments and snippets; no Language Server Protocol.
- [Documentation website](https://mixailneai.github.io/OzvyxScript/)

The website is built from Markdown and committed as static HTML. To rebuild after changing documentation:

```bash
python -m pip install -r requirements-site.txt
npm run site:build
npm run site:check
```

## Architecture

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

The interpreter remains the language runtime. The game adapter is separate JavaScript host code and does not change the core grammar or introduce asynchronous language semantics.

## Development and verification

```bash
npm ci
npm test
npm run check
npm run test:cases
npm run test:interpreter
npm run test:release
npm run test:features
npm run test:examples
npm run site:check
npm pack --dry-run
```

The CI workflow is configured for Node.js 20, 22 and 24 and runs on pushes and pull requests. A locally verified Node.js 22 result does not by itself prove the other matrix versions passed; check the linked workflow for the actual status of each run.

## Security model

**OzvyxScript is not a security sandbox.** The standard library can access the host filesystem and process environment. `time.sleep()` blocks the JavaScript thread. Registered host functions execute with the permissions of the host process. There are no language-enforced filesystem/network permissions, CPU quotas, memory quotas or execution deadlines.

Run only trusted `.ozvx` programs, or place execution in a separately restricted OS process/container. Do not rely on the interpreter, `node:vm` or the game host as an isolation boundary.

Read the [Security Policy](SECURITY.md) before reporting a vulnerability.

## Project status

**Source candidate:** `1.1.0` — prepared for owner review. This archive is not a published GitHub Release or npm package. The latest public GitHub release badge above reports the release currently published on GitHub.

| Implemented in this candidate | Not part of this candidate |
|---|---|
| Host extension API and synchronous callbacks | Static type checking or semantic analysis |
| Browser Canvas 2D host and Breakout example | Bytecode VM, JIT or native code generation |
| Path module and CLI argument forwarding | Async/await language semantics |
| Buffered input, safer ranges and JSON cycle detection | Sandbox or language-enforced memory safety |
| Bounded call depth and source excerpts | Native desktop game renderer or full physics engine |
| VS Code TextMate syntax support | Language Server Protocol or debugger |

The next steps are driven by compatibility, tests and documented architectural decisions—not by claims that an item exists before it is implemented.

## Contributing, policies and license

Contributions are welcome. Please read the project policies before opening a change:

- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Support Policy](SUPPORT.md)
- [Governance](GOVERNANCE.md)

OzvyxScript is distributed under the [MIT License](LICENSE).

---

**OzvyxScript** · A language that stays readable as your ideas grow.

[GitHub repository](https://github.com/mixailneAI/OzvyxScript) · [Documentation](https://mixailneai.github.io/OzvyxScript/) · [Issues](https://github.com/mixailneAI/OzvyxScript/issues)
