# Migration Guide

[Русская версия](../Russian-Docs/14-migration.md) · [Project README](../README.md)

## Contents

- [When migration is needed](#when-migration-is-needed)
- [Moving from `1.0.0 Beta` to `1.0.0 Release`](#moving-from-100-beta-to-100-release)
- [Moving from 0.x development snapshots to 1.0.0](#moving-from-0x-development-snapshots-to-100)
- [Function argument validation](#function-argument-validation)
- [Named function values](#named-function-values)
- [Module and runtime behavior](#module-and-runtime-behavior)
- [Migration checklist](#migration-checklist)
- [Compatibility within 1.x](#compatibility-within-1x)
- [Rollback](#rollback)

## When migration is needed

A migration is needed when a project moves from an earlier development snapshot or adopts a release that intentionally changes language or runtime behavior. The 1.0.0 release freezes the documented grammar. For future versions in the 1.x line, existing documented programs are expected to remain compatible.

The repository's 0.x material describes development state and plans rather than a guaranteed published compatibility line. Treat scripts written against those snapshots as source to review, not as code covered by a formal 0.x-to-1.0 compatibility promise.

## Moving from `1.0.0 Beta` to `1.0.0 Release`

The Release build fixes several semantics before the stable contract is frozen:

1. **Redeclarations.** Repeating `let`/`const`/`fn`/`record`/`choice` in the same scope now raises an error. Use `name = value` to update a binding; child-scope shadowing remains allowed.
2. **Choice namespaces.** Prefer `Result.Ok(value)` and `Result.None`. The short `Ok(value)` form remains while its name does not collide with another binding. `on Result.Ok(value)` patterns verify both Choice type and variant.
3. **Escape sequences.** Unknown escapes now raise an error. Use `\\` for a literal backslash (for example, `C:\\temp`).
4. **Unicode text.** `len(text)` counts Unicode code points; `text.reverse(text)` no longer breaks surrogate pairs. `text.find` continues to return a UTF-16 code-unit offset.
5. **Diagnostics.** Lexer tokens include `line`, `column`, `start`, and `end`; positions use UTF-16 code units, `column` is one-based, `start` is zero-based, and `end` is exclusive.

Run `npm test` on a preserved Beta checkout before upgrading. After migration, run `node dist/cli.js check <file>` and execute real scenarios: syntax checking does not detect unresolved names or runtime errors.

## Moving from 0.x development snapshots to 1.0.0

Compare each script with the normative [syntax reference](07-syntax-reference.md). The most reliable migration process is to run `check`, correct syntax differences, then run the script and verify its behavior with representative input.

### Variable and function declarations

The current declaration forms are `let` / `const` and named `fn` declarations:

```ozvx
let count = 3
const label = "items"

fn describe(value) {
  return label + ": " + str(value)
}
```

Do not assume that draft syntax mentioned in older development notes is supported. The current syntax reference is authoritative.

### Loop semantics

OzvyxScript uses `until`, whose body repeats while the condition is false:

```ozvx
let index = 0
until index >= 5 {
  print(index)
  index += 1
}
```

When migrating from a loop construct whose condition meant “continue while true,” invert the condition carefully and verify boundary cases such as zero iterations and the final iteration.

## Function argument validation

Version 1.0 validates argument counts for user-defined functions and callable runtime values. Calls that previously relied on ignored extra arguments or missing required arguments now fail explicitly.

```ozvx
fn greet(name, suffix = "!") {
  return "Hello, " + name + suffix
}

greet("Ada")       # valid
greet("Ada", ".")  # valid
greet("Ada", "!", "?") # rejected: too many arguments
```

Audit each call against its declaration. A parameter with a default can be omitted, but every required positional parameter must be supplied. Default expressions are evaluated in declaration order.

## Named function values

Standard-library operations such as `list.map` and `list.filter` accept callable values. In v1.0, pass a named function:

```ozvx
fn is_positive(value) {
  return value > 0
}

let positives = list.filter([-1, 0, 2, 5], is_positive)
```

Anonymous function expressions are not part of the v1.0 grammar. If an older local example used an inline `fn(...) { ... }` callback, extract it into a named top-level function and pass the function name.

## Module and runtime behavior

Review code that imports file modules. Paths are resolved relative to the importing module. Only exported names are available to an importer. Successful modules are cached by an interpreter instance, and circular imports are reported.

Runtime diagnostics include file and line information when available. Code that parsed successfully may still fail at runtime because of undeclared variables, invalid types, collection bounds, or incorrect arity; use `check` and then execute tests to cover both stages.

## Migration checklist

1. Keep a version-control snapshot of the current project.
2. Read the current [syntax reference](07-syntax-reference.md) and [standard-library reference](08-standard-library.md).
3. Run `node dist/cli.js check <file>` for every script.
4. Replace unsupported draft syntax; use named functions for callbacks.
5. Review every function and built-in call for required/default/extra arguments.
6. Verify imported module paths and explicit exports.
7. Run representative scripts and compare outputs with expected results.
8. Run `npm test` when working from the OzvyxScript repository.

## Compatibility within 1.x

The syntax reference defines the supported language contract. A 1.x MINOR release may add compatible capabilities; a PATCH release may fix defects or improve diagnostics. Existing documented behavior must not be removed or changed incompatibly within the 1.x line. Any future deprecation policy will be documented before a construct is removed; v1.0 does not implement automatic deprecation warnings.

## Rollback

Use version control to restore both source files and package metadata to the last known good revision. If the project consumes OzvyxScript as an npm dependency, pin the exact version during incident recovery rather than relying on a floating range. Re-run the project's regression tests after rollback.

## Related documentation

[Syntax reference](07-syntax-reference.md) · [Errors and diagnostics](09-errors.md) · [Changelog](13-changelog.md)

## Migrating from 1.0.0 to the 1.1.0 candidate

Existing source programs are intended to remain valid. Review these runtime limits before adoption:

- `Interpreter.maxCallDepth` defaults to 256.
- `Interpreter.maxRangeItems` defaults to 1,000,000.
- `input(prompt)` keeps trimming trailing whitespace; use `input(prompt, true)` to retain it.
- `io.read_lines(path)` keeps the historical final-empty-line shape; use `io.read_lines(path, true)` to remove the terminal empty item.
- `int(value)` and `float(value)` retain prefix parsing; pass `true` as the second argument for strict whole-string validation.
- CLI program arguments are available only after `--` through `env.args` / `env.arg()`.
- Host extension registration is additive and intended for trusted code.

The 1.1.0 normative delta is in [`spec/OzvyxScript-Language-Specification-1.1.0-EN.md`](../spec/OzvyxScript-Language-Specification-1.1.0-EN.md).
