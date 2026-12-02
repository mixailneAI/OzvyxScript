# OzvyxScript Language Specification 1.0.0

**Normative English edition · OzvyxScript 1.0.0 Release**  
**Research baseline:** the submitted GitHub Beta source archive, SHA-256 `d9a03fe6b7cc11ce178ec490c543c2c0e6c1475f6b125c5ab5b90e6031d7e13a`.
**Scope:** the actual behavior of the separate `1.0.0 Release` source tree prepared from that baseline; future capabilities are excluded.

> This is the normative specification for the shipped `1.0.0 Release` source tree. It documents implemented behavior only. Items explicitly marked as Open Questions or limitations are not promises of future functionality.

## 1. Status vocabulary

- **Observed** — confirmed directly by source code and/or execution.
- **Documented** — promised by the current project documentation.
- **Open Question** — behavior is ambiguous, underspecified, or not covered by tests.
- **Not in 1.0.0** — absent; must not be implied by this specification.

## 2. Language and execution model

OzvyxScript 1.0.0 is a dynamically evaluated scripting language. The implementation consists of a Lexer, recursive-descent Parser, AST represented by plain JavaScript objects, and an AST Interpreter. Source files use the `.ozvx` extension and UTF-8 text encoding.

Execution proceeds from the first statement in source order. `run()` returns the result of the last top-level statement. Runtime values use JavaScript primitives and tagged objects.

**Not in 1.0.0:** bytecode compiler/VM, JIT, native code generation, static type checker, semantic analyzer, async/await, a language-owned garbage collector, sandbox, public user-plugin API, macros, reflection, and anonymous function expressions.

## 3. Lexical grammar

### 3.1. Whitespace and separators

- Space `U+0020`, tab `U+0009`, and carriage return `U+000D` are skipped.
- Line feed `U+000A` emits a `NEWLINE` token outside string literals.
- Semicolon `;` also emits `NEWLINE`; it is a statement separator, not an operator.
- At program and block level, the Parser skips `NEWLINE` tokens between statements. It does not require an explicit separator between every possible adjacent pair of statements; relying on adjacency is discouraged.
- The Parser explicitly skips line breaks in function parameter lists, call arguments, Lists, Maps, `record`/`choice` declarations, `switch` branches, pattern bindings, and selected import/export forms. A newline is not a general expression-continuation operator.
- After an `if` block's closing brace, the Parser temporarily skips newlines while looking for `else`.

For portable code, terminate each ordinary statement with a newline or `;` and only split expressions across lines at Parser-supported positions.

### 3.2. Comments

`#` starts a single-line comment through the next LF or end of file. It may appear on its own line or after code. `## ...` lines are ordinary line comments used by documentation as doc comments; they have no separate parser semantics. Block comments do not exist.

### 3.3. Identifiers

The actual lexical form is:

```ebnf
Identifier = ("A".."Z" | "a".."z" | "_") ,
             { "A".."Z" | "a".."z" | "0".."9" | "_" } ;
```

Identifiers are ASCII-only, case-sensitive, and cannot contain hyphens. Unicode letters are not recognized by the current Lexer.

Unicode identifiers are not supported in `1.0.0`; identifiers are ASCII-only. Unicode is supported in string literals and comments. Any future identifier expansion requires a specified Unicode version, normalization policy, and protection guidance for visually confusable names.

### 3.4. Keywords

The actual `KEYWORDS` set in `compiler/lexer.mjs` is:

```text
let const fn if else switch on until for in repeat
break continue return import export from record choice
true false null some none ok fail
```

`from` is present in the Lexer and Parser but omitted from the current English syntax-reference keyword table. It is included here as reserved.

### 3.5. Numeric literals

```ebnf
Integer = Digit , { Digit } ;
Float   = Digit , { Digit } , "." , Digit , { Digit } ;
Digit   = "0".."9" ;
```

Examples: `0`, `42`, `19.95`, `0.5`. A sign is not part of the literal: `-5` is unary minus plus an integer. Exponent notation, digit separators, hexadecimal/binary/octal literals, and leading-dot floats are not implemented.

Numbers use JavaScript `number`. Runtime type name is `Int` when `Number.isInteger(value)` is true and `Float` otherwise. Therefore `3.0` has runtime type `Int`. Record/Choice field type `Float` accepts any JS number, including an integer-valued one.

### 3.6. String literals

Strings are delimited by double quotes. Implemented escapes:

