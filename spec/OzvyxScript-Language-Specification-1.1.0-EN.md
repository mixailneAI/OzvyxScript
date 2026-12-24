# OzvyxScript Language Specification 1.1.0 — Delta Edition

**Status:** review-candidate specification, 2026-12-24. This document supplements, rather than silently replaces, the 1.0.0 language specification.

## 1. Scope and compatibility

The lexical grammar, expression grammar, operator precedence, dynamic value model, scope rules, module syntax, Records, Choices and control-flow syntax remain as specified for 1.0.0 except for the explicitly additive empty-Record literal described below. The reference implementation remains a JavaScript AST interpreter.

This version does not introduce static typing, a semantic analyzer, bytecode, a VM, JIT compilation, async/await, a language-owned garbage collector, sandboxing, native FFI or a stable serialized AST format.

## 2. Additive language/runtime contract

### 2.1 Empty Records

An empty declaration `record Empty {}` can be instantiated with `Empty {}`. A non-empty Record literal retains the 1.0.0 field validation rules. In `if`/`until` conditions and `switch` values, an immediately following `{}` belongs to the control-flow construct; parenthesize an empty Record literal in those positions, for example `if (Empty {}) { ... }`. This preserves existing empty control-flow blocks.

### 2.2 Numeric built-ins

`int(value, strict = false)` and `float(value, strict = false)` accept an optional Boolean second argument. With the default `false`, the 1.0.0 prefix behavior is retained (`parseInt` / `parseFloat` semantics for Text). With `true`, the trimmed complete string must match a decimal integer or finite decimal/scientific number respectively. Strict integer text must also fit JavaScript Number safe-integer bounds. Numeric and Boolean conversions retain their previous behavior.

### 2.3 Input

`input(prompt = "", preserveWhitespace = false)` reads a line from process stdin. It maintains an interpreter-instance line buffer, supports arbitrary-length lines, LF/CRLF/lone-CR delimiters, and preserves unread bytes across repeated calls. UTF-8 decoding occurs after a full line is identified. Default trailing-whitespace trimming is retained. The second Boolean argument `true` preserves trailing whitespace. EOF returns the final unterminated line once, then an empty Text value on later reads. Input is synchronous and process-bound.

### 2.4 List range safeguards

`list.range(start, end, step = 1)` keeps an inclusive start and exclusive end. The implementation rejects a step that cannot change the current JavaScript Number and limits output to `Interpreter.maxRangeItems` (default 1,000,000). Embedders may configure a non-negative safe integer or `Infinity`. The value model remains JavaScript Number; exact integer arithmetic beyond its safe range is not guaranteed.

### 2.5 JSON cycles

`json.stringify(value, indent)` detects cycles among supported Ozvyx aggregate values and raises `OzvyxError`. Repeated shared substructures without a back-edge are allowed and serialized as repeated JSON values. Object identity is not represented in JSON.

### 2.6 Time format

`time.format(timestamp, format)` uses host-local date getters and supports `YYYY`, `MM`, `DD`, `HH`, `mm`, `ss`. Every occurrence is substituted. Literal text containing alphabetic characters must be enclosed in square brackets. Unknown alphabetic tokens, unterminated literal brackets and invalid dates are errors.

### 2.7 I/O lines

`io.read_lines(path, removeTerminalEmpty = false)` normalizes LF, CRLF and CR. The default preserves the 1.0 split-result contract, including a terminal empty element after a line terminator and one empty element for an empty file. With `true`, one terminal empty element is removed. File access remains synchronous and governed by host filesystem permissions.

### 2.8 Path

`import path` exposes `join`, `resolve`, `normalize`, `basename`, `dirname`, `extname`, `relative` and `is_absolute`. These functions follow the host Node.js `path` implementation and platform semantics. They do not translate paths between operating systems.

### 2.9 CLI arguments

`ozvyx run file.ozvx -- arg0 arg1` passes the values after `--` as strings. `env.args` is their List; `env.arg(index[, default])` returns an indexed value or fallback. `check` does not take program arguments.

### 2.10 Host extension API

`Interpreter.registerModule(name, moduleValue)` registers a host-provided Map module for `import name`, provided the name is a valid identifier, is not a built-in standard-library module, and is not already registered. Host module data uses the runtime tagged Map representation. `hostBuiltin(name, fn, minArgs, maxArgs)` creates a callable with the runtime's explicit arity contract. The API does not sandbox host functions.

### 2.11 Call depth and diagnostics

`Interpreter.maxCallDepth` defaults to 256 and may be configured from 1 to 512. Exceeding the configured call depth raises `OzvyxError`. When source text is available, `OzvyxError.format()` may include a source excerpt and caret. Runtime spans remain incomplete because AST nodes do not yet retain complete source ranges for every expression.

## 3. OzvyxGame is an optional browser host

OzvyxGame is not part of the core language grammar. It is a separate JavaScript extension exposing a `game` module to an Interpreter. It uses Canvas 2D, browser keyboard/pointer events, Image and Web Audio APIs, and requestAnimationFrame. Game logic is expressed in OzvyxScript and named callbacks are invoked synchronously by the host. A browser document and Canvas 2D context are required. No native desktop renderer, full physics solver, async callback semantics or standalone Node CLI game window is specified.

## 4. Security and resource model

The interpreter and registered modules run with the authority of the hosting process. The runtime is not a sandbox. Range and call-depth safeguards reduce selected accidental resource exhaustion paths but do not establish memory safety or isolation. Only trusted scripts should be executed without external process/container restrictions.
