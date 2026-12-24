# Standard Library

[Russian version](../Russian-Docs/08-standard-library.md) · [Project README](../README.md)

The standard library ships with OzvyxScript. Its functions are available without installing third-party packages. This chapter describes the 1.0.0 runtime API and the compatible additions introduced by the 1.1.0 review candidate.

## Contents

- [Using the library](#using-the-library)
- [Global built-ins](#global-built-ins)
- [The `math` module](#the-math-module)
- [The `text` module](#the-text-module)
- [The `list` module](#the-list-module)
- [The `map` module](#the-map-module)
- [The `io` module](#the-io-module)
- [The `json` module](#the-json-module)
- [The `time` module](#the-time-module)
- [The `env` module](#the-env-module)
- [The `path` module](#the-path-module)
- [Module summary](#module-summary)

## Using the library

Global built-ins are available in every script:

```ozvx
let value = 42
print(value)
```

Standard-library modules must be imported by name:

```ozvx
import math
import text

print(math.sqrt(16))
print(text.upper("ozvyx"))
```

All callable built-ins validate their accepted argument count before evaluating call arguments. The exact ranges are listed below.

## Global built-ins

### Output: `print`

`print` writes its arguments to standard output, separated by spaces, followed by a newline. It accepts zero or more arguments:

```ozvx
print("Hello")
print(42)
print(true)
print("x =", 10, "y =", 20)
```

### Length: `len`

`len(value)` returns the number of Unicode code points in a string, the number of elements in a list, or the number of entries in a map:

```ozvx
print(len("ozvyx"))
print(len([1, 2, 3]))
print(len({"a": 1, "b": 2}))
```

It accepts exactly one argument. Other value types produce a language error.

### Type name: `type`

`type(value)` returns the runtime type name as text:

```ozvx
print(type(42))
print(type(3.14))
print(type("text"))
print(type(true))
print(type([1, 2]))
print(type({"a": 1}))
print(type(null))
```

The common results are `Int`, `Float`, `Text`, `Bool`, `List`, `Map`, and `Null`. Integer-valued numbers are reported as `Int` because the JavaScript runtime uses one numeric representation.

### Type conversions

| Function | Behavior | Accepted arguments |
|---|---|---:|
| `str(value)` | Converts a value to its string representation. | 1 |
| `int(value, strict = false)` | Converts a number by truncating its fractional part, parses an integer string, or converts a Boolean to `1`/`0`. Strict mode validates the complete string. | 1–2 |
| `float(value, strict = false)` | Converts a number or parses a numeric string; Boolean values become `1` or `0`. Strict mode validates the complete finite decimal/exponent string. | 1–2 |
| `bool(value)` | Converts using OzvyxScript truthiness rules. | 1 |

Examples:

```ozvx
print(str(42))
print(int("123"))
print(int(3.9))
print(int(true))
print(float("3.14"))
print(bool("text"))
```

By default, `int`/`float` preserve 1.0.0 prefix parsing, so text such as `"12px"` is accepted as `12` by `int`. Pass `true` as the second argument to require the entire trimmed string to match a decimal number. An invalid conversion causes a runtime error. `bool` returns `false` for `false`, `null`, numeric zero, an empty string, an empty list, and an empty map; other values are truthy.

### Type predicates

All predicates accept exactly one value:

| Function | Returns `true` when |
|---|---|
| `is_int(value)` | The value is a number with no fractional part. |
| `is_float(value)` | The value is a number with a fractional part. |
| `is_text(value)` | The value is a string. |
| `is_bool(value)` | The value is a Boolean. |
| `is_null(value)` | The value is `null`. |
| `is_list(value)` | The value is a list. |
| `is_map(value)` | The value is a map. |

Examples:

```ozvx
print(is_int(42))
print(is_float(3.14))
print(is_text("hello"))
print(is_list([1, 2]))
print(is_map({"a": 1}))
```

`none` is not `null`; it is a `Maybe` value.

### Input: `input`

`input()` reads one line from standard input. An optional prompt is written before waiting for input:

```ozvx
let name = input("What is your name? ")
print("Hello, " + name)
```

It accepts zero to two arguments. `input(prompt, true)` preserves trailing whitespace; the default keeps the 1.0.0 `trimEnd()` behavior. Input is read synchronously from process stdin. The 1.1.0 runtime buffers unread bytes between calls and supports long lines, UTF-8 boundaries, LF, CRLF, lone CR and a final line without a line terminator.

### Errors and assertions

`error(message)` raises a runtime error with the supplied message:

```ozvx
fn divide(a, b) {
  if b == 0 {
    error("division by zero")
  }
  return a / b
}
```

`assert(condition)` raises an error when the condition is false-like. An optional second argument supplies the message:

```ozvx
assert(2 + 2 == 4, "math is broken")
assert(1 > 2, "this assertion fails")
```

`error` accepts exactly one argument; `assert` accepts one or two.

### Result constructors

The built-ins `some(value)`, `ok(value)`, and `fail(value)` create `Maybe` and `Outcome` values. Each accepts exactly one argument. The `none` value is a literal and does not require a function call.

See [Maybe and Outcome](07-syntax-reference.md#maybe-and-outcome) for pattern-matching examples.

## The `math` module

Import the module with:

```ozvx
import math
```

### Constants

- `math.pi` — the value of π.
- `math.e` — the base of natural logarithms.

### Functions

| Function | Arguments | Description |
|---|---:|---|
| `math.abs(value)` | 1 | Absolute value. |
| `math.sqrt(value)` | 1 | Square root. |
| `math.pow(base, exponent)` | 2 | Exponentiation. |
| `math.floor(value)` | 1 | Round down to an integer. |
| `math.ceil(value)` | 1 | Round up to an integer. |
| `math.round(value)` | 1 | Round to the nearest integer using JavaScript `Math.round`. |
| `math.sin(value)` | 1 | Sine; input is in radians. |
| `math.cos(value)` | 1 | Cosine; input is in radians. |
| `math.tan(value)` | 1 | Tangent; input is in radians. |
| `math.random()` | 0 | Random number in the range `[0, 1)`. |
| `math.random_int(min, max)` | 2 | Random integer from `min` through `max`, inclusive. |

```ozvx
import math

print(math.abs(-5))
print(math.sqrt(16))
print(math.pow(2, 10))
print(math.sin(math.pi / 2))
print(math.random_int(1, 100))
```

The mathematical functions delegate to JavaScript's `Math` implementation. Domain and numeric edge cases therefore follow JavaScript behavior. `math.random_int(min, max)` specifically requires integer bounds and rejects a minimum greater than the maximum.

## The `text` module

Import it with `import text`.

| Function | Arguments | Description |
|---|---:|---|
| `text.upper(value)` | 1 | Converts text to uppercase. |
| `text.lower(value)` | 1 | Converts text to lowercase. |
| `text.contains(value, search)` | 2 | Checks whether a substring exists. |
| `text.find(value, search)` | 2 | Returns the first substring index, or `-1`. |
| `text.starts_with(value, prefix)` | 2 | Checks the prefix. |
| `text.ends_with(value, suffix)` | 2 | Checks the suffix. |
| `text.trim(value)` | 1 | Removes whitespace at both ends. |
| `text.replace(value, search, replacement)` | 3 | Replaces all occurrences of the search string. |
| `text.repeat(value, count)` | 2 | Repeats the string the given number of times. |
| `text.reverse(value)` | 1 | Reverses Unicode code points without splitting surrogate pairs; grapheme clusters are not preserved as units. |
| `text.split(value, separator)` | 2 | Splits text and returns a list. |
| `text.join(list, separator)` | 2 | Joins a list's elements into a string. |

Examples:

```ozvx
import text

print(text.upper("ozvyx"))
print(text.contains("ozvyx script", "vyx"))
print(text.replace("hello world", "world", "ozvyx"))
print(text.split("a,b,c", ","))
print(text.join(["a", "b", "c"], "-"))
```

The operations use JavaScript string methods. In particular, `reverse` is not grapheme-cluster aware, and `join` expects a list value.

## The `list` module

Import it with `import list`.

### Creation

`list.range(start, end)` returns numbers starting at `start` and stopping before `end`. `list.range(start, end, step)` uses the supplied step. All arguments must be finite numbers, and `step` must not be zero. Negative steps support descending ranges; if the step points away from the end value, the result is an empty list:

```ozvx
print(list.range(0, 5))
print(list.range(1, 10, 2))
```

The first argument is included and the end is excluded.

### Search

| Function | Arguments | Description |
|---|---:|---|
| `list.contains(items, value)` | 2 | Checks whether a value is present using OzvyxScript equality. |
| `list.index(items, value)` | 2 | Returns the first matching index, or `-1`. |

### Transformations

`list.map(items, function)` calls the named function with each item and returns a new list. `list.filter(items, function)` returns items for which the function result is truthy. `list.reduce(items, function, initial)` calls the function with the accumulator and each item:

```ozvx
fn double(value) {
  return value * 2
}

fn is_even(value) {
  return value % 2 == 0
}

fn add(accumulator, value) {
  return accumulator + value
}

print(list.map([1, 2, 3], double))
print(list.filter([1, 2, 3, 4], is_even))
print(list.reduce([1, 2, 3], add, 0))
```

The callback must be a callable OzvyxScript value. Named function declarations can be passed directly; anonymous function expressions are not supported by the language grammar.

### Aggregation and ordering

| Function | Arguments | Description |
|---|---:|---|
| `list.sum(items)` | 1 | Sums list elements. |
| `list.min(items)` | 1 | Returns the smallest numeric element; an empty list raises a runtime error. |
| `list.max(items)` | 1 | Returns the largest numeric element; an empty list raises a runtime error. |
| `list.reverse(items)` | 1 | Returns a reversed copy. |
| `list.sort(items)` | 1 | Returns a numerically sorted copy. |

The aggregation and sorting functions expect numeric list contents. `reverse` and `sort` return new lists; they do not mutate the input list.

### List instance methods

List values also expose methods that mutate the existing list:

| Method | Arguments | Description |
|---|---:|---|
| `items.push(value)` | 1 | Appends one value and returns `null`. |
| `items.pop()` | 0 | Removes and returns the last value; returns `null` for an empty list. |
| `items.remove_at(index)` | 1 | Removes and returns the value at a valid zero-based index. |

These methods are different from `list.reverse` and `list.sort`, which return new list values. Indexes passed to `remove_at` must be integers within the list's current bounds.

## The `map` module

Import it with `import map`.

### Reading data

| Function | Arguments | Description |
|---|---:|---|
| `map.keys(value)` | 1 | Returns a list of map keys. |
| `map.values(value)` | 1 | Returns a list of map values. |
| `map.has(value, key)` | 2 | Checks whether a key exists. |
| `map.get(value, key)` | 2 | Returns a value or `null` when missing. |
| `map.get(value, key, fallback)` | 3 | Returns the fallback when the key is missing. |

### Copying and combining

`map.set`, `map.remove`, and `map.merge` return new maps. They do not mutate the input maps:

```ozvx
import map

let original = {"a": 1}
let changed = map.set(original, "b", 2)
let withoutA = map.remove(changed, "a")
let merged = map.merge(changed, {"c": 3})

print(original)
print(changed)
print(withoutA)
print(merged)
```

`map.merge(first, second)` uses values from the second map when a key appears in both maps. Keys are stored safely, including strings such as `__proto__` and `constructor`.

The module-level helpers are non-mutating. Map values also expose instance methods that update the existing map:

| Method | Arguments | Description |
|---|---:|---|
| `value.has(key)` | 1 | Returns whether the key exists. |
| `value.get(key)` | 1 | Returns the value or `null` when missing. |
| `value.get(key, fallback)` | 2 | Returns the fallback when the key is missing. |
| `value.set(key, item)` | 2 | Stores a value and returns `null`. |
| `value.remove(key)` | 1 | Deletes a key and returns `null`. |

Use the module-level `map.set` / `map.remove` when you need a new map without changing the original; use instance methods when in-place mutation is intended.

## The `io` module

Importing `io` exposes synchronous filesystem operations. File paths are resolved by Node.js relative to the process current working directory, not automatically relative to the `.ozvx` file.

| Function | Arguments | Description |
|---|---:|---|
| `io.read_file(path)` | 1 | Reads a UTF-8 file and returns its contents as text. Node.js replaces malformed UTF-8 sequences with U+FFFD rather than rejecting the file. |
| `io.read_lines(path, removeTerminalEmpty = false)` | 1–2 | Reads UTF-8 text, normalizes LF/CRLF/CR and returns a List of lines. The optional Boolean removes one final empty element. |
| `io.write_file(path, content)` | 2 | Writes UTF-8 text, replacing an existing file. |
| `io.append_file(path, content)` | 2 | Appends the content followed by a newline. |
| `io.exists(path)` | 1 | Checks whether a path exists. |
| `io.remove(path)` | 1 | Removes a file. |

```ozvx
import io

if io.exists("data.txt") {
  let content = io.read_file("data.txt")
  print(content)
}

io.write_file("output.txt", "Hello, Ozvyx!")
io.append_file("log.txt", "one more line")
```

Filesystem failures are reported as runtime errors. `io.remove` uses file deletion and is not a recursive directory-removal operation.

## The `json` module

Import it with `import json`.

### Parsing

`json.parse(text)` converts JSON text to OzvyxScript values. JSON objects become maps and JSON arrays become lists:

```ozvx
let data = json.parse("{\"name\": \"Ozvyx\", \"version\": 1}")
print(data["name"])
print(data["version"])
```

Malformed JSON produces an error from the host JSON parser, wrapped as a language runtime error.

### Serialization

`json.stringify(value)` converts a supported OzvyxScript value to JSON text. A second optional argument specifies indentation:

```ozvx
let data = {"name": "Ozvyx", "items": [1, 2, 3]}
print(json.stringify(data))
print(json.stringify(data, 2))
```

Lists and maps are serialized recursively. Values that are not represented as JSON primitives, lists, or maps are converted to their OzvyxScript string representation.

## The `time` module

Import it with `import time`.

| Function | Arguments | Description |
|---|---:|---|
| `time.now()` | 0 | Returns the current Unix timestamp in milliseconds. |
| `time.sleep(milliseconds)` | 1 | Blocks execution for the specified number of milliseconds. |
| `time.format(timestamp, pattern)` | 2 | Formats a millisecond timestamp using supported tokens. |

Supported tokens are `YYYY`, `MM`, `DD`, `HH`, `mm`, and `ss`. Formatting uses the Node.js process's local timezone:

```ozvx
let currentTime = time.now()
print(time.format(currentTime, "YYYY-MM-DD HH:mm:ss"))
```

`time.sleep` is synchronous and blocks the interpreter's Node.js thread while it waits. Its argument must be a finite, non-negative number of milliseconds.

## The `env` module

Import it with `import env`.

| Function | Arguments | Description |
|---|---:|---|
| `env.args` | — | List of strings passed to the program after the CLI `--` separator. |
| `env.arg(index[, default])` | 1–2 | Returns one CLI argument or the optional fallback; an out-of-range index without a fallback returns `null`. |
| `env.get(name)` | 1 | Returns the environment-variable value or `null` if it is unset. |
| `env.set(name, value)` | 2 | Sets a variable in the current Node.js process environment. |
| `env.has(name)` | 1 | Checks whether the variable is present. |

```ozvx
import env

let home = env.get("HOME")
if env.has("PATH") {
  print("PATH is set")
}
env.set("OZVYX_MODE", "development")
```

Environment changes affect the current process and its child processes; they do not modify the parent shell's environment.

## The `path` module

Import `path` to use the current Node.js host operating system's native path rules:

| Function | Arguments | Description |
|---|---:|---|
| `path.join(...parts)` | 0+ | Joins path segments and normalizes separators. |
| `path.resolve(...parts)` | 0+ | Resolves an absolute path using the process working directory when needed. |
| `path.normalize(path)` | 1 | Normalizes separators and `.` / `..` segments. |
| `path.basename(path[, suffix])` | 1–2 | Returns the final component, optionally removing a suffix. |
| `path.dirname(path)` | 1 | Returns the parent directory component. |
| `path.extname(path)` | 1 | Returns the extension including its leading dot. |
| `path.relative(from, to)` | 2 | Returns a relative path from one location to another. |
| `path.is_absolute(path)` | 1 | Checks whether a path is absolute under the host OS rules. |

These operations do not translate paths between operating systems. Linux and Termux use POSIX semantics; Windows uses Windows semantics.

```ozvx
import path

let filename = path.join("data", "users", "users.json")
print(path.basename(filename))
print(path.dirname(filename))
print(path.extname(filename))
```

## CLI arguments in `env`

Arguments after `--` in `ozvyx run app.ozvx -- input.json output.json` are available through `env.args` and `env.arg(index[, default])`. All values are strings; `ozvyx check` does not accept script arguments.

```ozvx
import env
print(env.args)
print(env.arg(0, "input.json"))
```

## Module summary

| Module | Purpose |
|---|---|
| `math` | Mathematical functions and constants. |
| `text` | String transformations and search. |
| `list` | List creation, search, transformation, and aggregation. |
| `map` | Map inspection and immutable helper operations. |
| `io` | Synchronous file access. |
| `json` | JSON parsing and serialization. |
| `time` | Timestamps, blocking sleep, and formatting. |
| `env` | Process environment variables and CLI arguments. |
| `path` | Platform-native path operations. |

All modules are shipped with OzvyxScript and require no additional installation. The `io` and `env` modules expose host capabilities; applications should not make them available to untrusted scripts without an explicit policy. See [Extending and Embedding](11-extending.md) and the [Security Considerations](01-overview.md#security-considerations) section.

## Related documentation

[Syntax reference](07-syntax-reference.md) · [Errors and diagnostics](09-errors.md) · [Extending and embedding](11-extending.md)

## Additions in 1.1.0

### Input buffering

`input(prompt = "", preserveWhitespace = false)` reads one line at a time from stdin and keeps unread bytes for subsequent calls. It supports lines longer than the 4096-byte read chunk, UTF-8 sequences split across chunks, LF, CRLF, lone CR and a final line without a line terminator. By default trailing whitespace is trimmed to preserve 1.0.0 behavior. Pass `true` as the second argument to preserve it. EOF returns an empty string on subsequent reads.

### Numeric conversions

`int(value, strict = false)` and `float(value, strict = false)` retain 1.0.0 prefix parsing by default. When `strict` is `true`, the complete trimmed string must be a decimal integer or finite decimal/scientific number respectively; suffixes and non-decimal separators are rejected. Boolean and numeric inputs keep their existing conversions.

### `list.range(start, end, step = 1)` safeguards

Ranges keep their inclusive-start/exclusive-end behavior and reject zero steps. They now fail if `value + step` equals `value` due to Number precision, and enforce `Interpreter`'s `maxRangeItems` limit (default 1,000,000). JavaScript embedders may configure `new Interpreter({ maxRangeItems: 250000 })` or deliberately set `Infinity`. Large result Lists still consume memory proportional to their length.

### I/O line endings

`io.read_lines(path, removeTerminalEmpty = false)` normalizes LF, CRLF and CR to LF. The default retains the 1.0.0 split result, including a final empty element for a terminated file and `[""]` for an empty file. Passing `true` removes the final empty element; an empty file then returns an empty List. File-system errors are surfaced as language errors.

### JSON cycles

`json.stringify(value, indent)` detects recursive cycles in Ozvyx List/Map/Record/Choice/Maybe/Outcome values and throws `OzvyxError` instead of overflowing the JavaScript stack. Repeated references that do not form a cycle are serialized as repeated JSON values. The serializer does not preserve object identity in JSON.

### Time formats

`time.format(timestamp, format)` uses the host's local time zone and the tokens `YYYY`, `MM`, `DD`, `HH`, `mm` and `ss`. Every occurrence is replaced. Use `[text]` for literal alphabetic text, e.g. `YYYY-[at]-HH:mm`; an unknown alphabetic token or an unterminated bracketed literal is an error. Invalid dates are rejected.

### `path`

`import path` exposes the host platform's native Node.js path implementation:

| Function | Description |
|---|---|
| `path.join(...parts)` | Join path segments and normalize separators. |
| `path.resolve(...parts)` | Resolve to an absolute path using the host working directory. |
| `path.normalize(path)` | Normalize separators and dot segments. |
| `path.basename(path[, suffix])` | Return the final path component, optionally removing a suffix. |
| `path.dirname(path)` | Return the parent directory component. |
| `path.extname(path)` | Return the extension including its leading dot. |
| `path.relative(from, to)` | Return a relative path from one location to another. |
| `path.is_absolute(path)` | Test whether the path is absolute on the host OS. |

On Windows this follows `node:path` Windows semantics; on Linux and Termux it follows POSIX semantics. It does not convert paths between operating systems.

### `env` CLI access

`env.args` is the List of CLI arguments supplied after `--`. `env.arg(index[, default])` returns one value or a default.