| Escape | Result |
|---|---|
| `\n` | LF |
| `\t` | TAB |
| `\"` | `"` |
| `\\` | `\\` |

Only `\n`, `\t`, `\"`, and `\\` are supported. An unknown or unfinished escape raises `OzvyxError`; the backslash is never silently discarded. To represent the literal characters `\q`, write `\\q`.

A physical LF inside a quoted string is accepted, appended to the string value, and increments the line counter. This is the observed 1.0.0 Lexer behavior; explicit `\n` escapes are recommended for portable, readable source. An unterminated string raises `OzvyxError`.

Strings are JavaScript UTF-16 strings. `len(text)` and `text.reverse()` operate on Unicode code points (not grapheme clusters). `text.find()` returns a UTF-16 code-unit offset because it delegates to JavaScript `indexOf`. Combining marks and emoji ZWJ sequences are not treated as a single grapheme cluster.

### 3.7. Punctuation and operators

Recognized tokens:

```text
+ - * / % = == != < > <= >= ! && ||
+= -= *= /= %=
( ) { } [ ] , : . ;
```

An unknown character raises a lexical error. `;` is converted into `NEWLINE`.

## 4. Syntax

The following compact EBNF describes constructs recognized by the Parser; it does not imply a broader language than the implementation supports.

```ebnf
Program          = { NEWLINE } , { Statement , { NEWLINE } } , EOF ;
Statement        = VariableDecl | FunctionDecl | IfStmt | UntilStmt
                 | ForStmt | RepeatStmt | BreakStmt | ContinueStmt
                 | ReturnStmt | ImportStmt | ExportStmt | RecordDecl
                 | ChoiceDecl | SwitchStmt | Block | ExpressionStmt ;
VariableDecl     = ("let" | "const") , Identifier , "=" , Expression ;
FunctionDecl     = "fn" , Identifier , "(" , [ Parameters ] , ")" , Block ;
Parameters       = Parameter , { "," , Parameter } ;
Parameter        = Identifier , [ "=" , Expression ] ;
IfStmt           = "if" , Expression , Block , [ "else" , (IfStmt | Block) ] ;
UntilStmt        = "until" , Expression , Block ;
ForStmt          = "for" , Identifier , "in" , Expression , Block ;
RepeatStmt       = "repeat" , [ Expression ] , Block ;
BreakStmt        = "break" ;
ContinueStmt     = "continue" ;
ReturnStmt       = "return" , [ Expression ] ;
Block            = "{" , { NEWLINE } , { Statement , { NEWLINE } } , "}" ;
ExpressionStmt   = Expression ;
```

Additional productions for imports, type declarations, patterns, and expression hierarchy:

```ebnf
ImportStmt       = "import" , ( Identifier
                 | "{" , Identifier , { "," , Identifier } , "}" , "from" , String ) ;
ExportStmt       = "export" , ( FunctionDecl | VariableDecl | RecordDecl | ChoiceDecl
                 | "{" , Identifier , { "," , Identifier } , "}" , "from" , String ) ;
RecordDecl       = "record" , Identifier , "{" , { NEWLINE } ,
                   [ RecordField , { [ "," ] , { NEWLINE } , RecordField } , [ "," ] ] , "}" ;
RecordField      = Identifier , ":" , Identifier ;
ChoiceDecl       = "choice" , Identifier , "{" , { NEWLINE } ,
                   [ ChoiceVariant , { [ "," ] , { NEWLINE } , ChoiceVariant } , [ "," ] ] , "}" ;
ChoiceVariant    = Identifier , [ "(" , [ Identifier , { "," , Identifier } ] , ")" ] ;
SwitchStmt       = "switch" , Expression , "{" , { NEWLINE } ,
                   { ( "on" , Pattern , Block | "else" , Block ) , { NEWLINE } } , "}" ;
Pattern          = Literal | "none" | Identifier | QualifiedPattern
                 | ( Identifier | "some" | "ok" | "fail" ) ,
                   "(" , [ Identifier , { "," , Identifier } ] , ")" ;
QualifiedPattern = Identifier , "." , Identifier , [ "(" , [ Identifier , { "," , Identifier } ] , ")" ] ;
Expression       = Assignment ;
Assignment       = LogicalOr , [ AssignOperator , Assignment ] ;
LogicalOr        = LogicalAnd , { "||" , LogicalAnd } ;
LogicalAnd       = Equality , { "&&" , Equality } ;
Equality         = Comparison , { ( "==" | "!=" ) , Comparison } ;
Comparison       = Addition , { ( "<" | "<=" | ">" | ">=" ) , Addition } ;
Addition         = Multiplication , { ( "+" | "-" ) , Multiplication } ;
Multiplication   = Unary , { ( "*" | "/" | "%" ) , Unary } ;
Unary            = [ "!" | "-" ] , Unary | Postfix ;
Postfix          = Primary , { CallSuffix | IndexSuffix | MemberSuffix | RecordSuffix } ;
CallSuffix       = "(" , [ Expression , { "," , Expression } ] , ")" ;
IndexSuffix      = "[" , Expression , "]" ;
MemberSuffix     = "." , Identifier ;
RecordSuffix     = "{" , Identifier , ":" , Expression ,
                   { "," , Identifier , ":" , Expression } , [ "," ] , "}" ;
Primary          = Integer | Float | String | "true" | "false" | "null"
                 | "none" | Identifier | "some" | "ok" | "fail"
                 | "(" , Expression , ")" | ListLiteral | MapLiteral ;
ListLiteral      = "[" , [ Expression , { "," , Expression } , [ "," ] ] , "]" ;
MapLiteral       = "{" , [ MapEntry , { "," , MapEntry } , [ "," ] ] , "}" ;
MapEntry         = Expression , ":" , Expression ;
AssignOperator   = "=" | "+=" | "-=" | "*=" | "/=" | "%=" ;
String           = double-quoted string literal ;
Literal          = Integer | Float | String | "true" | "false" | "null" ;
```

