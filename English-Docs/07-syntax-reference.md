# Syntax Reference

[Russian version](../Russian-Docs/07-syntax-reference.md) · [Project README](../README.md)

This is the authoritative reference for the OzvyxScript v1.0 grammar and supported constructs. The overview and learning guides are explanatory; when a syntax question arises, follow this document.

## Contents

- [Source files](#source-files)
- [Comments](#comments)
- [Identifiers](#identifiers)
- [Literals](#literals)
- [Variables](#variables)
- [Operators](#operators)
- [Conditions](#conditions)
- [Functions](#functions)
- [Loops](#loops)
- [Lists](#lists)
- [Maps](#maps)
- [Records](#records)
- [Choices](#choices)
- [Switch and pattern matching](#switch-and-pattern-matching)
- [Maybe and Outcome](#maybe-and-outcome)
- [Modules and imports](#modules-and-imports)
- [Keywords](#keywords)
- [Operator precedence](#operator-precedence)
- [Syntax summary](#syntax-summary)

## Source files

Programs are stored as UTF-8 text files with the `.ozvx` extension. Execution starts at the first statement and proceeds to the end of the file unless a function return or control-flow statement changes the current path. Blank lines and extra whitespace are ignored.

## Comments

Comments are ignored by the interpreter.

### Single-line comments

A `#` starts a comment that continues to the end of the line. It can appear on a line by itself or after code:

```ozvx
# A standalone comment
let value = 1  # An inline comment
```

### Documentation-style comments

Consecutive lines beginning with `##` can be used to document a function or module:

```ozvx
## Calculates the sum of two numbers.
## Returns the addition result.
fn add(a, b) {
  return a + b
}
```

There is no block-comment delimiter in v1.0; each documentation line is still a line comment. Comments are most useful when they explain why a decision was made rather than restating the code.

## Identifiers

An identifier names a variable, function, record, choice, or other binding.

### Naming rules

- The first character must be a letter or underscore.
- Following characters may be letters, digits, or underscores.
- Names are case-sensitive: `name` and `Name` are different.
- Reserved keywords cannot be used as identifiers.
- Hyphens are not allowed in identifiers.

### Valid names

```ozvx
let value = 1
let user_name = "Ozvyx"
let counter2 = 10
let _private = true
```

### Invalid names

```ozvx
let 2value = 1        # starts with a digit
let user-name = "x"   # contains a hyphen
let let = 1           # reserved keyword
```

### Naming conventions

The language does not enforce a naming style. Recommended conventions are `snake_case` for variables and functions, `PascalCase` for record and choice names, `UPPER_CASE` for constants, and a leading underscore for internal helper names.

In v1.0.0, identifiers use ASCII letters `A-Z`/`a-z`, digits `0-9`, and `_`; the first character must be a letter or `_`. Cyrillic and other Unicode letters are valid inside strings, but not in identifiers. Names are case-sensitive.

## Literals

A literal writes a value directly in source code.

### Integers and fractional numbers

```ozvx
let count = 10
let negative = -5
let zero = 0
let price = 19.99
let ratio = 0.5
```

The runtime stores numeric values as JavaScript `number` values. `Int` checks require an integer-valued number; `Float` record and choice fields accept numeric values, including integer-valued numbers. `is_float` returns `true` only when a number has a fractional part.

### Strings

Strings use double quotes. The only supported escapes are `\n`, `\t`, `\"`, and `\\`. Unknown or unfinished escapes raise an error. To preserve the literal characters `\q`, write `\\q`. The current Lexer accepts physical line feeds inside a string, but portable source should use `\n`.

```ozvx
let name = "Ozvyx"
let message = "Hello, world!"
let newline = "line1\nline2"
let tab = "col1\tcol2"
let quote = "He said \"hi\""
```

### Boolean values

```ozvx
let enabled = true
let finished = false
```

### Null

`null` is the explicit absence value:

```ozvx
let nothing = null
```

`none` is a separate `Maybe` value and is not the same as `null`.

## Variables

Variables store values under a name.

### `let` declarations

A binding declared with `let` can be reassigned:

```ozvx
let count = 0
count = 1
count = count + 1
```

### `const` declarations

A binding declared with `const` cannot be reassigned:

```ozvx
const VERSION = 1
const APP_NAME = "OzvyxScript"
```

Attempting to assign to a constant raises a runtime error. Redeclaring an existing name in the same scope is also rejected; use ordinary assignment (`name = value`) to update it. A nested block may shadow an outer name without changing the outer binding. `const` protects the binding from reassignment; it is not a general deep-freeze operation for nested collection values.

### Block scope

A declaration inside a block is local to that block:

```ozvx
let outer = 1

if outer > 0 {
  let inner = 2
  print(inner)
}

# print(inner) would fail: inner is out of scope
```

## Operators

### Arithmetic operators

Supported arithmetic operators are `+`, `-`, `*`, `/`, and `%`:

```ozvx
let a = 10
let b = 3
print(a + b)   # 13
print(a - b)   # 7
print(a * b)   # 30
print(a / b)   # 3.333...
print(a % b)   # 1
```

Division and remainder by zero raise a runtime error.

### Comparison operators

Comparison operators return `true` or `false`:

```ozvx
let x = 5
print(x == 5)
print(x != 5)
print(x > 3)
print(x < 3)
print(x >= 5)
print(x <= 5)
```

### Logical operators

`&&` is logical AND, `||` is logical OR, and `!` negates truthiness. `&&` and `||` short-circuit: the right operand is evaluated only when needed.

```ozvx
let active = true
let ready = false
print(active && ready)
print(active || ready)
print(!active)
```

### Assignment operators

`=` assigns a value. Compound assignment operators update an assignable target:

```ozvx
let value = 10
value += 5
value -= 3
value *= 2
value /= 4
value %= 4
```

An assignment target may be a variable, a list index, or a map entry/member. Record fields are immutable. Invalid list indexes are rejected rather than silently extending the list.

### String concatenation

`+` adds two numbers, concatenates two text values, or concatenates a text value with a number. Boolean values, lists, and maps are not converted implicitly:

```ozvx
let name = "Ozvyx"
let version = 2
let label = name + " v" + version
print(label)  # Ozvyx v2
```

## Conditions

Conditions select which block executes.

### Simple `if`

```ozvx
let value = 10
if value > 5 {
  print("big")
}
```

### `if` and `else`

```ozvx
let value = 3
if value > 5 {
  print("big")
} else {
  print("small")
}
```

### `else if`

```ozvx
let score = 75
if score > 90 {
  print("expert")
} else if score > 60 {
  print("normal")
} else {
  print("basic")
}
```

### Nested conditions

Conditions can contain other conditions:

```ozvx
let value = 10
let active = true

if value > 5 {
  if active {
    print("active and big")
  } else {
    print("inactive but big")
  }
}
```

Truthiness follows the interpreter's rules: `null`, `none`, `false`, numeric zero, an empty string, an empty list, and an empty map are false-like; other values are truthy. Logical operators return operand values according to short-circuit evaluation, not necessarily a normalized Boolean.

## Functions

Functions group reusable behavior under a name.

### Function declaration

```ozvx
fn name(argument1, argument2) {
  # function body
  return value
}
```

Function declarations are named. Anonymous function expressions and arrow functions are not supported in v1.0.

### Simple function

```ozvx
fn add(a, b) {
  return a + b
}

print(add(2, 3))
```

### Function without an explicit return

A function can perform an action and reach the end of its body. In that case it returns `null`:

```ozvx
fn announce(message) {
  print(message)
}

announce("Hello")
```

### Multiple return paths

`return` immediately exits the current function and returns its value:

```ozvx
fn describe(value) {
  if value > 10 {
    return "big"
  }
  if value > 0 {
    return "small"
  }
  return "zero or negative"
}
```

### Recursion

A function may call itself:

```ozvx
fn factorial(n) {
  if n <= 1 {
    return 1
  }
  return n * factorial(n - 1)
}

print(factorial(5))
```

Recursion uses the JavaScript runtime call stack. Extremely deep recursion can therefore reach the host runtime's stack limit.

### Default parameter values

A parameter can specify a default expression:

```ozvx
fn greet(name = "stranger") {
  return "Hello, " + name
}

print(greet())
print(greet("Ozvyx"))
```

Default values are evaluated at call time, from left to right, in the function's local environment. An expression can refer to parameters that have already been bound:

```ozvx
fn combine(left = 10, right = left + 5) {
  return left + right
}
```

Arguments are positional; there are no named-argument or argument-skipping syntax forms. The minimum accepted argument count is the position after the last required parameter. Therefore, a required parameter after an optional parameter still requires the earlier position to be supplied:

```ozvx
fn combine(left = 10, right) {
  return left + right
}

combine(5, 7)  # valid
# combine(5)   # invalid: right is required
```

The interpreter validates arity before evaluating argument expressions and reports the function name, expected count or range, and actual count.

## Loops

Loops repeat statements.

### `until`

`until` executes its body until its condition becomes truthy:

```ozvx
let i = 0
until i >= 5 {
  print(i)
  i += 1
}
```

### `for`

`for` iterates over a list or map. When iterating over a list, the loop variable receives each element. When iterating over a map, it receives an entry map with `key` and `value` fields:

```ozvx
let items = ["a", "b", "c"]
for item in items {
  print(item)
}
```

### `repeat`

`repeat` runs its body the specified number of times. The count must evaluate to a non-negative integer:

```ozvx
repeat 3 {
  print("again")
}
```

### Infinite `repeat`

Without a count, `repeat` loops until control flow exits it:

```ozvx
let counter = 0
repeat {
  counter += 1
  if counter >= 5 {
    break
  }
}
```

### `break` and `continue`

`break` exits the nearest loop or `switch`. `continue` advances to the next iteration of the nearest loop:

```ozvx
for i in [1, 2, 3, 4, 5] {
  if i == 3 {
    continue
  }
  if i == 5 {
    break
  }
  print(i)
}
```

Using `break`, `continue`, or `return` outside a valid context raises a language error.

## Lists

A list is an ordered collection.

### Creating a list

```ozvx
let empty = []
let numbers = [1, 2, 3]
let mixed = [1, "two", true]
```

### Index access

Indexes are zero-based. Reading or assigning an index outside the current list bounds raises an error.

```ozvx
let items = ["a", "b", "c"]
print(items[0])
print(items[1])
```

### Updating an element

```ozvx
let items = [1, 2, 3]
items[1] = 20
```

### Length

Use the read-only `length` member:

```ozvx
print(items.length)
```

### Adding and removing elements

- `push(value)` appends one element and returns `null`.
- `pop()` removes and returns the last element, or `null` if the list is empty.
- `remove_at(index)` removes and returns the element at the given valid index.

```ozvx
let items = [1, 2, 3, 4]
items.pop()
items.remove_at(0)
print(items)
```

## Maps

A map stores string-keyed values.

### Creating a map

```ozvx
let empty = {}
let user = {
  "name": "Ozvyx",
  "age": 1
}
```

### Reading and changing entries

Use bracket indexing or dot access for a key:

```ozvx
let user = { "name": "Ozvyx" }
print(user["name"])
print(user.name)
user["name"] = "OzvyxScript"
user.version = 1
```

A missing key raises an error when read directly. `user.has("name")` can test for a key first. Map keys are stored as object-property strings.

### Map methods

- `has(key)` returns whether a key exists.
- `get(key)` returns the value or `null` when absent.
- `get(key, defaultValue)` returns the supplied fallback when absent.
- `set(key, value)` mutates the map and returns `null`.
- `remove(key)` deletes the entry and returns `null`.

The separate `map` standard-library module provides pure helpers such as `map.set`, which returns a new map rather than modifying the original. See the [Standard Library Reference](08-standard-library.md#the-map-module).

## Records

A record declares a fixed set of named fields.

### Declaring a record

```ozvx
record User {
  name: Text,
  age: Int
}
```

Supported field type names include `Int`, `Float`, `Text`, `Bool`, `Null`, `List`, `Map`, `Function`, `Record`, `Choice`, `Maybe`, `Outcome`, and declared record or choice names. Field values are checked when the record is created. `Float` accepts any numeric value because integer-valued and fractional values share JavaScript's `number` representation.

### Creating a record value

A record literal must provide every declared field exactly once and cannot include undeclared fields:

```ozvx
let user = User { name: "Ozvyx", age: 1 }
print(user.name)
print(user.age)
```

### Immutable fields

Record fields cannot be reassigned after construction. Create a new record value to represent changed state:

```ozvx
let user = User { name: "Ozvyx", age: 1 }
let older = User { name: user.name, age: user.age + 1 }
```

## Choices

A choice declaration describes a value that can be one of several variants.

### Declaring a choice

```ozvx
choice Shape {
  Circle(Float),
  Square(Float),
  Rectangle(Float, Float)
}
```

A variant without payload types is declared without parentheses:

```ozvx
choice Status {
  Ready,
  Waiting,
  Failed(Text)
}
```

Zero-payload variants are values; payload variants provide constructors.

### Creating choice values

The canonical form qualifies a variant with its Choice type:

```ozvx
let circle = Shape.Circle(5.0)
let square = Shape.Square(3.0)
let ready = Status.Ready
let failed = Status.Failed("network unavailable")
```

The short form (`Circle(5.0)`) remains for compatibility when the variant name is unambiguous. When multiple Choice types use the same variant name, use the qualified form.

A payload constructor requires exactly the declared number of arguments. Payload types are checked at construction time.

## Switch and pattern matching

`switch` evaluates a value and executes the first matching `on` branch. An optional `else` branch handles unmatched values.

### Literal patterns

```ozvx
switch status {
  on "ok" {
    print("success")
  }
  on "error" {
    print("failure")
  }
  else {
    print("unknown")
  }
}
```

### Choice patterns

A payload pattern binds each payload value to the corresponding name:

```ozvx
fn area(shape) {
  switch shape {
    on Shape.Circle(radius) {
      return 3.14159 * radius * radius
    }
    on Shape.Square(side) {
      return side * side
    }
    on Shape.Rectangle(width, height) {
      return width * height
    }
  }
}
```

The number of pattern bindings must match the choice payload count. `some(value)`, `ok(value)`, and `fail(message)` patterns each take exactly one binding. `none` is matched without bindings. A bare identifier pattern binds any remaining value.

A `switch` can contain at most one `else` branch. `break` exits the `switch`; `continue` is valid only when the switch is nested inside a loop.

## Maybe and Outcome

These built-in result forms make the presence or success of a value explicit.

### Maybe

`some(value)` represents a present value; `none` represents no value:

```ozvx
let present = some(42)
let absent = none

switch present {
  on some(value) {
    print(value)
  }
  on none {
    print("nothing")
  }
}
```

### Outcome

`ok(value)` represents success and `fail(message)` represents a failure result:

```ozvx
fn divide(a, b) {
  if b == 0 {
    return fail("division by zero")
  }
  return ok(a / b)
}

switch divide(10, 0) {
  on ok(value) {
    print(value)
  }
  on fail(message) {
    print("error: " + message)
  }
}
```

These are ordinary values, not exceptions. A function must return one explicitly, and the caller must inspect it.

## Modules and imports

User modules are `.ozvx` files. Relative paths are resolved against the importing file's directory. Imported modules are evaluated once per interpreter instance and cached; circular imports are rejected.

### Exporting declarations

Only declarations marked with `export` are visible to importers:

```ozvx
export fn public_function() {
  return "public"
}

fn private_function() {
  return "private"
}
```

Functions, variables, records, and choices can be exported using the supported export declaration form.

### Importing a module

Import a module namespace or selected exports:

```ozvx
import helpers
import { public_function } from "./helpers.ozvx"
```

A namespace import exposes the module's exported values through member access. A selected import binds only the requested exported names. Standard-library modules are imported by name, for example `import math` or `import text`.

## Keywords

Reserved keywords in v1.0 include:

```text
let, const, fn, if, else, switch, on, until, for, repeat,
break, continue, return, import, export, record, choice,
true, false, null, some, none, ok, fail
```

The parser also recognizes punctuation and operators listed in this chapter. Reserved words cannot be used as identifiers.

## Operator precedence

From highest precedence to lowest:

1. Function calls `f(x)`, indexing `a[i]`, and member access `a.b`.
2. Unary operators `!` and `-`.
3. Multiplication, division, remainder: `*`, `/`, `%`.
4. Addition and subtraction: `+`, `-`.
5. Relational comparisons: `<`, `<=`, `>`, `>=`.
6. Equality: `==`, `!=`.
7. Logical AND: `&&`.
8. Logical OR: `||`.
9. Assignment: `=`, `+=`, `-=`, `*=`, `/=`, `%=`.

Use parentheses when the desired grouping should be explicit:

```ozvx
let result = (2 + 3) * 4
```

## Syntax summary

| Construct | Example |
|---|---|
| Mutable variable | `let x = 1` |
| Constant binding | `const VERSION = 1` |
| Function | `fn add(a, b) { return a + b }` |
| Conditional | `if x > 0 { ... } else { ... }` |
| Switch | `switch v { on 1 { ... } else { ... } }` |
| Until loop | `until x > 10 { x += 1 }` |
| For loop | `for item in list { ... }` |
| Repeat loop | `repeat 5 { ... }` |
| List | `[1, 2, 3]` |
| Map | `{ "a": 1 }` |
| Record | `record User { name: Text }` |
| Choice | `choice Shape { Circle(Float) }` |
| Maybe | `some(42)`, `none` |
| Outcome | `ok(value)`, `fail(message)` |

## Summary

This chapter defines the syntax supported by OzvyxScript v1.0. If a construct is not described here, it is not part of the v1.0 language. New syntax must be introduced through a documented version change; the language should remain compact and readable.

## Related documentation

[Language and syntax](05-language.md) · [Standard library](08-standard-library.md) · [Errors and diagnostics](09-errors.md)
