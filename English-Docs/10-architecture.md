# Interpreter Architecture

[Русская версия](../Russian-Docs/10-architecture.md) · [Project README](../README.md)

## Contents

- [Pipeline](#pipeline)
- [Lexer](#lexer)
- [Parser and AST](#parser-and-ast)
- [Interpreter and environments](#interpreter-and-environments)
- [Functions and call frames](#functions-and-call-frames)
- [Runtime values and types](#runtime-values-and-types)
- [Modules](#modules)
- [Built-ins and standard library](#built-ins-and-standard-library)
- [Errors and source locations](#errors-and-source-locations)
- [CLI and package entry points](#cli-and-package-entry-points)
- [Extension boundaries](#extension-boundaries)

## Pipeline

The implementation is a direct interpreter rather than a bytecode compiler. Source text is processed through three stages:

```text
Source text → Lexer → Tokens → Parser → AST → Interpreter → Runtime result
```

The public package entry point in `compiler/index.mjs` exports `run`, `check`, `Lexer`, `Parser`, and `Interpreter`. `run(source, options)` tokenizes, parses, creates an interpreter, and executes the resulting program. `check(source, options)` tokenizes and parses without executing the program.

## Lexer

`compiler/lexer.mjs` scans source text and emits tokens for identifiers, keywords, numeric and string literals, operators, separators, and end-of-file. Whitespace and supported comments are skipped. The lexer tracks source position so lexical errors can identify their location.

The lexer does not decide whether a sequence of tokens forms a valid program; that responsibility belongs to the parser.

## Parser and AST

`compiler/parser.mjs` converts tokens into an abstract syntax tree. AST nodes are plain JavaScript objects with a `type` discriminator and fields specific to the construct. The root is a `Program` containing statements.

The parser handles declarations, control flow, expressions, function calls, list and map literals, records, choices, `switch`, and imports/exports. It applies the precedence rules defined by the [syntax reference](07-syntax-reference.md#operator-precedence). It also rejects duplicate parameter names, duplicate record fields, duplicate choice variants, and repeated `else` branches.

AST nodes carry line information where available. The parser is a recursive-descent parser; it does not perform static type checking or compile to machine code.

## Interpreter and environments

`compiler/interpreter.mjs` evaluates AST nodes. An `Environment` stores bindings in a JavaScript `Map`, tracks constants, and points to a parent environment. Lookup and assignment walk the parent chain. Function calls and blocks introduce child environments so local declarations do not overwrite unrelated bindings.

Values are represented by JavaScript primitives or tagged objects for runtime structures such as lists, maps, records, choices, `Maybe`, `Outcome`, built-ins, and user-defined functions. The interpreter owns evaluation order and language-level semantics; the JavaScript representation is an implementation detail.

## Functions and call frames

A user-defined function stores its name, parameter list, default expressions, body, closure environment, and source file. The interpreter validates argument count before evaluating call arguments. Default expressions are evaluated in parameter order inside the new call environment, so a default can refer to an earlier parameter.

A call frame is tracked while a function or built-in runs. `try/finally` restores the active source file and call stack after normal completion or an exception. `return`, `break`, and `continue` are represented internally as control-flow signals and are converted into language errors when they escape an invalid context.

## Runtime values and types

OzvyxScript is dynamically evaluated, but record fields and choice payloads can declare types. The interpreter validates those declarations when values are constructed. Lists and maps are runtime collection values. Map data uses null-prototype storage to avoid collisions with JavaScript object prototype property names.

Numbers use JavaScript's `number` representation. Consequently `Int` checks for an integer-valued number, while `Float` accepts a number including an integer. There is no separate IEEE-754 integer and float storage type in JavaScript.

## Modules

File modules are loaded from `.ozvx` files. A file import is resolved relative to the importing module. Module initialization runs in its own environment; only explicitly exported bindings are exposed to importers. Successful loads are cached. A loading set detects circular imports, and failed initialization is removed from the in-progress state.

The standard-library modules (`math`, `text`, `list`, `map`, `io`, `json`, `time`, `env`) are provided by the runtime rather than loaded from `.ozvx` files.

## Built-ins and standard library

Global built-ins are registered by `compiler/builtins.mjs`; standard-library modules are implemented in `compiler/stdlib.mjs`. `compiler/callables.mjs` centralizes callable arity metadata so the interpreter can validate calls consistently before invoking them.

When adding a callable, update both its implementation and its arity metadata, then add regression coverage and a documentation entry. The runtime fails fast during registration if a callable is missing arity metadata.

## Errors and source locations

`compiler/errors.mjs` defines `OzvyxError` and internal control-flow signal classes. Language errors carry a message and, when available, a file and line. The interpreter attaches function names to the call stack as errors propagate through calls. Native errors from standard-library functions are wrapped as language errors so callers receive a consistent diagnostic shape.

There are no stable numeric error codes or static-warning subsystem in v1.0.

## CLI and package entry points

`dist/cli.js` is the executable CLI entry point. It supports `run`, `check`, `--version`, and `--help`. The CLI resolves the script path from the current working directory and supplies the script directory as the base path for file-module imports. It currently accepts exactly one file path for `run` or `check` and does not forward arbitrary arguments to the script.

`package.json` exposes `compiler/index.mjs` as the package entry point and registers the `ozvyx` binary. The `build` npm script is a verification alias; no transpilation or generated bundle is required.

## Extension boundaries

Prefer a user module when functionality can be written in OzvyxScript. Embed the interpreter when a JavaScript or TypeScript host needs to provide data or coordinate script execution. Change the runtime only when a new built-in capability is genuinely required. Changes to grammar must be reflected in the [syntax reference](07-syntax-reference.md) and covered by parser tests before release.

## Related documentation

[Syntax reference](07-syntax-reference.md) · [Errors and diagnostics](09-errors.md) · [Extending and embedding](11-extending.md)

## Host extensions and the game adapter (1.1.0)

`Interpreter.registerModule(name, moduleValue)` registers a trusted host module with the same tagged Map representation used by the standard library. The module is resolved by `import name` before filesystem module lookup, while built-in standard-library module names cannot be overridden. `hostBuiltin(name, fn, minArgs, maxArgs)` creates a callable with explicit argument-count metadata.

`OzvyxGame` is a separate browser-only host extension. Its boundary is:

- OzvyxScript: state, scene functions, update/draw logic and event callbacks.
- Interpreter: evaluates the script and synchronously invokes function values through `callValue()`.
- Host adapter: validates calls and owns lifecycle.
- Renderer: Canvas 2D drawing.
- Input: keyboard and pointer events.
- Asset manager: browser `Image` loading and Web Audio tones.
- Game loop: `requestAnimationFrame`, seconds-based delta time capped at 0.1 seconds.

Callbacks are synchronous. There is no language async/await, promise scheduling contract, native window API, or Node CLI graphics backend.