This EBNF normalizes the Parser structure for readability. The exact behavior of optional commas/newlines inside `record` and `choice` declarations, and the lack of a mandatory separator between some adjacent statements, remain implementation quirks; add explicit tests before publishing them normatively. `RecordSuffix` is recognized only after an expression whose AST node is an `Identifier`; literal fields are comma-separated. Type declaration bodies are more permissive. An empty Record declaration parses, but the current postfix parser does not recognize an empty `Name {}` literal. The grammar accepts a broader assignment left-hand expression than the runtime allows; assignability is validated during execution.

Parser details:

- A function declaration must be named; anonymous function expressions are absent.
- Parameter names must be unique within a function.
- Defaults use `= expression`; arguments are positional only.
- `return` without an expression is accepted before `NEWLINE`, `}`, or `EOF` and returns `null`.
- `repeat` without a count is an unbounded loop until control flow exits it.
- `break`, `continue`, and `return` exist syntactically, but valid context is checked during execution.
- `record` and `choice` declaration bodies accept comma/newline-separated members; the current Parser does not always require commas between declaration members.

## 5. Expressions and operator precedence

From highest to lowest:

1. Calls `f(x)`, indexing `a[i]`, member access `a.b`.
2. Unary `!`, unary `-`.
3. `*`, `/`, `%`.
4. `+`, `-`.
5. `<`, `<=`, `>`, `>=`.
6. `==`, `!=`.
7. `&&`.
8. `||`.
9. `=`, `+=`, `-=`, `*=`, `/=`, `%=`.

Call/index/member chains are parsed as postfix expressions. Assignment is right-associative; the other binary levels are left-associative.

### 5.1. Arithmetic and comparisons

- `+` adds two numbers; concatenates two texts; or concatenates a text with a number using `toString`. Other combinations raise a runtime error.
- `-`, `*`, `/`, `%` require two numbers.
- Division or remainder by zero raises a runtime error.
- `<`, `>`, `<=`, `>=` accept two strings or two numbers.
- `==` and `!=` use runtime equality. Structural comparison is implemented for Lists, Maps, Records, Choices, Maybe, and Outcome in the corresponding `isEqual` branches.
- Numeric operations follow JavaScript `number` behavior.

### 5.2. Logic and truthiness

`&&` and `||` short-circuit and return one of their operand values, not necessarily a Boolean. `!` returns a Boolean.

False-like values: `null`, internal/host `undefined`, `none`, `false`, numeric zero, empty text, empty List, and empty Map. Other values are truthy.

### 5.3. Assignment

Supported targets are Identifier, IndexExpression, and Map MemberExpression. Compound assignment operators are those listed above. List indexes must already exist; Map index assignment may create a key. Record fields cannot be assigned. Assignment to an undeclared identifier raises an error.

