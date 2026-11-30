# OzvyxScript Overview

[Russian version](../Russian-Docs/01-overview.md) · [Project README](../README.md)

## Contents

- [Introduction](#introduction)
- [Purpose](#purpose)
- [Language philosophy](#language-philosophy)
- [Practical focus](#practical-focus)
- [Execution model](#execution-model)
- [A first script](#a-first-script)
- [Source structure and identifiers](#source-structure-and-identifiers)
- [Values and data types](#values-and-data-types)
- [Variables and scopes](#variables-and-scopes)
- [Functions](#functions)
- [Control flow](#control-flow)
- [Collections](#collections)
- [JavaScript and TypeScript integration](#javascript-and-typescript-integration)
- [Security considerations](#security-considerations)
- [Performance](#performance)
- [Tooling and documentation](#tooling-and-documentation)
- [Terminology](#terminology)

## Introduction

OzvyxScript is a compact scripting language for automation, prototyping, data processing, and small executable workflows. It is implemented in JavaScript and runs on Node.js. The language is intended for situations in which a task should be expressed directly, without a large amount of setup or framework-specific ceremony.

This repository contains the lexer, parser, AST interpreter, command-line interface, examples, tests, and a two-language documentation set. The runtime can be used as a standalone CLI or embedded in a JavaScript or TypeScript application.

## Purpose

OzvyxScript is designed for practical tasks that benefit from a small, readable language:

- automating file and text operations;
- preparing and transforming data;
- prototyping algorithms and validating ideas;
- writing small command-line utilities;
- describing repeatable workflows around a project;
- embedding user-defined scripts into an existing Node.js application.

It is a scripting tool rather than a replacement for general-purpose application languages. A host application remains responsible for its own architecture and for deciding which runtime capabilities scripts may use.

## Language philosophy

The language follows three core principles.

**Clarity.** Source code should reveal the author's intent. Common operations should be recognizable without learning a large collection of special syntax.

**Moderation.** A small task should not require a large structure. Named functions, records, choices, collections, and modules provide organization when it is useful, without requiring classes or an elaborate object model.

**Predictability.** A script should retain the same meaning when revisited. Invalid calls and runtime failures should produce understandable errors tied to their source location where possible.

The goal is a balance between flexibility for short experiments and enough discipline to keep a script understandable as it grows.

## Practical focus

OzvyxScript prioritizes fast startup, small source files, readable error messages, and gradual composition. A script can begin as a few statements, then gain helper functions, data structures, and modules as its responsibilities expand.

The language does not include anonymous function expressions in v1.0. Named functions are first-class values and can be passed to library functions such as `list.map` and `list.filter`. This keeps the function syntax explicit and easy to search for.

## Execution model

A source file is processed in three main stages:

1. The **lexer** converts source text into tokens.
2. The **parser** turns those tokens into an abstract syntax tree (AST).
3. The **interpreter** evaluates the AST in an environment containing variables, functions, and imported modules.

Statements execute from top to bottom. Function calls create local environments linked to the environment in which the function was declared. Blocks create nested scopes. User modules have their own module environment and export only declarations marked with `export`.

## A first script

```ozvx
let message = "Ozvyx"
print("Hello, " + message)
```

The script declares a value, binds it to a name, and passes an expression to `print`. More complex scripts use the same building blocks: declarations, expressions, functions, control-flow statements, collections, and imports.

## Source structure and identifiers

A source file consists of identifiers, literals, operators, delimiters, comments, and keywords. An identifier starts with a letter or underscore and may contain letters, digits, and underscores. Names such as `userName`, `item_count`, and `formatDate` are valid.

Prefer names that describe purpose. `count` is more useful than `c`, and `formatDate` is more informative than `doIt`. Clear names reduce the amount of explanation needed around a script.

For the authoritative grammar and operator precedence, see the [Syntax Reference](07-syntax-reference.md). The overview is explanatory; it does not replace that reference.

## Values and data types

The runtime works with the following main value categories:

| Type | Meaning |
|---|---|
| `Int` | An integer-valued number. |
| `Float` | A numeric value; JavaScript represents both integer-valued and fractional numbers with `number`. |
| `Text` | A string. |
| `Bool` | `true` or `false`. |
| `Null` | The explicit absence value `null`. |
| `List` | An ordered collection. |
| `Map` | A string-keyed dictionary. |
| `Function` | A callable language or built-in function. |
| `Record` | A value with a fixed set of named fields. |
| `Choice` | A value belonging to one of a declared set of variants. |
| `Maybe` | A value represented by `some(...)` or `none`. |
| `Outcome` | A result represented by `ok(...)` or `fail(...)`. |

The language provides functions such as `type`, `is_int`, `is_float`, `is_text`, `is_bool`, `is_null`, `is_list`, and `is_map` for basic inspection. Because the runtime uses JavaScript numbers, `is_float` identifies fractional numeric values; a literal such as `2.0` is represented as the same number as `2`.

## Variables and scopes

`let` declares a mutable binding and `const` declares a binding that cannot be reassigned. Names are resolved through the current environment and then its parent environments. Function bodies and blocks create local scopes, so temporary values do not need to be placed in the global scope.

Keep a value close to the code that uses it. Use globals only for state that is intentionally shared across the whole script or supplied by the host application.

## Functions

Functions are the primary unit for reusable behavior:

```ozvx
fn greet(name = "developer") {
  return "Hello, " + name
}

print(greet())
print(greet("Ozvyx"))
```

Arguments are positional. The interpreter validates the number of supplied arguments before evaluating their expressions. Parameters with default expressions may be omitted when positional binding remains unambiguous. The exact rule is documented in the [Syntax Reference](07-syntax-reference.md#functions).

A function without an explicit `return` produces `null`. See [Practical Practices](04-practices.md) for recommendations on keeping functions focused.

## Control flow

`if` and `else` select a branch. `until`, `for`, and `repeat` provide loops. `break` exits the nearest supported loop or `switch`; `continue` advances to the next loop iteration. `return` exits the current function.

Conditions use OzvyxScript truthiness rules. Refer to the [Language Guide](05-language.md) and [Syntax Reference](07-syntax-reference.md) for exact behavior and forms.

## Collections

A `List` stores an ordered sequence and supports indexing and list methods. A `Map` stores key-value pairs and supports index access, member access, and helper functions from the `map` module. Lists and maps can be passed to functions and used with the standard library.

Records provide named fields with a fixed declaration. Record fields are immutable after construction. Choices model a value that can take one of several named variants; `switch` can destructure a choice value using pattern matching.

## JavaScript and TypeScript integration

The package exposes `run`, `check`, `Lexer`, `Parser`, and `Interpreter` from its entry point. A host can execute a source string directly or create an interpreter instance, seed its global environment with `setVariable`, run source, and read values with `getVariable`.

```js
import { Interpreter, run, check } from "ozvyxscript";

check('print("syntax is valid")');
const answer = run("let value = 40 + 2\nvalue");

const interpreter = new Interpreter({ file: "embedded.ozvx" });
interpreter.setVariable("hostName", "Node.js");
interpreter.run('print("Hello from " + hostName)');
```

The host API accepts JavaScript primitive values supported by the language. `undefined` is rejected; use `null` to represent an absent value. The interpreter's internal list, map, record, choice, and result representations are runtime values, not arbitrary JavaScript objects.

See [Extending and Embedding](11-extending.md) for the integration API and capability boundaries.

## Security considerations

The interpreter is not a sandbox. The standard-library `io` module can read, write, append, and remove files; the `env` module can read and modify process environment variables. These capabilities are useful for trusted automation but must be considered when executing scripts supplied by other users.

An embedding application should control which capabilities are made available. Do not execute untrusted source with unrestricted filesystem or environment access.

## Performance

Performance depends on source parsing, interpreter dispatch, function-call depth, and the size of the data being processed. OzvyxScript is designed for short-to-medium automation scripts and prototyping, not as a high-throughput numeric runtime.

Prefer clear loops and focused functions. Avoid unnecessary copying of large collections, and use native JavaScript in the host application for workloads that require specialized performance or libraries.

## Tooling and documentation

The repository includes a CLI with `run` and `check` commands, executable examples, language fixtures, runtime regression tests, and a project check script. `npm test` runs the complete verification sequence. There is no transpilation or bundling step: `npm run build` performs project checks.

The documentation is divided into 14 chapters in `English-Docs/` and `Russian-Docs/`. The GitHub Pages landing page is `index.html`; `.nojekyll` tells Pages to serve the repository files without Jekyll processing.

Start with the [Installation Guide](02-installation.md) and [Quickstart](03-quickstart.md), then use the [Standard Library](08-standard-library.md), [Errors](09-errors.md), and [FAQ](12-faq.md) as references.

## Terminology

- **Script** — a program written in OzvyxScript.
- **Interpreter** — the component that parses and executes a program.
- **Expression** — a construct that produces a value.
- **Declaration** — a construct that introduces a name or type.
- **Function** — a named callable block of logic.
- **Module** — a file or standard-library namespace that groups related exports.
- **Environment** — the set of bindings visible at a point during execution.
- **Scope** — the part of a program in which a name is available.
- **Value** — data produced by an expression or stored in a binding.
- **Collection** — a structure that stores multiple values, such as a list or map.

## Related documentation

[Quickstart](03-quickstart.md) · [Syntax reference](07-syntax-reference.md) · [Changelog](13-changelog.md)
