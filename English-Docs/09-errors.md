# Error Handling and Diagnostics

[Русская версия](../Russian-Docs/09-errors.md) · [Project README](../README.md)

## Contents

- [Diagnostic format](#diagnostic-format)
- [Lexical and syntax errors](#lexical-and-syntax-errors)
- [Runtime errors](#runtime-errors)
- [Argument-count errors](#argument-count-errors)
- [Type and value errors](#type-and-value-errors)
- [Modules and file operations](#modules-and-file-operations)
- [Call stacks](#call-stacks)
- [Handling expected failures](#handling-expected-failures)
- [A practical debugging workflow](#a-practical-debugging-workflow)
- [What is not implemented](#what-is-not-implemented)

## Diagnostic format

Language errors are represented by `OzvyxError`. The CLI formats an error with the source file and line when that information is available:

```text
Ошибка в файле "script.ozvx", строка 4:
  Переменная "missing" не объявлена

Стек вызовов:
  в main
  в load_value
```

The diagnostic text is currently Russian, including when the surrounding documentation or host application is in English. A syntax error may also include a character position, depending on the lexer or parser error.

The runtime does not currently expose stable machine-readable error codes. Do not write tooling that depends on numeric identifiers or on exact wording of every message; error details can be refined in patch releases.

## Lexical and syntax errors

A lexical error occurs when the lexer encounters a character or literal that cannot be tokenized. A parser error occurs when the token sequence does not match the grammar. Common causes include:

- an unterminated string or block comment;
- an unexpected character;
- a missing `)`, `]`, or `}`;
- a keyword used where an identifier is required;
- a malformed declaration or expression.

Run the syntax checker to isolate parsing problems:

```bash
node dist/cli.js check script.ozvx
```

`check` does not execute the file. It therefore cannot detect errors that occur only during evaluation, such as an undeclared variable reached on a particular branch.

## Runtime errors

Runtime errors occur while evaluating a valid syntax tree. Examples include reading an undeclared variable, assigning to a constant, calling a non-function value, using an unsupported operand combination, or accessing a collection incorrectly.

Use small checks before operations that depend on external or user-provided data. For example:

```ozvx
fn divide(numerator, denominator) {
  if denominator == 0 {
    return fail("denominator must not be zero")
  }
  return ok(numerator / denominator)
}
```

This example returns an `Outcome` value rather than throwing. See [Maybe and Outcome](07-syntax-reference.md#maybe-and-outcome).

## Argument-count errors

OzvyxScript validates the number of arguments for user functions, built-ins, standard-library functions, collection methods, and choice constructors. Default parameters reduce the minimum number of required arguments; they do not make a parameter optional when a later required positional parameter cannot be supplied.

For example:

```ozvx
fn greet(name, punctuation = "!") {
  return "Hello, " + name + punctuation
}

greet("Ada")       # valid: punctuation uses its default
greet("Ada", ".")  # valid
greet()              # error: name is required
greet("Ada", "!", "?") # error: too many arguments
```

Arity is checked before argument expressions are evaluated. A call rejected for the wrong number of arguments therefore does not run side effects inside those argument expressions.

The message identifies the callable, the expected argument count or range, and the actual count.

## Type and value errors

Records validate required fields and declared field types when they are constructed. Choice constructors validate their payload count and declared payload types. Examples:

```ozvx
record User { age: Int }
let user = User { age: "unknown" } # runtime type error

choice Shape { Circle(Float) }
let shape = Circle("wide")         # runtime type error
```

`Int` requires an integer number. `Float` accepts a JavaScript number; both integer and fractional numeric values are represented by JavaScript's `number` type. Other type names and runtime rules are documented in the [syntax reference](07-syntax-reference.md).

A method or standard-library function may reject an unsupported value with a language error. Native JavaScript exceptions raised from a standard-library callable are wrapped as `OzvyxError` and annotated with source information when possible.

## Modules and file operations

Import failures can result from a missing file, an unavailable export, or a circular import. The loader caches successful module initialization, detects a module that is already being initialized, and removes an unsuccessful module from its loading state so a later attempt is not blocked by a poisoned cache entry.

The `io` module accesses the host filesystem. File paths are interpreted by the Node.js process working directory, not automatically relative to the `.ozvx` source file. File-system permission errors and missing paths are surfaced as runtime errors.

## Call stacks

When an error crosses a user-defined function call, the interpreter records the language-level function names. It also restores the interpreter's call-stack and current-source state when a call exits, including when it throws.

The stack is a language-level trace, not a complete JavaScript stack trace. It does not currently provide a separate source line for every individual frame.

## Handling expected failures

Use `Maybe` when a value may be absent and `Outcome` when an operation should carry either a success value or an error value:

```ozvx
fn find_user(users, wanted_id) {
  for user in users {
    if user.id == wanted_id {
      return some(user)
    }
  }
  return none
}

fn parse_port(value) {
  let port = int(value)
  if port <= 0 || port > 65535 {
    return fail("port is outside the valid range")
  }
  return ok(port)
}
```

Use `error(message)` for an intentional exceptional failure and `assert(condition, message)` for an invariant that must hold. These are exceptions, not substitutes for ordinary branch handling.

## A practical debugging workflow

1. Run `node dist/cli.js check <file>` to rule out lexical and syntax errors.
2. Read the reported file and line before changing code.
3. Inspect the failing expression's input values and types.
4. If a function call fails, check its declared parameters and defaults.
5. Reduce the failing case to a short script and run it again.
6. Re-run `npm test` after changing the interpreter or language behavior.

## What is not implemented

The current release does not include a static analyzer that emits unused-variable or missing-return warnings. It also does not provide stable numeric diagnostic codes. Such capabilities must not be inferred from this runtime guide or from future-looking design notes.

## Related documentation

[CLI](06-cli.md) · [Architecture](10-architecture.md) · [FAQ](12-faq.md)

## Diagnostics in 1.1.0

When the source text is available through `run()` or `Interpreter.run(source)`, `OzvyxError.format()` includes the source line and a caret marker at the recorded token column. Lexer/parser errors retain UTF-16 offsets and ranges. Runtime locations are still incomplete for expressions whose AST nodes do not carry a complete source span; do not treat the caret as a complete source map.

Recursive user-function calls are limited by `Interpreter.maxCallDepth` (default 256). Exceeding the configured limit raises `OzvyxError` with the available call stack rather than exposing a raw JavaScript stack overflow.