## 6. Statements and control flow

### 6.1. Variables and constants

`let name = expr` declares a binding; `const name = expr` declares a binding that `Environment.set` will not reassign. A declaration evaluates to its initializer value.

`const` protects the binding, not a deep-frozen object: List/Map contents can still be mutated through collection operations. Direct Record field assignment is forbidden.

Redeclaring a name in the same Environment is rejected for `let`, `const`, functions, Record, and Choice types. The attempt raises `OzvyxError`. The check occurs before evaluating a `let`/`const` initializer. Shadowing in a child scope is allowed. A child declaration may shadow a binding from a parent Environment, including a built-in or host-provided binding.

### 6.2. Scope

An Environment contains a `Map` of bindings, a `Set` of constant names, and an optional parent Environment. Lookup and assignment walk the parent chain. Blocks create child Environments. Function calls create an Environment whose parent is the closure Environment. `for` creates a separate loop Environment for each element.

A function captures its current Environment (lexical closure). Functions are first-class values: named functions can be passed as arguments and stored in variables.

### 6.3. Conditions

`if expression { ... } [else if ... | else { ... }]`. Conditions use truthiness. Exactly one branch executes; the statement result is the executed block result or `null` when no branch matches.

### 6.4. Loops

- `until condition { ... }`: condition is checked before each iteration; body repeats while condition is false-like and exits when it becomes truthy.
- `for name in expression { ... }`: supports only List and Map. A List yields elements; a Map yields a Map with `key` and `value` fields for each entry. Other values raise an error.
- `repeat count { ... }`: count must be a non-negative integer-valued number.
- `repeat { ... }`: unbounded loop, normally exited with `break`.
- `break` exits the nearest loop or switch.
- `continue` advances the nearest loop; switch does not consume it.

Loop statements return `null`.

### 6.5. Return and control-flow signals

`return [expression]` exits the current function. Without an expression it returns `null`. A `return` that escapes outside a function is converted to `OzvyxError`. Escaping `break`/`continue` likewise become errors; `break` may be consumed by a loop or switch, `continue` by a loop.

## 7. Collections

### 7.1. List

Literal `[]` or `[expr, ...]`; a trailing comma is accepted. Lists are ordered and may contain mixed runtime types. Indexes are zero-based. Only an existing index can be read or assigned. `.length` is a read-only member.

Instance methods:

- `push(value)` — mutates the List and returns `null`.
- `pop()` — removes/returns the final element; an empty List returns `null`.
- `remove_at(index)` — removes/returns an element; invalid indexes raise an error.

### 7.2. Map

Literal `{}` or `{ key: value, ... }`; trailing comma is accepted. Runtime storage is a null-prototype object. Keys are effectively converted to JavaScript property strings. Reading a missing key through `[]` or `.member` raises an error.

Instance methods:

- `has(key)` → Boolean.
- `get(key)` → value or `null`.
- `get(key, fallback)` → value or fallback.
- `set(key, value)` → mutates the Map and returns `null`.
- `remove(key)` → deletes the key and returns `null`.

Dot access on a Map is key access except for special method calls.

### 7.3. Record

Declaration: `record Name { field: Type, ... }`. Field names must be unique within the declaration. Literal: `Name { field: expression, ... }`. Every declared field must be supplied exactly once; unknown or duplicate fields raise a runtime error.

Supported declared types:

```text
Int Float Text Bool Null List Map Function Record Choice Maybe Outcome
```

Declared Record/Choice type names are also supported. Validation occurs when a value is created, not statically. `Int` requires an integer-valued JS number; `Float` accepts any JS number; `Record`/`Choice` accept any value of the respective broad category.

Direct Record-field assignment is rejected. The implementation does not deep-freeze nested Lists/Maps.

### 7.4. Choice

Declaration: `choice Name { Variant, Payload(Type, ...) }`. A zero-payload variant creates a Choice value; a payload variant declares a callable constructor. Construction validates exact arity and declared payload types.

The canonical constructor form is `ChoiceName.Variant(...)`; a zero-payload variant is `ChoiceName.Variant`. The unqualified `Variant(...)`/`Variant` form remains as a compatibility alias only when the name is not already used in the current or parent Environment. On collision, use the qualified form. If a Choice declares a payload variant with the same name as the Choice type, `ChoiceName(...)` is also callable and delegates to that variant. `switch` supports `on ChoiceName.Variant(binding, ...)` and `on ChoiceName.Variant`. Qualified matching checks both the Choice name and the variant name.

