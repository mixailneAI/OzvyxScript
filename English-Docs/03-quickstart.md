# Quickstart

[Русская версия](../Russian-Docs/03-quickstart.md) · [Project README](../README.md)

## Contents

- [Requirements](#requirements)
- [Get the project](#get-the-project)
- [Run the first script](#run-the-first-script)
- [Understanding the first script](#understanding-the-first-script)
- [Variables and expressions](#variables-and-expressions)
- [Reusing values](#reusing-values)
- [Functions and default parameters](#functions-and-default-parameters)
- [Returning a result](#returning-a-result)
- [Conditions and loops](#conditions-and-loops)
- [Checking multiple conditions](#checking-multiple-conditions)
- [A small practical script](#a-small-practical-script)
- [Changing input data](#changing-input-data)
- [Lists and standard-library functions](#lists-and-standard-library-functions)
- [Modules](#modules)
- [Check syntax and diagnose errors](#check-syntax-and-diagnose-errors)
- [File not found](#file-not-found)
- [Missing CLI entry point](#missing-cli-entry-point)
- [Organizing files](#organizing-files)
- [Reproducibility](#reproducibility)
- [Small changes](#small-changes)
- [Working with the repository](#working-with-the-repository)
- [Verifying after a commit](#verifying-after-a-commit)
- [Keeping the working tree clean](#keeping-the-working-tree-clean)
- [Debugging simple scripts](#debugging-simple-scripts)
- [Separating logic](#separating-logic)
- [Naming](#naming)
- [Minimal command set](#minimal-command-set)
- [Completing the quickstart cycle](#completing-the-quickstart-cycle)
- [Next steps](#next-steps)

## Requirements

Use Node.js 20 or newer and npm. The runtime has no third-party dependencies. Verify the environment:

```bash
node --version
npm --version
```

## Get the project

```bash
git clone https://github.com/mixailneAI/OzvyxScript.git
cd OzvyxScript
npm install
npm run build
```

`npm run build` runs the repository's verification script. It checks required files, documentation completeness, package metadata, and JavaScript syntax; it does not transpile source files.

## Run the first script

Create `hello.ozvx`:

```ozvx
let message = "Hello, OzvyxScript!"
print(message)
```

Execute it:

```bash
node dist/cli.js run hello.ozvx
```

The output is:

```text
Hello, OzvyxScript!
```

## Understanding the first script

The file contains one statement: `print` writes the text value to standard output. The quotation marks delimit the text literal; without them, the parser would interpret the word as an identifier or another language construct.

The first run confirms three things: the `.ozvx` file is readable, the CLI accepts the supplied path, and the result reaches the terminal. Change the text and run the file again to practice the basic edit–run–inspect cycle.

## Variables and expressions

Declare a variable with `let` and a constant with `const`:

```ozvx
let width = 8
const height = 5
let area = width * height
print(area)
```

An existing variable can be reassigned, but a constant cannot. Expressions support arithmetic, comparison, logical operators, and string concatenation. See the [language guide](05-language.md) and the complete [syntax reference](07-syntax-reference.md).

## Reusing values

Store a value in a variable when it is needed more than once. This avoids duplicated literals and gives important values a name:

```ozvx
let application = "Ozvyx"
let state = "ready"
let message = application + " " + state

print(message)
```

An intermediate variable is also useful while debugging because it lets you inspect the value produced by one stage before passing it to the next.

## Functions and default parameters

Functions are declared with `fn` and return a value with `return`:

```ozvx
fn rectangle_area(width, height = 1) {
  return width * height
}

print(rectangle_area(8))
print(rectangle_area(8, 5))
```

Default values are positional. A parameter without a default remains required, even when it follows a parameter with a default. Calls with too few or too many arguments fail with a source-aware language error.

## Returning a result

A function can return a value instead of printing directly. The caller can then decide whether to print it, combine it with another value, or pass it to another function:

```ozvx
fn make_greeting(name) {
  return "Hello, " + name
}

let greeting = make_greeting("Ozvyx")
print(greeting)
```

## Conditions and loops

```ozvx
fn describe_score(score) {
  if score >= 90 {
    return "excellent"
  } else if score >= 60 {
    return "passed"
  } else {
    return "try again"
  }
}

let count = 0
until count >= 3 {
  print(count)
  count += 1
}
```

The `until` loop repeats while its condition is false. The language also provides `for` and `repeat`; `break` and `continue` control loop execution. Consult the [syntax reference](07-syntax-reference.md) for exact forms.

## Checking multiple conditions

Use `else if` when a value must be classified by several mutually exclusive conditions. Put the most specific conditions first:

```ozvx
fn classify_score(score) {
  if score >= 90 {
    return "excellent"
  } else if score >= 60 {
    return "passed"
  } else {
    return "try again"
  }
}

print(classify_score(75))
```

## A small practical script

The following script combines configuration, a named helper function, and a conditional:

```ozvx
let project = "OzvyxScript"
let version = 1
let is_ready = true

fn describe(name, current_version) {
  return name + " v" + current_version
}

if is_ready {
  print(describe(project, version) + " is ready")
} else {
  print(project + " is not ready")
}
```

## Changing input data

Keep input values near the beginning of a small script. You can then change the data without editing the logic below it. Re-run the same file after changing one input and compare the output; this makes the effect of the change easy to understand.

## Lists and standard-library functions

A named function can be passed as a value to a standard-library function:

```ozvx
import list

fn is_even(value) {
  return value % 2 == 0
}

let numbers = list.range(1, 7)
let even_numbers = list.filter(numbers, is_even)
print(even_numbers)
```

OzvyxScript v1.0 supports named function values. Anonymous function expressions are not part of the language syntax.

## Modules

Create `greetings.ozvx`:

```ozvx
export fn greet(name) {
  return "Hello, " + name
}
```

Import the exported function from a script in the same directory:

```ozvx
import { greet } from "./greetings.ozvx"
print(greet("Ada"))
```

File-module paths are resolved relative to the importing module. Only explicitly exported names can be imported. Standard-library modules, such as `math`, `text`, `list`, `map`, `io`, `json`, `time`, and `env`, are imported by module name.

## Check syntax and diagnose errors

Use `check` to tokenize and parse a file without executing it:

```bash
node dist/cli.js check hello.ozvx
```

The interpreter reports the source file, line, description, and (for nested function calls) a language-level call stack when available. The CLI accepts exactly one file path for `run` and `check`; forwarding command-line arguments into a script is not supported in v1.0.

## File not found

When the CLI cannot read a supplied path, first check the current directory and the exact file name:

```bash
pwd
ls -la
```

A relative path is resolved from the directory where the CLI process was started. You can either change to the directory containing the script or pass the correct path to it.

## Missing CLI entry point

A repository checkout for v1.0.0 already contains `dist/cli.js`. The `npm run build` command verifies the repository; it does not generate or compile the CLI. If the entry point is missing, restore it from the repository or obtain a clean checkout, then run `npm run check` and retry.

## Organizing files

Give each source file a name that describes its task, such as `hello.ozvx`, `variables.ozvx`, `functions.ozvx`, or `report.ozvx`. Avoid names such as `test1.ozvx` and `final2.ozvx` once a file becomes part of a project; those names stop communicating intent as the project grows.

## Reproducibility

A script should not depend on hidden conditions. Declare configuration values in the source or make the required input explicit. Keep file paths and external capabilities visible so another developer can understand how to run the same operation.

## Small changes

Make one logical change at a time. Run the script after that change, inspect the output, and keep or revert the change before starting unrelated work. This makes regressions easier to locate.

## Working with the repository

Use Git to keep a reviewable history. Before committing, inspect the changed files and run the relevant examples or tests. For the complete project, use:

```bash
npm test
```

## Verifying after a commit

A commit records the current state; it does not replace verification. Run the test suite after the commit when preparing a release or checking a clean checkout:

```bash
npm test
```

The command should finish with zero failures and zero skipped language fixtures.

## Keeping the working tree clean

Use `git status --short` to see uncommitted changes. Remove temporary output files from the repository and make sure generated test data is not mistaken for source code. A clean working tree makes it easier to identify exactly what will be published.

## Debugging simple scripts

Start with the smallest input that reproduces the problem. Print intermediate values with `print`, check their types with `type`, and verify the branch conditions. Remove temporary diagnostic output when it is no longer useful.

## Separating logic

Keep input and configuration separate from calculations. Put repeated operations in named functions and keep the final execution flow short. This lets a reader find the data, the rules, and the final action without searching through one long block.

## Naming

Choose names that describe the role of a value or the action of a function. For example, `user_name` communicates more than `x`, and `calculate_total` communicates more than `do_it`. Use one naming convention consistently within a project.

## Minimal command set

From the repository root, these commands cover the ordinary development loop:

```bash
node dist/cli.js --version
node dist/cli.js check examples/hello.ozvx
node dist/cli.js run examples/hello.ozvx
npm test
```

## Completing the quickstart cycle

The quickstart is complete when Node.js and the repository checks work, the CLI reports its version, a script can be created and executed, and a runtime or syntax error can be located from its diagnostic. From here, continue with the [language guide](05-language.md), the [syntax reference](07-syntax-reference.md), and the [standard library reference](08-standard-library.md).

## Next steps

- [Installation and setup](02-installation.md)
- [Practical practices](04-practices.md)
- [CLI reference](06-cli.md)
- [Standard library](08-standard-library.md)
- [Error handling](09-errors.md)
- [Embedding and extension](11-extending.md)

## Related documentation

[Language overview](01-overview.md) · [Language and syntax](05-language.md) · [Syntax reference](07-syntax-reference.md)

## Passing command-line arguments

In 1.1.0, use `--` to separate interpreter arguments from program arguments:

```bash
ozvyx run app.ozvx -- source.json result.json
```

```ozvx
import env
print(env.args)
print(env.arg(0, "source.json"))
```

## Running the Breakout game sample

The browser-only sample is in `examples/games/breakout/`. Follow its [run instructions](../examples/games/breakout/README.md).
