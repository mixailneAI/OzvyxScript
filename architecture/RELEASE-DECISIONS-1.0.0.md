# OzvyxScript 1.0.0 Release — принятые архитектурные решения

**Статус:** решения выбраны техническим руководителем по делегированию основателя и реализованы/зафиксированы в Release-дереве.

Этот документ является итоговым источником решений для `1.0.0 Release`. Подробный файл `ADR-0001-0012-RU.md` сохраняет исследованные альтернативы; если формулировки расходятся, приоритет имеет этот итоговый документ.

## ADR-0001 — Повторные объявления `let` и `const`

**Решение:** запрещать повторное объявление имени в одной и той же `Environment` для `let`, `const`, `fn`, `record` и `choice`. Проверка `let`/`const` выполняется до вычисления initializer. Затенение имени в дочерней области видимости разрешено. Для изменения значения используется `=`.

**Причина:** предотвращение случайной потери значения и sticky-const-семантики, предсказуемая модель областей видимости. Beta-скрипты, использовавшие повторное объявление как перезапись, должны быть мигрированы.

## ADR-0002 — Пространства имён и конструкторы Choice

**Решение:** канонический синтаксис — `ChoiceName.Variant(...)`, nullary variant — `ChoiceName.Variant`. Краткая форма `Variant(...)` сохраняется, только если alias свободен в цепочке окружений. Коллизия не перезаписывает существующее имя; применяется квалифицированная форма. В `switch` доступны `on ChoiceName.Variant(x)` и `on ChoiceName.Variant`; квалифицированное сопоставление проверяет и имя Choice, и имя варианта. Для обратной совместимости поддержан вызов `ChoiceName(...)`, когда существует payload-вариант с тем же именем, что и Choice type.

**Причина:** предотвращение конфликтов одинаково названных вариантов без одномоментного отказа от существующего короткого синтаксиса.

## ADR-0003 — Unicode identifiers

**Решение:** оставить идентификаторы ASCII-only в `1.0.x`. Unicode разрешён в строковых значениях и комментариях. Host API `setVariable()` использует те же ASCII-правила.

**Причина:** единая переносимая грамматика и отсутствие зависимости от версии Unicode-таблиц Node.js. Unicode identifiers требуют отдельной спецификации `ID_Start`/`ID_Continue`, normalization и confusables; это не входит в текущий release.

## ADR-0004 — Неизвестные escape-последовательности

**Решение:** неизвестная или незавершённая escape-последовательность — лексическая ошибка. Поддерживаемые escapes: `\\n`, `\\t`, `\\"`, `\\\\`.

**Причина:** не допускать тихой потери обратной косой черты и незаметного повреждения путей/данных. Для буквального `\\q` в исходнике пишется `\\\\q`.

## ADR-0005 — Unicode semantics строк

**Решение:** `len(Text)` и `text.reverse(Text)` используют Unicode code points. `text.find(Text, Search)` сохраняет JavaScript `indexOf` semantics и возвращает UTF-16 code-unit offset. Grapheme-cluster operations не обещаются.

**Причина:** исправить разрушение surrogate pairs в reverse без введения runtime-зависимой сегментации grapheme clusters. Разницу единиц длины и индексации явно документировать.

## ADR-0006 — Immutability Records

**Решение:** shallow immutability. Поля Record нельзя переназначить после создания; вложенные Lists/Maps остаются изменяемыми.

**Причина:** это фактическая модель текущего Runtime, сохраняющая обычное поведение коллекций. Deep-freeze потребовал бы отдельной семантики копирования/совместного владения и был бы несовместимее.

## ADR-0007 — Source Locations

**Решение:** Lexer tokens содержат `line`, `column`, `start`, `end`. `column` — one-based UTF-16 code units; `start`/`end` — zero-based UTF-16 offsets; `end` exclusive. Parser syntax errors передают эти позиции в `OzvyxError`, а `format()` отображает столбец. Runtime errors сохраняют file/line, но full AST source maps и отдельные spans для каждого runtime expression отложены.

**Причина:** улучшить диагностику и создать основу для Debugger без полной переработки AST.

## ADR-0008 — Синтаксическая и семантическая проверка

**Решение:** `check()` остаётся лексической и синтаксической проверкой. Она возвращает `true` для грамматически корректной программы даже при неизвестном имени; semantic analysis/type checking не входят в `1.0.0`.

**Причина:** не менять смысл публичного API в стабильной версии. Будущий Semantic Analyzer должен появиться как отдельная API/CLI-возможность в совместимом MINOR.

## ADR-0009 — Debugger

**Решение:** полноценный Debugger не входит в `1.0.0`. Будущую архитектуру строить поверх событий/инструментирования существующего Interpreter: statement boundaries, call enter/leave, environment snapshots, execution pause/resume. Не подменять отладчик логированием.

**Причина:** сохранить текущий execution engine; полноценные breakpoints/step semantics требуют отдельного дизайна source maps и execution hooks.

## ADR-0010 — Security Runtime

**Решение:** `1.0.0` не является sandbox и исполняет доверенный код в полном контексте Node.js процесса. В документации явно предупреждать о filesystem, process environment и блокирующем `time.sleep`. Не добавлять фиктивные `permissions` опции. Будущую безопасную модель строить через capability-based host API и OS-level process/container isolation; V8 `vm` не считать достаточной security boundary.

**Причина:** честно зафиксировать фактическую границу безопасности и не обещать изоляцию, которой нет.

## ADR-0011 — Interpreter и Bytecode VM

**Решение:** сохранить AST tree-walking Interpreter как эталонный backend `1.0.0`. Bytecode VM — отдельный исследовательский прототип следующего этапа; он не заменяет Interpreter до differential conformance, benchmark и compatibility gate. JIT/native code generation отложены.

**Причина:** минимизировать риск для рабочей Beta и обеспечить reference semantics для будущих backend.

## ADR-0012 — Garbage Collection и FFI

**Решение:** управление памятью остаётся на стороне Node.js/V8 GC. `1.0.0` поддерживает JavaScript embedding API, но не объявляет universal/native FFI или стабильный ABI. Native FFI потребует отдельного ownership/lifetime contract, handle model и межпоточных правил.

**Причина:** не создавать небезопасную ручную модель владения в Runtime, который сам не управляет native allocation.

## Дополнительные ограничения Release

- Нет async/await, threads API, JIT, Bytecode VM, native backend, собственных GC, Sandbox, public plugin API, macros, reflection, anonymous function expressions, static Type Checker или Semantic Analyzer.
- `check()` не выполняет runtime и не разрешает имена.
- Runtime может обращаться к ресурсам процесса; запускайте только доверенные скрипты.
- Платформой исполнения является Node.js `>=20`. Android/iOS/embedded не объявляются поддержанными targets этой версии.
- Release archive не означает автоматическую публикацию в npm или GitHub.
