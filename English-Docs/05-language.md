# Language and Syntax

[Russian version](../Russian-Docs/05-language.md) · [Project README](../README.md)

## Contents

- [Source files](#source-files)
- [Execution order](#execution-order)
- [Lexical elements](#lexical-elements)
- [Literals](#literals)
- [Operators](#operators)
- [Expressions](#expressions)
- [Variables](#variables)
- [Functions](#functions)
- [Conditions](#conditions)
- [Scope](#scope)
- [Runtime errors](#runtime-errors)
- [Complete example](#complete-example)

## Source files

OzvyxScript programs are UTF-8 text files with the `.ozvx` extension. The interpreter processes statements in source order. Blank lines do not affect execution and can be used to separate logical sections.

```ozvx
print("Ozvyx")
```

Run a file from the repository root with:

```bash
node dist/cli.js run script.ozvx
```

## Execution order

Statements execute from top to bottom. A variable can be declared, then used by a function declared later in the same source file:

```ozvx
let name = "Ozvyx"

fn makeMessage(value) {
  return "Hello, " + value
}

print(makeMessage(name))
```

Output:

```text
Hello, Ozvyx
```

## Lexical elements

The lexer recognizes identifiers, literals, operators, delimiters, comments, and keywords.

### Identifiers

An identifier starts with a letter or underscore and may contain letters, digits, and underscores. Examples:

```ozvx
let value = 1
let user_name = "Ozvyx"
let counter2 = 10

fn getName() {
  return "Ozvyx"
}
```

An identifier cannot begin with a digit.

### Keywords

The language includes keywords for declarations, functions, branching, loops, pattern matching, modules, records, and choices. The complete list is in the [Syntax Reference](07-syntax-reference.md#keywords).

Some frequently used keywords are `let`, `const`, `fn`, `if`, `else`, `return`, `true`, and `false`.

### Delimiters

Parentheses are used for function arguments and grouped expressions. Braces delimit function bodies, control-flow blocks, records, and maps. Commas separate arguments, parameters, elements, and fields.

```ozvx
fn add(a, b) {
  return a + b
}

print(add(2, 3))
```

## Literals

A literal writes a value directly in source code.

### Numeric literals

Integers and fractional values are written without quotes:

```ozvx
let count = 10
let price = 250
let ratio = 0.5

print(count)
print(price)
print(ratio)
```

The runtime stores both integer-valued and fractional values as JavaScript numbers. `is_int` checks whether a numeric value has no fractional part; `is_float` checks for a fractional numeric value.

### String literals

Strings are enclosed in double quotes and can be concatenated with `+`:

```ozvx
let first = "Ozvyx"
let second = "Script"
print(first + second)
```

### Boolean and null literals

`true` and `false` represent boolean values. `null` explicitly represents the absence of a value:

```ozvx
let enabled = true
let result = null
print(enabled)
print(is_null(result))
```

The `none` value is a separate `Maybe` variant; it is not the same value as `null`.

## Operators

### Arithmetic operators

The arithmetic operators are `+`, `-`, `*`, `/`, and `%`.

```ozvx
let a = 10
let b = 4
print(a + b)  # 14
print(a - b)  # 6
print(a * b)  # 40
print(a / b)  # 2.5
print(a % b)  # 2
```

Division and remainder by zero raise a runtime error.

### Comparison operators

The comparison operators are `==`, `!=`, `<`, `>`, `<=`, and `>=`. They return boolean values.

```ozvx
let x = 7
print(x > 5)
print(x == 7)
print(x != 7)
```

### Assignment

`=` assigns a new value to a mutable `let` binding. Compound assignments such as `+=`, `-=`, `*=`, and `/=` update an assignable variable, list element, or map entry.

A `const` binding cannot be reassigned. Record fields are immutable after construction.

### String concatenation

The `+` operator concatenates two text values or a text value and a number. A Boolean, list, map, or other value cannot be concatenated implicitly:

```ozvx
let name = "Ozvyx"
let version = 1
print(name + " v" + version)
```

## Expressions

An expression produces a value. Examples include arithmetic, text concatenation, comparisons, variable references, collection literals, and function calls:

```ozvx
1 + 2
"Ozvyx" + "Script"
5 > 3
```

Expressions can be nested:

```ozvx
let a = 2
let b = 3
let doubled = (a + b) * 2
print(doubled)
```

### Calling a function as an expression

A function call produces the value returned by that function. It can be assigned, printed, used in an operator, or passed as an argument to another call:

```ozvx
fn sum(a, b) {
  return a + b
}

let total = sum(2, 3)
print(total)
print(sum(4, 5) * 2)
```

## Variables

Use `let` for a mutable binding and `const` for a binding that cannot be reassigned:

```ozvx
let title = "OzvyxScript"
const majorVersion = 1
```

A `let` binding can be assigned a new value later. A `const` binding cannot. Choose names that explain the value's meaning; `width`, `height`, and `area` are more useful than `x`, `y`, and `z` in a geometry calculation.

### Reassignment

A mutable `let` binding can receive a new value after its declaration:

```ozvx
let counter = 1
counter = counter + 1
counter += 1
print(counter)
```

The final value is `3`. A `const` binding cannot be assigned again.

### Variable names

Choose names that show the role of a value. `user_name`, `total_price`, and `is_ready` are easier to understand than `x`, `tmp`, or `flag`. Identifiers are case-sensitive and cannot contain hyphens or begin with a digit.

### Variables and functions

Functions can read values from their enclosing environment, while parameters and local declarations belong to the function's local scope. Prefer passing a value as a parameter when doing so makes a function's inputs clearer:

```ozvx
let project_name = "Ozvyx"

fn welcome(name) {
  return "Hello, " + name
}

print(welcome(project_name))
```

## Functions

A function is declared with `fn`, followed by a name, a parameter list, and a braced body:

```ozvx
fn add(a, b) {
  return a + b
}

print(add(2, 3))
```

Arguments are positional and their order matters. The interpreter checks the number of supplied arguments before evaluating argument expressions. A mismatch produces an error that names the function and reports expected and actual counts.

### Arguments

Arguments are supplied positionally, in the order declared by the function. Every call must provide the required number of arguments. The interpreter checks the count before evaluating the argument expressions, so an invalid call does not trigger side effects in those expressions.

### Default arguments

A parameter can have a default expression:

```ozvx
fn greet(name = "stranger") {
  return "Hello, " + name
}

print(greet())
print(greet("Ozvyx"))
```

Default expressions are evaluated in parameter order and can refer to earlier parameters. Parameters bind positionally; a required parameter after an optional one still requires all preceding positions. See the [Syntax Reference](07-syntax-reference.md#default-parameter-values) for the exact rule.

### Return values

Use `return` to finish a function and pass a value to its caller:

```ozvx
fn isPositive(value) {
  if value > 0 {
    return true
  }
  return false
}
```

A function that reaches its end without `return` returns `null`.

### Named functions as values

A declared function can be passed to another function:

```ozvx
fn double(value) {
  return value * 2
}

print(list.map([1, 2, 3], double))
```

Anonymous function expressions are not part of the v1.0 grammar.

## Conditions

Use `if` and `else` to choose a branch:

```ozvx
let value = 8

if value > 5 {
  print("high")
} else {
  print("low")
}
```

Multiple conditions can be expressed with `else if` or with sequential `if` statements where that is clearer. Conditions use the interpreter's truthiness rules; see the [Syntax Reference](07-syntax-reference.md#conditions).

### A condition inside a function

A function can use a condition to select the value it returns:

```ozvx
fn access_label(age) {
  if age >= 18 {
    return "allowed"
  }
  return "denied"
}

print(access_label(21))
print(access_label(15))
```

### Multiple checks

Use separate `if` statements when the checks are independent, or an `else if` chain when exactly one branch should be selected. Arrange conditions so a broad check does not hide a more specific one:

```ozvx
fn level(score) {
  if score > 90 {
    return "expert"
  } else if score > 60 {
    return "normal"
  }
  return "basic"
}
```

### Comparing strings

Text values can be compared with `==` and `!=`. Ordered comparisons between two strings are also supported and use JavaScript's string ordering:

```ozvx
let state = "ready"
print(state == "ready")
print(state != "failed")
print("alpha" < "beta")
```

## Scope

The global environment is visible to functions declared in the top-level script. Function calls create local environments; blocks create nested scopes. A local binding is not visible outside the scope in which it was declared.

```ozvx
let name = "Ozvyx"

fn show() {
  let label = "Project: " + name
  return label
}

print(show())
```

Keep temporary values local to the function or block that needs them. This prevents unrelated sections of a script from depending on hidden shared state.

### Keeping actions local

A helper function should keep temporary calculations and decisions inside its own body. Return the result to the caller instead of relying on an unrelated global variable or printing from every helper. This makes the function easier to combine and test.

## Runtime errors

Runtime errors can arise from a missing variable, a bad function call, invalid indexing, division by zero, missing modules, or standard-library operations. A formatted error includes the source file and line when available; failures inside function calls can include a language-level call stack.

### File not found

A file-system or module error usually means that the path is incorrect or that the process is running from a different working directory than expected. Check the file name and the current directory before changing the script logic.

### Syntax error

A syntax error is reported while tokenizing or parsing the source. Check the reported line, delimiters, braces, commas, and keyword spelling. Run `check` to isolate syntax validation from program execution.

### Undefined variable

A reference to a name that has not been declared in the current or parent scope causes a runtime error. Verify the spelling and the scope in which the binding is declared.

### Wrong number of arguments

A function call must match its positional parameter list. Default parameters reduce the minimum number of required arguments; they do not allow arbitrary omission of a parameter in the middle of the list. The diagnostic identifies the function and reports the expected and actual counts.

For common causes and recovery examples, see the [Error Guide](09-errors.md). To verify syntax without running a file, use:

```bash
node dist/cli.js check script.ozvx
```

## Complete example

```ozvx
let service = "gateway"
let port = 8080
let isOpen = true

fn stateText(state) {
  if state {
    return "open"
  }
  return "closed"
}

fn endpoint(name, number, state) {
  return name + ":" + number + " is " + stateText(state)
}

print(endpoint(service, port, isOpen))
```

The script keeps data declarations, reusable functions, and the final operation separate. This simple shape works well for small, readable automation tasks.

## Related documentation

[Syntax reference](07-syntax-reference.md) · [Standard library](08-standard-library.md) · [Errors and diagnostics](09-errors.md)
