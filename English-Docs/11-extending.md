# Extending and Embedding OzvyxScript

[Русская версия](../Russian-Docs/11-extending.md) · [Project README](../README.md)

## Contents

- [Choose an extension layer](#choose-an-extension-layer)
- [Write a user module](#write-a-user-module)
- [Export a small public API](#export-a-small-public-api)
- [Embed the interpreter in JavaScript](#embed-the-interpreter-in-javascript)
- [Pass host values to a script](#pass-host-values-to-a-script)
- [Read results and handle errors](#read-results-and-handle-errors)
- [Register a built-in function](#register-a-built-in-function)
- [Security boundaries](#security-boundaries)

## Choose an extension layer

There are three practical extension layers:

1. **OzvyxScript modules** for reusable functions and data that can be expressed in the language.
2. **JavaScript/TypeScript embedding** when a host application needs to create an interpreter, seed globals, run source, and read results.
3. **Runtime changes** when the language needs a new built-in function or a genuine syntax/runtime capability.

Start with a user module. It is easier to maintain and does not require changes to the interpreter.

## Write a user module

Create `string_tools.ozvx`:

```ozvx
export fn normalize_name(value) {
  return text.trim(value)
}

fn is_valid_name(value) {
  return len(value) > 0
}

export fn validate_name(value) {
  if is_valid_name(value) {
    return ok(normalize_name(value))
  }
  return fail("name must not be empty")
}
```

Import only the names that should be part of the caller's dependency:

```ozvx
import { normalize_name, validate_name } from "./string_tools.ozvx"
print(normalize_name("  Ada  "))
```

A file module path is relative to the importing source file. A module's non-exported declarations remain private to its module environment.

## Export a small public API

Keep internal helpers private and export only stable operations. This allows implementation details to change without requiring every importer to change. Avoid creating large modules that mix unrelated file, text, and application logic.

Module state persists for the lifetime of the interpreter instance because successfully initialized modules are cached. Treat exported stateful operations as shared state and document their side effects.

## Embed the interpreter in JavaScript

The package exposes top-level `run` and `check` helpers and the `Interpreter` class:

```js
import { Interpreter, run, check } from "ozvyxscript";

check('print("syntax only")');
const answer = run("let value = 6 * 7\nvalue", {
  file: "calculation.ozvx"
});
console.log(answer); // 42

const interpreter = new Interpreter({
  file: "embedded.ozvx",
  basePath: process.cwd()
});
interpreter.run('print("ready")');
```

`run(source, options)` creates an interpreter for one execution. Use an `Interpreter` instance when the host needs to seed or inspect globals or reuse a module cache.

## Pass host values to a script

Use `setVariable(name, value, isConst)` to define a global binding and `getVariable(name)` to read one:

```js
const interpreter = new Interpreter({ file: "host.ozvx" });
interpreter.setVariable("accountName", "Ada");
interpreter.setVariable("retryLimit", 3, true);

interpreter.run(`
  let message = "Hello, " + accountName
  let retries = retryLimit
`);

console.log(interpreter.getVariable("message"));
```

Use supported JavaScript primitives (`string`, `number`, `boolean`, and `null`) for host-provided values. `undefined` is rejected; use `null` to represent the language's null value. Complex tagged runtime values should be created by the script unless the host intentionally implements the runtime representation.

## Read results and handle errors

`Interpreter.run(sourceOrProgram)` returns the value produced by the last top-level statement. A declaration or statement without a value usually returns `null`. `getVariable` throws if the requested global name does not exist.

Catch language errors at the host boundary:

```js
import { Interpreter } from "ozvyxscript";

const interpreter = new Interpreter({ file: "automation.ozvx" });
try {
  const result = interpreter.run('let value = missing_name\nvalue');
  console.log(result);
} catch (error) {
  if (typeof error.format === "function") {
    console.error(error.format());
  } else {
    console.error(error);
  }
}
```

## Register a built-in function

The current implementation registers built-ins internally through `compiler/builtins.mjs` and standard-library functions through `compiler/stdlib.mjs`. There is no public plugin-registration API in v1.0.

When changing the runtime, implement the callable, add its entry to `compiler/callables.mjs` with the correct minimum and maximum arity, validate its argument types and return value, add positive and negative tests, and document it in [the standard-library reference](08-standard-library.md). Keep host-specific work out of the parser unless the language grammar itself must change.

## Security boundaries

The interpreter is not a sandbox. The `io` module accesses the filesystem and the `env` module reads or writes the Node.js process environment. An embedding application must decide whether user-authored scripts are trusted and which capabilities it is willing to expose. Do not execute untrusted scripts in the same process under the assumption that the language runtime isolates them.

## Related documentation

[Standard library](08-standard-library.md) · [Errors and diagnostics](09-errors.md) · [Architecture](10-architecture.md)

## Registering a host module (1.1.0)

A host application can register a module before running the script:

```js
import { Interpreter, hostBuiltin } from "ozvyxscript";

const interpreter = new Interpreter();
interpreter.registerModule("host", {
  kind: "map",
  data: Object.assign(Object.create(null), {
    add: hostBuiltin("host.add", args => args[0] + args[1], 2, 2)
  })
});
interpreter.run('import host\nprint(host.add(20, 22))');
```

Host modules use the current runtime tagged-value representation. The host is responsible for input validation, side effects, resource limits and exception mapping. Do not register untrusted functions or treat module registration as a sandbox. Standard-library module names are reserved.

## OzvyxGame

See [`libraries/ozvyx-game/README.md`](../libraries/ozvyx-game/README.md) and [API reference](../libraries/ozvyx-game/API.md). It is a browser-only Canvas 2D adapter with synchronous OzvyxScript callbacks.
