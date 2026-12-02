# OzvyxScript 1.0.0 — Regression Baseline и Release QA Plan

**Статус:** исходная Beta-база сохранена; Release regression suite реализован и прошёл локально. Полный fuzz/security/performance/platform plan остаётся будущей работой.

## 1. Точная baseline-среда

- Source archive: `OzvyxScript-v1.0.0-source.tar(1).gz`
- SHA-256: `d9a03fe6b7cc11ce178ec490c543c2c0e6c1475f6b125c5ab5b90e6031d7e13a`
- Node.js: `22.16.0`
- npm: `10.9.2`
- package version in archive: `1.0.0`
- External package dependencies: отсутствуют в `package.json`.

Архив распакован отдельно; исходники не редактировались.

## 2. Подтверждённая исходная тестовая база

Повторный запуск `npm test` в каталоге проекта завершился успешно:

| Suite | Команда | Результат |
|---|---|---:|
| Project check | `npm run check` | PASS — обновлённое число JS/Markdown файлов, local links, release metadata |
| Language fixtures | `npm run test:cases` | 23 passed, 0 failed, 0 skipped |
| Interpreter assertions | `npm run test:interpreter` | 68 assertions passed |
| Release regressions | `npm run test:release` | 35 assertions passed |
| Examples | `npm run test:examples` | 7 passed, 0 failed |
| Aggregate | `npm test` | PASS |

Полный baseline — не только общий PASS, но и конкретные файлы в `tests/cases/`, `tests/interpreter.test.mjs`, `examples/` и фактический вывод runner-ов. Их нужно сохранить неизменными при расширении test set.

## 3. Правила расширения

1. Не удалять, не пропускать и не ослаблять текущие 23 fixtures, 68 assertions и 7 examples.
2. Не менять expected output только для зелёного статуса. Каждое изменение golden result сопровождается объяснением, спецификацией и review.
3. Отделять `language conformance`, `runtime regression`, `API compatibility`, `security`, `performance` и `platform` suites.
4. Каждый обнаруженный дефект сначала превращать в failing regression test; только затем исправлять.
5. Для Beta → Release сохранить копию baseline и запустить те же fixtures на Beta и Release candidate.
6. Отмечать тестовые категории, которые пока не покрываются, чтобы не выдавать отсутствие теста за PASS.

## 4. Новая матрица регрессии

### 4.1. Lexer

- ASCII identifier boundaries: `_x`, `x0`, invalid digit-first, hyphen.
- Все reserved words, отдельно `from`.
- Integer/decimal boundary: `0`, `001`, `1.0`, `1.`, `.5`, exponent syntax.
- Каждая поддерживаемая escape sequence.
- Unknown escape `\\q`, trailing backslash, unterminated string.
- Raw Unicode inside string; Unicode identifier rejection/acceptance согласно утверждённому ADR.
- LF, CRLF, CR, tab, semicolon, comment at EOF.
- Unexpected punctuation and exact line reporting.

### 4.2. Parser и grammar

- Все statement forms и expression forms из spec.
- Precedence/associativity pairwise tests.
- Nested calls, indexing and member chains.
- Assignment l-values: identifier, List index, Map index/member, Record member rejection.
- Function parameter duplicates, default expressions, required parameter after default.
- Trailing commas and newline locations in calls/List/Map/Record/Choice.
- Export/import syntactic variants.
- Invalid patterns and duplicate `else`.
- Parser error location and token boundary cases.

### 4.3. Binding / Environment

- First declaration and reads.
- `let` reassignment; `const` reassignment failure.
- Same-scope duplicate `let`/`const`/function/record/choice according to ADR.
- `let` vs existing `const` and `const` vs existing `let`.
- Child-block shadowing and parent assignment.
- Closure capture, recursion, nested closures.
- Host `setVariable` validation and const behavior.

### 4.4. Values, operations and collections

- Numeric type boundaries, negative numbers, NaN/Infinity generated via built-ins.
- Strict operand type combinations for each operator.
- Zero division/remainder.
- Truthiness table and short-circuit side effects.
- Structural equality for every tagged value.
- List bounds, mutators, empty pop, remove_at.
- Map key coercion, missing key, dot/bracket access, instance vs stdlib method mutation behavior.
- Record every required/unknown/duplicate/missing field and all built-in/custom types.
- Shallow immutability behavior for nested List/Map.
- Choice constructor arity/types, same variant names across Choice types, pattern matching pair identity.
- Maybe/Outcome success/failure and pattern binding.

### 4.5. Functions and control flow

- Arity validated before side effects in arguments.
- Defaults evaluated left-to-right in function environment.
- Positional binding around optional/required slots.
- Calls through variable, module member and collection higher-order functions.
- `return` inside nested blocks/loops/switch.
- Escaping return/break/continue errors.
- `break` from switch and loop; `continue` through switch nested in loop.
- `until` pre-test behavior; finite and infinite `repeat`; zero count; invalid count.
- `for` list/map iteration, key/value entry shape, invalid iterable.

