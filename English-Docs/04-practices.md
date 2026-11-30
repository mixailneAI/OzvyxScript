# Practical Practices

[Russian version](../Russian-Docs/04-practices.md) · [Project README](../README.md)

## Contents

- [Purpose](#purpose)
- [A basic script structure](#a-basic-script-structure)
- [Naming](#naming)
- [Small functions](#small-functions)
- [Working with numbers](#working-with-numbers)
- [Calculations in functions](#calculations-in-functions)
- [Numeric conditions](#numeric-conditions)
- [Working with text](#working-with-text)
- [Text helper functions](#text-helper-functions)
- [Reusing text](#reusing-text)
- [Conditions and branches](#conditions-and-branches)
- [Returning results](#returning-results)
- [Combining functions](#combining-functions)
- [One responsibility per function](#one-responsibility-per-function)
- [Validating input](#validating-input)
  - [Checking empty text](#checking-empty-text)
  - [Checking Boolean values](#checking-boolean-values)
  - [A small report](#a-small-report)
- [Separating data and logic](#separating-data-and-logic)
- [Debugging with output](#debugging-with-output)
  - [Temporary checks](#temporary-checks)
- [Small, repeatable changes](#small-repeatable-changes)
  - [Repeated calculations](#repeated-calculations)
  - [Repeated messages](#repeated-messages)
- [Testing and organizing scripts](#testing-and-organizing-scripts)
  - [Checking a script](#checking-a-script)
  - [Organizing by task](#organizing-by-task)
  - [Readability](#readability)
- [Final example](#final-example)

## Purpose

This chapter collects practical habits for writing clear, maintainable OzvyxScript programs. It is not a second syntax reference. The focus is on how to arrange code so that the next reader can understand what the script does and where to make a change.

## A basic script structure

A small script is easier to read when it has a predictable order:

1. declare input values and configuration;
2. define helper functions;
3. perform the main operation;
4. print or store the result.

```ozvx
let project = "OzvyxScript"
let version = 1

fn describe(name, currentVersion) {
  return name + " v" + currentVersion
}

let summary = describe(project, version)
print(summary)
```

This structure separates data from behavior and keeps the final action easy to find.

## Naming

Choose names that describe what a value represents or what a function does. `totalPrice`, `userName`, `makeReport`, and `isReady` are more informative than `x`, `tmp`, `doIt`, or `flag`.

Use one naming convention consistently. The examples in this project generally use `camelCase` for function and variable names, while module and file names may use lowercase words separated by underscores.

Avoid reusing a name for unrelated concepts. A variable called `count` should not later become a formatted message or a map of users.

## Small functions

A function should have a clear purpose and a manageable amount of logic. If a function calculates a value, validates input, formats a message, and writes a file, consider splitting those steps into smaller functions.

```ozvx
fn double(value) {
  return value * 2
}

fn addTen(value) {
  return value + 10
}

print(addTen(double(5)))
```

Small functions are easier to test and reuse. They also make errors easier to locate because each unit has fewer possible responsibilities.

## Working with numbers

Use names that explain the role of a number, especially when several values appear in the same expression.

```ozvx
let width = 12
let height = 8
let area = width * height

print(area)
```

Avoid unexplained constants scattered through the program. Give a value a name when it represents a configuration setting or a domain-specific quantity.

## Calculations in functions

Move reusable calculations into functions:

```ozvx
fn rectangleArea(width, height) {
  return width * height
}

print(rectangleArea(12, 8))
print(rectangleArea(5, 4))
```

This ensures that one implementation is used for every input. When the formula changes, it needs to be updated in one place.

## Numeric conditions

Keep numeric checks direct and readable:

```ozvx
fn isPositive(value) {
  return value > 0
}

fn classify(value) {
  if value > 100 {
    return "large"
  }
  if value > 0 {
    return "positive"
  }
  return "zero or negative"
}
```

Order multiple checks carefully. A broad condition placed before a more specific one can make the later branch unreachable.

## Working with text

Text is often used for names, messages, file paths, and reports. Keep source strings readable and avoid assembling long messages in a single complicated expression.

```ozvx
let serviceName = "gateway"
let state = "ready"
let message = serviceName + " is " + state
print(message)
```

For more involved transformations, use functions from the `text` module. See the [Standard Library Reference](08-standard-library.md#the-text-module).

## Text helper functions

A small helper can make repeated formatting consistent:

```ozvx
fn makeLabel(name) {
  return "Service: " + name
}

print(makeLabel("gateway"))
print(makeLabel("storage"))
```

Keep formatting logic in one function instead of copying the same string expression throughout the script.

## Reusing text

Store repeated phrases or labels in variables:

```ozvx
let prefix = "Build status: "
let ready = prefix + "ready"
let pending = prefix + "pending"

print(ready)
print(pending)
```

This also makes later changes safer: a shared phrase can be updated once.

## Conditions and branches

Use `if` and `else` for decisions. A branch should communicate the decision, not hide it in deeply nested expressions.

```ozvx
let enabled = true

if enabled {
  print("service enabled")
} else {
  print("service disabled")
}
```

When a branch is too long, move its work into a named function and keep the decision near the call site.

## Returning results

Prefer returning a value when the caller should decide what happens next:

```ozvx
fn statusText(isReady) {
  if isReady {
    return "ready"
  }
  return "not ready"
}

let status = statusText(true)
print(status)
```

A function that only prints is useful for simple output tasks, but a function that returns data is easier to combine with other operations.

## Combining functions

Functions can be composed by passing the result of one call into another:

```ozvx
fn calculate(value) {
  return value * 2
}

fn formatResult(value) {
  return "Result: " + value
}

print(formatResult(calculate(21)))
```

For complex expressions, use an intermediate variable to show each stage explicitly.

## One responsibility per function

A focused function should answer one question: calculate an area, test whether a value is valid, convert a name to a label, or build a report. A function may call other helpers, but its overall responsibility should still be clear.

For example, separate validation from formatting:

```ozvx
fn isValidPort(port) {
  return port > 0 && port <= 65535
}

fn portMessage(port) {
  if isValidPort(port) {
    return "Port is valid: " + port
  }
  return "Port is invalid"
}
```

## Validating input

Check values before using them in operations that require specific assumptions. A validation function makes the rule explicit:

```ozvx
fn isNonEmpty(value) {
  return value != ""
}

fn describeName(name) {
  if isNonEmpty(name) {
    return "User: " + name
  }
  return "User name is missing"
}
```

Use `is_null`, `is_text`, `is_int`, and related helpers when the distinction between types matters. Consult the [Error Guide](09-errors.md) for common runtime failures.

### Checking empty text

An empty string often means that a required name or label was not supplied. Handle that case explicitly:

```ozvx
fn name_or_unknown(name) {
  if name == "" {
    return "unknown"
  }
  return name
}

print(name_or_unknown("Ozvyx"))
print(name_or_unknown(""))
```

### Checking Boolean values

Use a Boolean parameter when a function should choose between two states:

```ozvx
fn state_text(enabled) {
  if enabled {
    return "on"
  }
  return "off"
}

print(state_text(true))
print(state_text(false))
```

This pattern is useful for status messages, reports, and user-facing output.

### A small report

Combine configuration, a helper function, and a formatting function to build a compact report:

```ozvx
let project = "OzvyxScript"
let version = 1
let ready = true

fn status_text(state) {
  if state {
    return "ready"
  }
  return "not ready"
}

fn build_report(name, current_version, state) {
  return name + " v" + current_version + " is " + status_text(state)
}

print(build_report(project, version, ready))
```

The output is `OzvyxScript v1 is ready`. Changing `ready` to `false` changes the status without requiring a change to either helper function.

## Separating data and logic

Keep configuration values near the beginning of a script and keep calculations in functions. This makes it easier to change input data without modifying the core algorithm.

```ozvx
let service = "gateway"
let port = 8080
let isEnabled = true

fn endpoint(name, number) {
  return name + ":" + number
}

if isEnabled {
  print(endpoint(service, port))
}
```

## Debugging with output

`print` is a straightforward way to inspect intermediate values:

```ozvx
let first = 2
let second = 3
let total = first + second

print(first)
print(second)
print(total)
```

Temporarily printing values is useful when locating a mistake. Remove noisy diagnostic output before treating the script as finished, or keep intentional reporting in a clearly named function.

### Temporary checks

Before passing a function result into a larger expression, print it once and inspect it. This helps distinguish an incorrect input from an incorrect condition or calculation. Remove temporary output after the problem has been located, unless it is intended to be part of the script's report.

## Small, repeatable changes

Make one logical change at a time. After each change:

1. run the script;
2. compare the output with the expected result;
3. inspect any reported file and line;
4. keep or revert the change before moving on.

This short feedback loop is usually more effective than changing many unrelated parts before running the program.

### Repeated calculations

When the same calculation appears several times, place it in one function rather than copying the expression:

```ozvx
let width = 8
let height = 4

fn area(w, h) {
  return w * h
}

print(area(width, height))
print(area(width, height))
```

If the formula changes, update one function instead of every call site.

### Repeated messages

The same principle applies to text. A helper function keeps the format consistent while allowing the name to vary:

```ozvx
fn ready_message(name) {
  return name + " is ready"
}

print(ready_message("Ozvyx"))
print(ready_message("Docs"))
```

## Testing and organizing scripts

Give files names that describe their purpose, such as `report.ozvx`, `data_cleanup.ozvx`, or `text_processing.ozvx`. Avoid names such as `final2.ozvx` or `test1.ozvx` once a script becomes part of a project.

Keep reusable functions in modules and export only the names that other files need. Imports are resolved relative to the importing file. For the exact module syntax, see the [Syntax Reference](07-syntax-reference.md#modules-and-imports).

Before committing, run:

```bash
npm test
```

The test command verifies the language fixtures, runtime regressions, and every example in the repository.

### Checking a script

Run the file from the directory that contains it, or pass the correct relative or absolute path:

```bash
node dist/cli.js run script.ozvx
node dist/cli.js run report.ozvx
```

When a file cannot be found, inspect the current directory and its contents with `pwd` and `ls -la`. Use `node dist/cli.js check script.ozvx` to validate syntax without executing the program.

### Organizing by task

When a project contains several independent operations, keep them in separate files or modules. A small project might use `math.ozvx` for calculations, `report.ozvx` for output, and `validate.ozvx` for input checks. Export only the functions that other modules need.

### Readability

Readable source is easier to verify and safer to change. Prefer descriptive names, short functions, explicit checks, and a visible separation between data and actions. These practices are not merely stylistic: they reduce the time needed to locate mistakes and understand the effect of a change.

## Final example

The following example combines configuration, validation, calculation, and formatting:

```ozvx
let projectName = "OzvyxScript"
let currentVersion = 1
let isReady = true

fn statusText(state) {
  if state {
    return "ready"
  }
  return "not ready"
}

fn makeReport(name, version, state) {
  return name + " v" + version + " is " + statusText(state)
}

print(makeReport(projectName, currentVersion, isReady))
```

The code keeps configuration at the top, places reusable behavior in functions, and performs the final output in one visible statement. This is a useful default shape for small automation scripts.

## Related documentation

[Language and syntax](05-language.md) · [Syntax reference](07-syntax-reference.md) · [Standard library](08-standard-library.md)
