# Compatibility and behavior changes

## 1.1.0 review candidate

The candidate is intended as a MINOR release and retains the 1.0.0 language syntax, name-resolution rules, module format and public top-level commands. The following additions and safety limits need explicit owner review.

### Preserved defaults

- `int(value)` and `float(value)` still use the 1.0.0 `parseInt` / `parseFloat` prefix conversion for strings. Their additive second argument `true` enables strict whole-string decimal conversion.
- `input(prompt)` keeps 1.0.0 trailing whitespace trimming. `input(prompt, true)` preserves it.
- `io.read_lines(path)` normalizes CRLF/CR to LF but keeps the prior `split("\n")` result shape, including an empty item after a final newline and `[""]` for an empty file. `io.read_lines(path, true)` removes exactly the final empty item, including the empty-file placeholder.
- Existing CLI commands `--version`, `--help`, `run <file>` and `check <file>` remain available. Program arguments are additive and must follow `--`.

### New protective limits — review carefully

- `Interpreter.maxCallDepth` defaults to 256 (valid configured range 1..512). Recursive programs that previously reached the host stack limit may now fail earlier with a language-level error.
- `Interpreter.maxRangeItems` defaults to 1,000,000. A range exceeding this cap fails rather than allocating unbounded memory. A host may set a different non-negative safe integer or `Infinity` when it deliberately accepts the resource risk.
- `list.range()` throws if addition fails to advance the current JavaScript Number.

These changes are motivated by deterministic failure and memory/stack protection. The owner should confirm whether these defaults are acceptable for a 1.1 MINOR release.

### Grammar and diagnostics

- Empty Record literals, e.g. `record Empty {}
let value = Empty {}`, are now accepted. In `if`, `until` and `switch` conditions/values, wrap an empty Record literal in parentheses to distinguish it from the following control-flow block.
- `OzvyxError.format()` can include a source excerpt and caret when source text is available. Syntax token offsets remain UTF-16 offsets.

## 1.0.0 release policy

No 1.0.0 public syntax or semantics are intentionally removed in this candidate. For the normative stable contract, see [the 1.0.0 specification](spec/OzvyxScript-Language-Specification-1.0.0-EN.md) and [the 1.1.0 delta specification](spec/OzvyxScript-Language-Specification-1.1.0-EN.md).