## 8. Switch and pattern matching

Form:

```ozvx
switch expression {
  on pattern { ... }
  else { ... }
}
```

The switch expression is evaluated once. Cases are tested in source order; the first matching branch executes. At most one `else` branch is accepted. The parser does not enforce `else` as the final branch, though placing it last is recommended.

Supported patterns:

- String, integer, fractional, `true`, `false`, and `null` literals.
- `none`.
- Bare identifier: a binding pattern for non-Choice values. For a Choice value, it matches only a zero-payload variant of the same name when the identifier resolves to the corresponding unambiguous Choice alias; otherwise the branch does not match and no binding is created.
- `some(name)`, `ok(name)`, `fail(name)` — corresponding value with one binding.
- `Variant(name, ...)` — compatible unqualified Choice pattern; when the alias is unambiguous, its Choice type is checked. `ChoiceName.Variant(name, ...)` — qualified pattern that checks both the Choice type and variant.

Pattern variables are added to a branch-local Environment. List/Map/Record destructuring, guards, wildcard syntax, alternation, exhaustiveness checking, and compile-time type narrowing are absent.

An unqualified `Variant(...)` pattern is resolved only when the corresponding short alias is actually bound to an unambiguous Choice constructor. If that name is occupied by another binding, the unqualified pattern does not match a Choice value; use `ChoiceName.Variant(...)`. Qualified patterns always verify both the Choice type and the variant. The same rule applies to zero-payload Choices.

## 9. Maybe and Outcome

Global constructors:

- `some(value)` — present `Maybe` value.
- `none` — a distinct literal, not equal to `null`.
- `ok(value)` — successful `Outcome`.
- `fail(value)` — unsuccessful `Outcome`.

`some`, `ok`, and `fail` each accept exactly one argument. These values are not exceptions. They can be matched with `some(x)`, `none`, `ok(x)`, and `fail(x)` patterns.

## 10. Modules: imports and exports

Supported forms:

```ozvx
import math
import helpers
import { name, other } from "./helpers.ozvx"
export fn public_fn() { ... }
export let value = 1
export const LIMIT = 10
export record User { name: Text }
export choice Status { Ready }
export { name, other } from "./source.ozvx"
```

- `import <identifier>` first resolves a known standard-library module; otherwise it tries `<identifier>.ozvx` relative to `basePath`.
- `import { names } from "path"` loads a file and binds selected exports.
- `export` supports function/let/const/record/choice declarations.
- Re-export supports selected names from a file.
- No default exports, wildcard imports, aliases, package resolver, or package registry exist.
- File modules execute in a separate Environment whose parent is the global Environment.
- Only explicitly exported bindings are visible to importers.
- Successfully initialized modules are cached by resolved absolute path per Interpreter instance.
- A module already being loaded is treated as a circular import and rejected.
- Failed initialization is not stored as a successful cache entry; the loading marker is removed in `finally`.
- Namespace imports are represented as Map-like runtime values.

The CLI entry file path is resolved from the shell working directory; imports are resolved relative to the importing file.

## 11. Built-ins and standard library

### 11.1. Global built-ins

| Name | Arity | Behavior |
|---|---:|---|
| `print(...values)` | 0..∞ | Writes values separated by spaces and LF; returns null. |
| `len(value)` | 1 | Number of Unicode code points in Text, number of List elements, or number of Map entries. |
| `type(value)` | 1 | Runtime type name. |
| `str(value)` | 1 | Runtime string representation. |
| `int(value)` | 1 | Truncates number; parseInt string; Bool → 1/0. |
| `float(value)` | 1 | Number unchanged; parseFloat string; Bool → 1/0. |
| `bool(value)` | 1 | Applies truthiness. |
| `is_int(value)` | 1 | Number and `Number.isInteger`. |
| `is_float(value)` | 1 | Number and not `Number.isInteger`. |
| `is_text(value)` | 1 | String. |
| `is_bool(value)` | 1 | Boolean. |
| `is_null(value)` | 1 | null. |
| `is_list(value)` | 1 | List tag. |
| `is_map(value)` | 1 | Map tag. |
| `input([prompt])` | 0..1 | Synchronously reads stdin; writes optional prompt. |
| `error(message)` | 1 | Throws OzvyxError. |
| `assert(condition[, message])` | 1..2 | Throws when condition is false-like. |
| `some(value)` | 1 | Maybe constructor. |
| `ok(value)` | 1 | Outcome success constructor. |
| `fail(value)` | 1 | Outcome failure constructor. |

