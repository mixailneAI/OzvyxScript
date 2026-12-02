# OzvyxScript 1.0.0 Release — Accepted Architecture Decisions

**Status:** decisions selected by the technical lead under the founder's delegation and implemented/documented in the Release tree.

This is the final decision record for `1.0.0 Release`. `ADR-0001-0012-RU.md` retains the explored alternatives; where wording differs, this file is authoritative.

## ADR-0001 — `let` and `const` redeclaration

**Decision:** reject redeclaration of a name in the same `Environment` for `let`, `const`, `fn`, `record`, and `choice`. Check `let`/`const` before evaluating the initializer. Child-scope shadowing remains allowed. Use `=` to update a binding.

**Rationale:** prevent accidental value loss and sticky-constant behavior while keeping lexical scoping predictable. Beta scripts that used redeclaration as overwrite must be migrated.

## ADR-0002 — Choice namespaces and constructors

**Decision:** canonical syntax is `ChoiceName.Variant(...)`; a zero-payload variant is `ChoiceName.Variant`. The short `Variant(...)` form remains only while its alias is free in the environment chain. A collision never overwrites an existing name; use the qualified form. An unqualified pattern matches only when its alias resolves to the matching Choice type; a colliding non-Choice binding never creates a permissive variant-name match. `switch` supports `on ChoiceName.Variant(x)` and `on ChoiceName.Variant`; qualified matching checks both Choice and variant names. For compatibility, `ChoiceName(...)` remains callable when a payload variant has the same name as its Choice type.

**Rationale:** prevent collisions between variants with the same spelling without immediately removing the existing concise syntax.

## ADR-0003 — Unicode identifiers

**Decision:** keep identifiers ASCII-only in `1.0.x`. Unicode is allowed in string values and comments. Host API `setVariable()` follows the same ASCII identifier rule.

**Rationale:** maintain a portable grammar without drifting Unicode tables across Node.js versions. Unicode identifiers require a separate `ID_Start`/`ID_Continue`, normalization, and confusables specification and are outside this release.

## ADR-0004 — Unknown escape sequences

**Decision:** an unknown or unfinished escape is a lexical error. Supported escapes are `\\n`, `\\t`, `\\"`, and `\\\\`.

**Rationale:** avoid silently dropping backslashes and corrupting paths or data. To encode a literal `\\q`, write `\\\\q` in source.

## ADR-0005 — Unicode string semantics

**Decision:** `len(Text)` and `text.reverse(Text)` operate on Unicode code points. `text.find(Text, Search)` retains JavaScript `indexOf` semantics and returns a UTF-16 code-unit offset. Grapheme-cluster operations are not promised.

**Rationale:** prevent surrogate-pair corruption without introducing runtime-dependent grapheme segmentation. The difference between length and search index units is explicitly documented.

## ADR-0006 — Record immutability

**Decision:** shallow immutability. Record fields cannot be rebound after construction; nested Lists and Maps remain mutable.

**Rationale:** this matches the runtime model and preserves ordinary collection behavior. Deep freezing requires separate copy/ownership semantics and would be more disruptive.

## ADR-0007 — Source locations

**Decision:** Lexer tokens carry `line`, `column`, `start`, and `end`. `column` is one-based UTF-16 code units; `start`/`end` are zero-based UTF-16 offsets; `end` is exclusive. Parser syntax errors pass token positions to `OzvyxError`, and `format()` displays the column. Runtime errors keep file/line, but complete AST source maps and spans for every runtime expression are deferred.

**Rationale:** improve diagnostics and establish a Debugger foundation without rewriting the AST.

## ADR-0008 — Syntax vs semantic checking

**Decision:** `check()` remains a lexical and syntactic check. It returns `true` for grammatically valid source even when a name is unresolved; semantic analysis/type checking are not part of `1.0.0`.

**Rationale:** preserve the public API contract. A future Semantic Analyzer should be introduced as a separate API/CLI capability in a compatible MINOR release.

## ADR-0009 — Debugger

**Decision:** a full Debugger is not part of `1.0.0`. Future design should instrument the existing Interpreter with statement boundaries, call enter/leave events, environment snapshots, and pause/resume control. Logging is not a substitute for a debugger.

**Rationale:** preserve the current execution engine; true breakpoints and stepping require a separate design for source maps and execution hooks.

## ADR-0010 — Runtime security

**Decision:** `1.0.0` is not a sandbox and executes trusted code in the full Node.js process context. Documentation explicitly warns about filesystem access, process environment access, and blocking `time.sleep`. Do not add fake `permissions` switches. Future secure execution should use capability-based host APIs and OS-level process/container isolation; Node's `vm` module alone is not a sufficient security boundary.

**Rationale:** state the real security boundary and do not claim isolation that does not exist.

## ADR-0011 — Interpreter and Bytecode VM

**Decision:** retain the AST tree-walking Interpreter as the reference backend for `1.0.0`. A Bytecode VM is a separate research prototype for a later stage; it cannot replace the Interpreter before differential conformance, benchmarks, and compatibility gates pass. JIT/native code generation is deferred.

**Rationale:** minimize risk to the working Beta and preserve reference semantics for future backends.

## ADR-0012 — Garbage collection and FFI

**Decision:** memory management remains with Node.js/V8 GC. `1.0.0` ships a JavaScript embedding API but does not claim a universal/native FFI or stable ABI. Native FFI requires a separate ownership/lifetime contract, handle model, and threading rules.

**Rationale:** avoid unsafe manual ownership in a runtime that does not manage native allocations itself.

## Additional Release limitations

- No async/await, threads API, JIT, Bytecode VM, native backend, language-owned GC, Sandbox, public plugin API, macros, reflection, anonymous function expressions, static Type Checker, or Semantic Analyzer.
- `check()` does not execute code or resolve names.
- Runtime can access process resources; execute only trusted scripts.
- The supported execution platform is Node.js `>=20`. Android/iOS/embedded are not declared supported targets for this version.
- A Release archive does not imply publication to npm or GitHub.