### 4.6. Modules

- Standard module import precedence over file `<name>.ozvx`.
- Namespace import, selected import, re-export.
- Private symbol rejection and missing named export.
- Relative imports from nested modules.
- Module cache per Interpreter instance.
- One-time side effects on cached module.
- Circular import and failed-module retry cleanup.
- Two Interpreter instances have independent caches/environments.

### 4.7. Standard Library

- Exact arity for every function in `callables.mjs`.
- Boundary and invalid inputs for each builtin.
- `int`/`float` permissive parsing behavior.
- UTF-16 vs Unicode behavior after ADR decision.
- `list.range` positive/negative step, exclusive end, zero step, finite inputs.
- JSON round-trip and unsupported tagged values.
- File operations in an isolated temporary directory; no tests may mutate repository files.
- `env` tests use unique temporary variable names and restore prior state.
- `time.sleep` tests should use small delays and avoid flaky timing assertions.

### 4.8. Error behavior

- Error class/name/message/file/line/callStack/format output.
- Syntax vs runtime errors.
- Builtin native error wrapping and `.cause`.
- Arity errors occur before argument side effects.
- Error state restored correctly after nested module/function failure.
- No assertion on unstable full error text unless text is an accepted public contract.

### 4.9. Public API / package / CLI

- Root exports exactly `run`, `check`, `Lexer`, `Parser`, `Interpreter` unless ADR approves additive API.
- `run(source, options)` result and file/basePath behavior.
- `check()` returns true for syntactically valid but semantically unresolved identifiers; this is current syntax-only contract.
- `Interpreter` source and Program-AST entry paths.
- `setVariable`/`getVariable`, undefined rejection, invalid host identifier.
- Package ESM import from a clean temporary consumer project.
- `ozvyx --help`, `--version`, `run`, `check`, unknown command, missing path, too many paths, missing file.
- Exit codes, stdout and stderr separation.
- Relative entry path vs module import path behavior.

## 5. Differential Beta → Release testing

Сформировать immutable snapshot папки текущего Beta source и fixture corpus. Для каждого portable script запускать Beta и Release candidate и сравнивать:

- stdout;
- return value (через JS embedding harness);
- error class/message/location;
- filesystem/env side effects where relevant;
- module cache / export behavior.

Исключения допускаются только по утверждённым compatibility ADR и должны быть внесены в `BREAKING-CHANGES.md`/migration notes. Не использовать автоматически сгенерированный diff как единственный критерий корректности.

## 6. Fuzzing и robustness — отдельный следующий слой

- Lexer mutation fuzz: random bytes/Unicode, unterminated strings, nested delimiters.
- Grammar-based AST/source generation для expressions, loops, modules и patterns.
- Runtime stress: deeply nested calls, recursion limit, large Lists/Maps, repeated imports.
- Differential parse/run checks against baseline interpreter where semantics are expected unchanged.
- Timeouts и memory caps на уровне test process; fuzz corpus сохранять для воспроизводимости.
- Minimize crashing inputs и конвертировать их в permanent regression fixtures.

Fuzzing ещё не запускался и не должен считаться частью пройденного baseline.

## 7. Performance и platform matrix

Performance suite должна измерять отдельно Lexer, Parser, Interpreter execution, module load/cache, stdlib operations, memory peak and GC pressure. Benchmark harness фиксирует Node version, OS, CPU, warm-up, iterations, median/p95, variance, input size и commit SHA. Сравнение выполняется на одной машине/окружении; не сравнивать прежние одиночные timings с новым harness.

Минимальный release smoke matrix: Node.js minimum supported major (сейчас `>=20`) и текущая выбранная LTS; Linux, Windows, macOS — только если фактически доступны runners. Android/iOS/embedded остаются unsupported targets до отдельной реализации и проверки.

## 8. Release gates

- Все legacy suites проходят без ослабления.
- Все new mandatory tests проходят.
- Нет незакрытых Critical/High defects.
- Каждое известное отклонение от spec перечислено.
- Package installation и CLI smoke проходят в чистом окружении.
- Regression corpus Beta → RC имеет reviewed diff.
- Test report содержит команды, Node/npm, OS, commit SHA и archive checksum.

## 9. Что не является подтверждённым сейчас

На текущем этапе не выполнены fuzzing, security audit, full coverage, benchmark comparison и cross-platform CI. Этот файл — план их проведения, а не отчёт о завершении.


## 10. Фактический Release-прогон

Локально выполнено на Node.js 22.16.0 / npm 10.9.2: `npm test` проходит; текущие suites дают 23 language fixtures, 68 legacy runtime assertions, 42 release regression assertions и 7 runnable examples. `npm pack` создан; clean consumer installation подтвердил ESM imports, `run`, `check`, `Interpreter`, `Lexer`, `Parser` и CLI `run`/`check`/`--version`. GitHub Actions workflow содержит Node.js 20/22/24 matrix, но удалённые runners в этой среде не запускались и не считаются подтверждёнными.