Exact implementation details: `int("12x")` may return `12`, and `float("1.5x")` may return `1.5`, because `parseInt`/`parseFloat` are used rather than strict numeric parsing. `is_float(3.0)` is false because numbers use one JS Number representation.

### 11.2. Standard-library modules

Modules are imported using `import <name>`.

**`math`**

- Constants: `pi`, `e`.
- `abs(1)`, `sqrt(1)`, `pow(2)`, `floor(1)`, `ceil(1)`, `round(1)`, `sin(1)`, `cos(1)`, `tan(1)`, `random(0)`, `random_int(2)`.
- `random_int(min,max)` requires integer bounds and `min <= max`; maximum is inclusive.

**`text`**

- `upper(1)`, `lower(1)`, `contains(2)`, `find(2)`, `starts_with(2)`, `ends_with(2)`, `trim(1)`, `replace(3)`, `repeat(2)`, `reverse(1)`, `split(2)`, `join(2)`.
- Implementation delegates to JavaScript string APIs. `reverse` reverses Unicode code points and preserves surrogate pairs. Grapheme-aware reversal is not implemented.

**`list`**

- `range(2..3)`, `contains(2)`, `index(2)`, `map(2)`, `filter(2)`, `reduce(3)`, `sum(1)`, `min(1)`, `max(1)`, `reverse(1)`, `sort(1)`.
- `range(start,end[,step])` excludes `end`, defaults step to 1, rejects step 0, and requires finite numeric arguments.
- `map`/`filter`/`reduce` invoke callables through the Interpreter.
- `min`/`max` reject empty Lists; `sort` uses numeric comparator `a-b`.

**`map`**

- `keys(1)`, `values(1)`, `has(2)`, `get(2..3)`, `set(3)`, `remove(2)`, `merge(2)`.
- `map.set`, `map.remove`, and `map.merge` return new Map values (pure helpers), unlike mutating instance methods.

**`io`**

- `read_file(1)`, `read_lines(1)`, `write_file(2)`, `append_file(2)`, `exists(1)`, `remove(1)`.
- Uses synchronous Node.js `fs`; these are real filesystem operations. `append_file` appends LF. `remove` calls `unlinkSync`.

**`json`**

- `parse(1)`, `stringify(1..2)`.
- Converts JSON objects to Maps and arrays to Lists; serializes primitives/Lists/Maps; other tagged values are serialized using `toString`.

**`time`**

- `now(0)` — `Date.now()` milliseconds since Unix epoch.
- `sleep(1)` — synchronous blocking through `Atomics.wait`; accepts finite milliseconds ≥ 0.
- `format(2)` — local JS Date/time; replaces `YYYY`, `MM`, `DD`, `HH`, `mm`, `ss`.

**`env`**

- `get(1)`, `set(2)`, `has(1)` — reads/writes the current Node.js process `process.env`.

## 12. Runtime errors and diagnostics

The main error type is `OzvyxError`, with `name`, `message`, `line`, `file`, `column`, `start`, `end`, and `callStack` fields plus `format()`. `start`/`end` are UTF-16 offsets and `end` is exclusive. Lexer tokens carry `line`, `column`, `start`, and `end`; Parser syntax errors use the current token position. Runtime errors may still have only `line` and `file` when the AST node does not retain an exact position. The implementation may also set `.cause` when wrapping native errors. Stable numeric diagnostic codes do not exist.

Error sources include lexer/parser failures, undefined bindings, constant reassignment, invalid operand types, division/remainder by zero, invalid calls/arity, invalid List indexes, missing Map keys, Record field/type validation, Choice payload validation, invalid loop iterable/count, missing module, missing export, circular import, and standard-library failures.

Lexer tokens carry `line`, `column`, `start`, and `end`; columns and offsets are measured in UTF-16 code units, columns are one-based, offsets are zero-based, and `end` is exclusive. Parser syntax errors use the current token position. Runtime diagnostics do not yet guarantee a full source range for every AST expression. The call stack stores language function names; it is not a full JS stack and does not provide a separate source line for every frame.

## 13. CLI

Actual `dist/cli.js` commands:

```text
ozvyx run <file>
ozvyx check <file>
ozvyx --version | -v
ozvyx --help | -h
```

