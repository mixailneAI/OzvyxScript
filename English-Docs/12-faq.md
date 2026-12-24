# Frequently Asked Questions

[Русская версия](../Russian-Docs/12-faq.md) · [Project README](../README.md)

## Contents

- [General](#general)
- [Installation and CLI](#installation-and-cli)
- [Syntax and values](#syntax-and-values)
- [Functions](#functions)
- [Modules and standard library](#modules-and-standard-library)
- [Errors and debugging](#errors-and-debugging)
- [Embedding and security](#embedding-and-security)

## General

### What is OzvyxScript?

OzvyxScript is a compact scripting language implemented in JavaScript for Node.js. It is intended for automation, prototyping, and data processing, and it can be embedded into JavaScript or TypeScript applications.

### What is the file extension?

Use `.ozvx` for OzvyxScript source files.

### Does it replace JavaScript?

No. It is a small scripting layer for focused tasks. JavaScript or TypeScript remains the host language and provides the surrounding application architecture.

## Installation and CLI

### Which runtime do I need?

Node.js 20 or newer and npm. There are no third-party runtime dependencies.

### How do I run a script?

From the repository root, use `node dist/cli.js run path/to/script.ozvx`. After `npm link`, the same command is available as `ozvyx run path/to/script.ozvx`.

### How do I check syntax without running code?

Use `node dist/cli.js check script.ozvx`. This performs lexical and syntax analysis only; it does not execute branches or validate runtime values.

### Can I pass command-line arguments to a script?

Not through the current CLI. The `run` and `check` commands accept exactly one source-file path.

## Syntax and values

### How do I declare a variable or constant?

Use `let name = value` for a variable and `const NAME = value` for a constant. Constants cannot be reassigned.

### Which control-flow constructs are available?

The language provides `if`/`else if`/`else`, `until`, `for`, `repeat`, `break`, `continue`, `return`, and `switch`. Exact syntax is defined by the [syntax reference](07-syntax-reference.md).

### Which data structures are available?

The language provides primitive values, lists, maps, records, choices, `Maybe`, and `Outcome`. See the [language guide](05-language.md).

### Are anonymous functions supported?

No. In v1.0, functions are declared by name with `fn`. Named function values can be passed to functions such as `list.map` and `list.filter`.

## Functions

### Can a parameter have a default value?

Yes. For example, `fn greet(name, suffix = "!") { ... }`. Calls are checked against required and maximum parameter counts.

### What happens if I pass the wrong number of arguments?

The interpreter raises a language error naming the callable and reporting expected and actual counts. The call is rejected before evaluating argument expressions.

### What does a function return without `return`?

It returns `null`.

### Is recursion supported?

Yes. User-defined functions can call themselves, subject to the JavaScript runtime's available call stack.

## Modules and standard library

### How do I import a local module?

Use `import { name } from "./module.ozvx"` when the module explicitly exports that name. The path is resolved relative to the importing file.

### Which standard-library modules are available?

`math`, `text`, `list`, `map`, `io`, `json`, `time`, and `env`, in addition to global built-ins. The [standard-library reference](08-standard-library.md) lists the functions.

### Are local modules cached?

Successfully initialized file modules are cached by the interpreter instance. Circular imports are detected.

## Errors and debugging

### Why do I see an undeclared-variable error?

The name is not present in the current environment or any parent environment. Check spelling, declaration order, and whether the value is local to a function or block.

### Why does a function call report an argument-count error?

Compare the call with the declaration. Required parameters must be supplied; parameters with defaults may be omitted; extra positional arguments are rejected.

### Does `check` catch every error?

No. It catches lexical and syntax errors only. Runtime errors require executing the relevant code path.

### Does the runtime have a debugger or static analyzer?

The v1.0 release provides CLI diagnostics and runtime call-stack information, but no interactive debugger or static warning analyzer.

## Embedding and security

### Can I embed it in a Node.js application?

Yes. Import `Interpreter`, `run`, or `check` from the package. `setVariable` and `getVariable` allow an embedding host to exchange global values with an interpreter instance.

### Can scripts access files or environment variables?

Yes, through the `io` and `env` standard-library modules. The interpreter is not a sandbox. Only execute trusted scripts or isolate the host process using controls appropriate to your application.

## Related documentation

[Syntax reference](07-syntax-reference.md) · [Errors and diagnostics](09-errors.md) · [Extending and embedding](11-extending.md)

## Does OzvyxScript 1.1.0 include a game engine?

It includes an optional browser Canvas 2D host extension called OzvyxGame and a runnable Breakout example. Rendering and browser input are implemented in JavaScript; game state and callbacks are written in OzvyxScript. It is not a native desktop engine or a full physics engine.

## Does the release add async callbacks or an LSP?

No. Game callbacks are synchronous and VS Code support is syntax highlighting/snippets only.