`run` executes one `.ozvx` file. `check` lexes and parses without execution and prints `Синтаксис корректен`. `--help` and a missing command show help. `run`/`check` require exactly one path; script arguments are unsupported. Unknown commands or invalid argument counts exit with code 1; help/version exit 0; runtime failures set `process.exitCode = 1`.

The CLI resolves the file path relative to `process.cwd()` and sets the script directory as `basePath` for module imports. `input` reads stdin, `print` writes stdout, and errors go to stderr.

`npm run build` aliases `npm run check`; there is no separate transpile/bundle build step.

## 14. Public JavaScript API

The package is ESM. `package.json` points `main` and export `.` to `compiler/index.mjs`, registers `dist/cli.js` as `ozvyx`, and requires Node.js `>=20`.

Actual package-root exports:

- `run(source, options = {})`: Lexer → Parser → new Interpreter(options) → execute; `options.file` defaults to `<unknown>`.
- `check(source, options = {})`: Lexer → Parser → `true`; it does not execute code or perform semantic/type analysis.
- `Lexer`.
- `Parser`.
- `Interpreter`.

Confirmed Interpreter methods:

- `new Interpreter(options = {})`, using `basePath` and `file`.
- `setVariable(name, value, isConst = false)` — validates the name against an ASCII identifier regex, rejects `undefined`, and returns `this`. The documentation recommends JS primitive host values (`string`, `number`, `boolean`, `null`); the implementation does not strictly validate other host-value types.
- `getVariable(name)` — reads a global binding and throws if absent.
- `run(sourceOrProgram)` — accepts source text or a Program AST and returns the last statement result.

`OzvyxError`, `Environment`, internal control-flow signals, and AST node classes are not exported from the package root. Although `Lexer`, `Parser`, and `Interpreter.run(Program AST)` are exposed, stability of low-level token/AST representation is not defined by a separate versioned API contract — Open Question.

## 15. Known limitations and Open Questions

The following items do not block this release, but they limit the contract or require separate decisions for a future MINOR/MAJOR:

1. **Low-level API:** `Lexer` and `Parser` are exported, and `Interpreter.run()` accepts a Program AST, but Token/AST structure is not yet declared a separately versioned stable API. Prefer high-level `run()` and `check()` until an AST contract is published.
2. **Runtime source locations:** Lexer tokens and Parser syntax errors include line/column/offset/range. Not every AST node retains a complete source span; some runtime errors therefore contain only file/line.
3. **String positions:** `len()` and `text.reverse()` operate on Unicode code points, while `text.find()` returns a UTF-16 code-unit offset. Grapheme-aware indexing/reversal is not implemented.
4. **Multiline source:** a physical LF inside a quoted string is accepted by the current implementation; general line continuation for arbitrary expressions is not supported. Portable code should follow the explicit Parser-supported newline positions.
5. **Statement separators:** in selected cases the Parser accepts adjacent statements without an explicit `NEWLINE`/`;`. This is discouraged and must not be used as a code-compression technique.
6. **Numeric model:** numbers use JavaScript `number`; distinct Int64/BigInt/Decimal types and strict decimal arithmetic are not part of 1.0.0.
7. **Security:** the Runtime is not a sandbox and must not execute untrusted code without external process isolation.

Decisions accepted for 1.0.0 Release are listed in Appendix A. They are not unresolved items from the earlier ADR review.


## Appendix A. Accepted Release architecture decisions

- Same-scope redeclarations are rejected; child-scope shadowing is preserved.
- `ChoiceName.Variant` is canonical; unqualified constructors remain compatibility aliases only when unambiguous. Qualified patterns verify the Choice type.
- Identifiers remain ASCII-only in 1.0.0.
- Unknown escapes are errors.
- `len` and `text.reverse` operate on Unicode code points; `text.find` returns UTF-16 code-unit offsets.
- Record fields are shallowly immutable; nested Lists/Maps remain mutable.
- Lexer tokens and parser syntax diagnostics carry UTF-16 source positions. Full runtime source maps are deferred.
- `check()` remains a syntax check, not a semantic or type checker.
- The AST Interpreter remains the reference execution engine. Bytecode VM/JIT are research items, not 1.0.0 features.
- The Runtime is not a sandbox. Execute only trusted scripts or isolate the host process externally.
- Memory management is provided by the Node.js/V8 host. No native FFI contract is shipped.
