# OzvyxScript Language Specification 1.0.0

**Русская нормативная редакция · OzvyxScript 1.0.0 Release**  
**База исследования:** архив исходников GitHub Beta, SHA-256 `d9a03fe6b7cc11ce178ec490c543c2c0e6c1475f6b125c5ab5b90e6031d7e13a`.
**Область действия:** фактическое поведение отдельного дерева `1.0.0 Release`, подготовленного на этой базе; будущие возможности не включены.

> Это нормативная спецификация выпущенного исходного дерева `1.0.0 Release`. Она описывает только реализованные конструкции. Вопросы, прямо отмеченные как Open Question или limitation, не являются обещанием будущей функции.

## 1. Обозначения статуса

- **Observed** — подтверждено реализацией.
- **Documented** — описано в текущей документации.
- **Open Question** — контракт не определён достаточно точно.
- **Not in 1.0.0** — функция отсутствует и не должна подразумеваться.

## 2. Модель языка и исполнения

OzvyxScript 1.0.0 — динамически исполняемый скриптовый язык с Lexer, recursive-descent Parser, AST в виде plain JavaScript objects и AST Interpreter. Исходные файлы имеют расширение `.ozvx` и читаются как UTF-8.

Выполнение начинается с первого statement и продолжается по порядку. `run()` возвращает результат последнего верхнеуровневого statement. Внутреннее представление значений использует JavaScript primitives и tagged objects.

**Не входит в 1.0.0:** bytecode compiler/VM, JIT, native code generation, static type checker, semantic analyzer, async/await, собственный garbage collector, sandbox, user plugin API, macros, reflection и anonymous function expressions.

## 3. Лексическая грамматика

### 3.1. Пробелы и разделители

- Пробел `U+0020`, tab `U+0009` и carriage return `U+000D` пропускаются.
- Line feed `U+000A` создаёт токен `NEWLINE` вне строкового литерала.
- Точка с запятой `;` также создаёт `NEWLINE`; это разделитель statements, а не отдельный оператор.
- На верхнем уровне и внутри блоков Parser пропускает последовательности `NEWLINE` между statements. Parser не требует отдельного разделителя между всеми statements во всех случаях; полагаться на такое соседство не рекомендуется.
- Переносы строк явно пропускаются внутри параметров функций, аргументов вызовов, списков, словарей, `record`/`choice` declarations, `switch` branches, pattern bindings и отдельных форм import/export. Перенос строки не является общим оператором продолжения произвольного выражения.
- После закрывающей фигурной скобки `if` Parser временно пропускает переносы строк для поиска `else`.

Для переносимого кода завершайте каждый обычный statement переводом строки или `;`, а многострочные выражения форматируйте только в поддержанных Parser-ом позициях.

### 3.2. Комментарии

Символ `#` начинает однострочный комментарий до `LF` или конца файла. Он может находиться на отдельной строке или после кода. Строки `## ...` — обычные комментарии, используемые документацией как doc comments; отдельной семантики у них нет. Блочных комментариев нет.

### 3.3. Идентификаторы

Реальная лексическая форма:

```ebnf
Identifier = ("A".."Z" | "a".."z" | "_") ,
             { "A".."Z" | "a".."z" | "0".."9" | "_" } ;
```

Идентификаторы ASCII-only, регистр значим, дефис не разрешён. Unicode letters в идентификаторах не распознаются текущим Lexer-ом. Ключевые слова нельзя использовать как обычные идентификаторы.

Unicode identifiers не поддерживаются в `1.0.0`: идентификаторы ASCII-only. Unicode допускается в строковых литералах и комментариях. Расширение идентификаторов требует отдельного решения о Unicode version, normalization и защите от visually-confusable names.

### 3.4. Ключевые слова

Фактический набор `KEYWORDS` в `compiler/lexer.mjs`:

```text
let const fn if else switch on until for in repeat
break continue return import export from record choice
true false null some none ok fail
```

`from` присутствует в Lexer и Parser, хотя пропущено в таблице keywords текущего English syntax reference. В этой спецификации включено как зарезервированное слово. Все токены содержат line/column/start/end; start/end — UTF-16 offsets, end exclusive.

### 3.5. Числовые литералы

```ebnf
Integer = Digit , { Digit } ;
Float   = Digit , { Digit } , "." , Digit , { Digit } ;
Digit   = "0".."9" ;
```

Примеры: `0`, `42`, `19.95`, `0.5`. Знак не является частью литерала: `-5` — unary minus плюс integer. Экспоненциальная запись, разделители разрядов, hex/binary/octal literals и leading-dot float не реализованы.

Числа представлены JavaScript `number`. Runtime type name — `Int`, если `Number.isInteger(value)` true, иначе `Float`. Поэтому `3.0` имеет runtime type `Int`. Тип Record/Choice `Float` принимает любое JS number, включая целочисленное.

### 3.6. Строковые литералы

Строка начинается и заканчивается двойной кавычкой `"`. Реализованные escape sequences:

| Escape | Результат |
|---|---|
| `\n` | LF |
| `\t` | TAB |
| `\"` | `"` |
| `\\` | `\\` |

Поддерживаются только `\n`, `\t`, `\"` и `\\`. Неизвестная или незавершённая escape-последовательность вызывает `OzvyxError`; обратная косая черта больше не теряется молча. Для буквальной последовательности `\q` записывайте `\\q`.

Физический LF внутри строкового литерала принимается, добавляется в значение строки и увеличивает счётчик line. Это фактическое поведение Lexer 1.0.0; для переносимости и читаемости рекомендуется использовать явный escape `\n`. Незакрытая строка вызывает `OzvyxError`.

Строки хранятся как JavaScript UTF-16 strings. `len(text)` и `text.reverse()` работают по Unicode code points (не по grapheme clusters). `text.find()` возвращает позицию в UTF-16 code units, поскольку использует JavaScript `indexOf`. Комбинируемые знаки и emoji ZWJ sequences не объединяются в единый grapheme cluster.

### 3.7. Пунктуация и операторы

Фактически распознаются:

```text
+ - * / % = == != < > <= >= ! && ||
+= -= *= /= %=
( ) { } [ ] , : . ;
```

Неизвестный символ вызывает лексическую ошибку. `;` преобразуется в `NEWLINE`.

## 4. Синтаксис

Ниже приведён компактный EBNF, соответствующий конструкциям Parser-а. Это не обещание более широкого языка, чем реально реализован.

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

Дополнительные productions, в том числе импорты, типы, patterns и expression hierarchy:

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

Эта EBNF нормализует структуру Parser-а для чтения. Точное поведение необязательных запятых/переносов внутри `record` и `choice` деклараций и отсутствие обязательного разделителя между некоторыми соседними statements остаются implementation quirks; их следует зафиксировать отдельными тестами перед нормативной публикацией. В `RecordSuffix` распознаётся только после выражения, чей AST-узел имеет тип `Identifier`; поля literal разделяются запятыми. В декларациях типов Parser допускает более свободное разделение. Пустая Record declaration синтаксически допускается, но пустой `Name {}` literal текущий postfix parser не распознаёт. Assignment target грамматически шире допустимых целей: Interpreter проверяет assignability во время выполнения.

Важные Parser details:

- Function declaration обязана иметь имя; anonymous function expression отсутствует.
- Parameter names внутри одной функции обязаны быть уникальными.
- Defaults задаются `= expression`, arguments только positional.
- `return` без expression допустим перед `NEWLINE`, `}`, `EOF` и возвращает `null`.
- `repeat` без count является бесконечным циклом до control-flow exit.
- `break`, `continue`, `return` syntactically существуют, но допустимость контекста проверяется во время исполнения.
- `record` и `choice` declarations принимают comma/newline separated bodies; в текущем Parser запятые между декларативными полями/вариантами не всегда обязательны.

## 5. Выражения и приоритет операторов

От высшего приоритета к низшему:

1. Call `f(x)`, index `a[i]`, member access `a.b`.
2. Unary `!`, unary `-`.
3. `*`, `/`, `%`.
4. `+`, `-`.
5. `<`, `<=`, `>`, `>=`.
6. `==`, `!=`.
7. `&&`.
8. `||`.
9. `=`, `+=`, `-=`, `*=`, `/=`, `%=`.

Call/index/member цепочки разбираются как postfix expressions. Assignment — right-associative; остальные бинарные уровни parser-а — left-associative.

### 5.1. Арифметика и сравнения

- `+`: два числа складываются; два текста конкатенируются; текст с числом конкатенируется через `toString`. Другие сочетания вызывают runtime error.
- `-`, `*`, `/`, `%` требуют два числа.
- Деление и остаток по нулю вызывают runtime error.
- Сравнения `<`, `>`, `<=`, `>=` принимают две строки или два числа.
- `==` и `!=` используют runtime equality; для Lists, Maps, Records, Choices, Maybe и Outcome реализовано структурное сравнение в соответствующих ветвях `isEqual`.
- Числовая арифметика использует семантику JavaScript `number`.

### 5.2. Логика и truthiness

`&&` и `||` short-circuit и возвращают один из operand values, а не обязательно Boolean. `!` возвращает Boolean.

False-like values: `null`, `undefined` во внутренних/host случаях, `none`, `false`, числовой `0`, пустая строка, пустой List, пустой Map. Остальные значения truthy.

### 5.3. Присваивание

Допустимые targets: Identifier, IndexExpression, MemberExpression Map. Поддерживаемые compound assignment operators перечислены выше. List index должен существовать; Map index assignment может создать ключ. Record fields присваиванию не подлежат. Присваивание неизвестному идентификатору вызывает ошибку.

## 6. Statements и управление потоком

### 6.1. Переменные и константы

`let name = expr` объявляет binding, `const name = expr` объявляет binding с запретом переassign через `Environment.set`. Объявление возвращает значение initializer.

`const` защищает binding, а не deep-freeze объекта: содержимое List/Map может изменяться через операции над коллекцией. Прямое присваивание полю Record запрещено.

Повторное объявление имени в одной и той же Environment запрещено для `let`, `const`, функций, Record и Choice types; попытка вызывает `OzvyxError` с сообщением о повторном объявлении. Проверка выполняется до вычисления initializer у `let`/`const`. Shadowing имени в дочерней области видимости разрешено. Встроенные и внешние bindings из родительских окружений могут быть затенены обычным локальным объявлением.

### 6.2. Области видимости

Environment содержит `Map` bindings, `Set` const names и ссылку на parent Environment. Lookup/assignment идут по цепочке родителей. Blocks создают child Environment. Function calls создают environment, parent которого является closure environment. В `for` создаётся отдельный loop Environment для каждого элемента.

Function declaration захватывает текущий Environment (lexical closure). Функции — first-class values: именованную функцию можно передавать как аргумент и хранить в variable.

### 6.3. Условия

`if expression { ... } [else if ... | else { ... }]`. Условие проверяется по truthiness. Выполняется одна ветвь; результат statement — результат выполненного block или `null`, если ветви нет.

### 6.4. Циклы

- `until condition { ... }`: проверка перед итерацией; тело повторяется, пока condition false-like; завершение при truthy condition.
- `for name in expression { ... }`: поддерживает только List и Map. List отдаёт элементы; Map отдаёт Map с полями `key` и `value` на каждую запись. Иные значения вызывают ошибку.
- `repeat count { ... }`: count должен быть неотрицательным integer-valued number.
- `repeat { ... }`: бесконечный цикл, выход обычно через `break`.
- `break` завершает ближайший loop или switch.
- `continue` переходит к следующей итерации ближайшего loop; switch сам его не перехватывает.

Loop statements возвращают `null`.

### 6.5. Return и control-flow signals

`return [expression]` завершает текущую функцию. Без expression возвращает `null`. Вне функции `return` преобразуется в `OzvyxError`. Аналогично, escaping `break` и `continue` дают ошибку; `break` может быть поглощён loop или switch, `continue` — loop.

## 7. Коллекции

### 7.1. List

Литерал `[]` или `[expr, ...]`; допускается trailing comma. List упорядочен, смешанные runtime types разрешены. Индексы zero-based. Только существующий индекс может читаться/изменяться. `.length` — read-only member.

Методы экземпляра:

- `push(value)` — mutates list, возвращает `null`.
- `pop()` — удаляет/возвращает последний элемент; empty list даёт `null`.
- `remove_at(index)` — удаляет/возвращает элемент; недопустимый индекс — ошибка.

### 7.2. Map

Литерал `{}` или `{ key: value, ... }`; trailing comma разрешена. Runtime storage — null-prototype object. Ключи фактически преобразуются в property strings JavaScript. Чтение отсутствующего ключа через `[]` или `.member` вызывает ошибку.

Методы экземпляра:

- `has(key)` → Boolean.
- `get(key)` → значение или `null`.
- `get(key, fallback)` → значение или fallback.
- `set(key, value)` → мутирует Map и возвращает `null`.
- `remove(key)` → удаляет ключ, возвращает `null`.

Dot access на Map эквивалентен доступу к key, кроме специальных вызовов методов.

### 7.3. Record

Объявление: `record Name { field: Type, ... }`. Поля уникальны внутри декларации. Literal: `Name { field: expression, ... }`. Все declared fields должны быть заданы ровно один раз; неизвестные и повторные поля вызывают runtime error.

Поддерживаемые объявленные типы:

```text
Int Float Text Bool Null List Map Function Record Choice Maybe Outcome
```

Также поддерживаются имена объявленных Record/Choice types. Проверка выполняется во время создания значения, не статически. `Int` требует integer JS number; `Float` принимает любой JS number; `Record`/`Choice` принимают любой экземпляр соответствующей общей категории.

Прямое изменение Record field через assignment запрещено. Реализация не deep-freeze вложенные List/Map.

### 7.4. Choice

Объявление: `choice Name { Variant, Payload(Type, ...) }`. Вариант без payload создаёт готовое Choice value; с payload объявляет callable constructor. Проверяется точное число аргументов и типы payload при конструировании.

Каноническая форма конструктора — `ChoiceName.Variant(...)`; nullary variant — `ChoiceName.Variant`. Unqualified `Variant(...)`/`Variant` сохраняется как совместимый alias, только когда имя не занято в текущей/родительской цепочке Environment. При конфликте используйте квалифицированную форму. Если Choice содержит payload-вариант с именем, совпадающим с именем типа, сам `ChoiceName(...)` также вызываем и делегирует этому варианту. `switch` поддерживает `on ChoiceName.Variant(binding, ...)` и `on ChoiceName.Variant`. Сопоставление квалифицированной формы проверяет и имя Choice, и имя варианта.

## 8. Switch и pattern matching

Форма:

```ozvx
switch expression {
  on pattern { ... }
  else { ... }
}
```

Switch expression вычисляется один раз. Cases проверяются по порядку; выполняется первый совпавший branch. Допускается максимум одна ветвь `else`, не обязательно последняя по parser grammar, но рекомендуется размещать её последней.

Поддерживаемые pattern forms:

- String, integer, fractional, `true`, `false`, `null` literal.
- `none`.
- Bare identifier: для не-Choice значения это binding pattern. Для Choice value он совпадает только с zero-payload variant того же имени, когда identifier разрешается в соответствующий unambiguous Choice alias; иначе branch не совпадает и binding не создаётся.
- `some(name)`, `ok(name)`, `fail(name)` — соответствующее значение с одним binding.
- `Variant(name, ...)` — совместимый unqualified Choice pattern; если alias однозначен, проверяется его Choice type. `ChoiceName.Variant(name, ...)` — квалифицированный pattern, проверяющий тип и вариант.

Pattern variables создаются в branch-local Environment. Нет destructuring для List/Map/Record, guards, wildcard syntax, alternation, exhaustiveness checking или compile-time type narrowing.

Неуточнённый `Variant(...)` pattern разрешается только тогда, когда соответствующий краткий alias реально связан с Choice constructor и однозначен. Если имя занято другим binding, такой pattern не совпадает с Choice value; используйте `ChoiceName.Variant(...)`. Квалифицированные patterns всегда проверяют и Choice type, и variant. Для zero-payload Choice действует аналогичное правило.

## 9. Maybe и Outcome

Глобальные constructors:

- `some(value)` — `Maybe` present value.
- `none` — отдельный literal, не равен `null`.
- `ok(value)` — успешный `Outcome`.
- `fail(value)` — неуспешный `Outcome`.

`some`, `ok`, `fail` принимают ровно один аргумент. Эти значения сами по себе не являются exceptions. Их можно разбирать через switch patterns `some(x)`, `none`, `ok(x)`, `fail(x)`.

## 10. Modules: imports и exports

Поддерживаемые формы:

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

- `import <identifier>` сначала ищет stdlib module по известному имени; если нет — файл `<identifier>.ozvx` относительно `basePath`.
- `import { names } from "path"` загружает файл и связывает только выбранные exports.
- `export` разрешён для function/let/const/record/choice declarations.
- Re-export принимает список имён из файла.
- Нет default exports, wildcard imports, aliases, package resolver или package registry.
- File modules выполняются в отдельном Environment, parent — global Environment.
- Только явно экспортированные bindings доступны импортёрам.
- Успешно инициализированные модули кешируются по resolved absolute path на экземпляр Interpreter.
- Circular import в процессе загрузки отклоняется.
- Неуспешная загрузка не сохраняется в successful cache; loading marker очищается в `finally`.
- Namespace import представляет exports как Map-like value.

Пути CLI entry file относительно shell current working directory; imports относительно importing file directory.

## 11. Встроенные функции и Standard Library

### 11.1. Global built-ins

| Имя | Арность | Поведение |
|---|---:|---|
| `print(...values)` | 0..∞ | Выводит аргументы через пробел и LF; возвращает null. |
| `len(value)` | 1 | Число Unicode code points в Text, элементов List или записей Map. |
| `type(value)` | 1 | Runtime type name. |
| `str(value)` | 1 | Строковое представление Runtime. |
| `int(value)` | 1 | Truncate number; parseInt строки; Bool → 1/0. |
| `float(value)` | 1 | Number unchanged; parseFloat строки; Bool → 1/0. |
| `bool(value)` | 1 | Применяет truthiness. |
| `is_int(value)` | 1 | Number и `Number.isInteger`. |
| `is_float(value)` | 1 | Number и не `Number.isInteger`. |
| `is_text(value)` | 1 | String. |
| `is_bool(value)` | 1 | Boolean. |
| `is_null(value)` | 1 | null. |
| `is_list(value)` | 1 | List tag. |
| `is_map(value)` | 1 | Map tag. |
| `input([prompt])` | 0..1 | Синхронно читает stdin; выводит optional prompt. |
| `error(message)` | 1 | Бросает OzvyxError. |
| `assert(condition[, message])` | 1..2 | Ошибка при false-like condition. |
| `some(value)` | 1 | Maybe constructor. |
| `ok(value)` | 1 | Outcome success constructor. |
| `fail(value)` | 1 | Outcome failure constructor. |

Точные особенности: `int("12x")` в реализации может вернуть `12`, `float("1.5x")` — `1.5`, поскольку используются `parseInt`/`parseFloat`, а не строгий numeric parser. `is_float(3.0)` false, потому что runtime хранит один JS Number.

### 11.2. Standard-library modules

Модули импортируются через `import <name>`.

**`math`**

- Constants: `pi`, `e`.
- `abs(1)`, `sqrt(1)`, `pow(2)`, `floor(1)`, `ceil(1)`, `round(1)`, `sin(1)`, `cos(1)`, `tan(1)`, `random(0)`, `random_int(2)`.
- `random_int(min,max)` требует целые bounds и min ≤ max; верхняя граница включена.

**`text`**

- `upper(1)`, `lower(1)`, `contains(2)`, `find(2)`, `starts_with(2)`, `ends_with(2)`, `trim(1)`, `replace(3)`, `repeat(2)`, `reverse(1)`, `split(2)`, `join(2)`.
- Реализация использует JS string APIs; `reverse` переворачивает Unicode code points и сохраняет surrogate pairs. Grapheme-aware reversal не реализован.

**`list`**

- `range(2..3)`, `contains(2)`, `index(2)`, `map(2)`, `filter(2)`, `reduce(3)`, `sum(1)`, `min(1)`, `max(1)`, `reverse(1)`, `sort(1)`.
- `range(start,end[,step])` исключает `end`, default step = 1, step ≠ 0; аргументы должны быть finite numbers.
- `map`/`filter`/`reduce` вызывают callable через Interpreter.
- `min`/`max` отклоняют пустой List; `sort` сортирует числовым comparator `a-b`.

**`map`**

- `keys(1)`, `values(1)`, `has(2)`, `get(2..3)`, `set(3)`, `remove(2)`, `merge(2)`.
- Функции `map.set`, `map.remove`, `map.merge` возвращают новые Map values (pure helpers), в отличие от mutating instance methods.

**`io`**

- `read_file(1)`, `read_lines(1)`, `write_file(2)`, `append_file(2)`, `exists(1)`, `remove(1)`.
- Использует синхронный Node.js `fs`; реальные файловые операции. `append_file` добавляет LF. `remove` использует `unlinkSync`.

**`json`**

- `parse(1)`, `stringify(1..2)`.
- Конвертирует JSON objects в Map, arrays в List; сериализует runtime primitive/List/Map; прочие tagged values сериализуются через `toString`.

**`time`**

- `now(0)` — `Date.now()` milliseconds since Unix epoch.
- `sleep(1)` — синхронная блокировка через `Atomics.wait`, принимает конечное число ms ≥ 0.
- `format(2)` — локальная дата/время JS Date; замены `YYYY`, `MM`, `DD`, `HH`, `mm`, `ss`.

**`env`**

- `get(1)`, `set(2)`, `has(1)` — доступ к `process.env` текущего Node.js процесса.

## 12. Runtime errors и диагностика

Основной тип ошибки — `OzvyxError`, поля: `name`, `message`, `line`, `file`, `column`, `start`, `end`, `callStack`; метод `format()`. `start`/`end` — UTF-16 offsets, `end` exclusive. Lexer tokens содержат `line`, `column`, `start`, `end`. Parser syntax errors включают позицию токена. Runtime errors в этой версии могут содержать только `line` и `file`, если точная позиция AST-узла не сохранена. Реализация также может назначать `.cause` при оборачивании native errors. Стабильных numeric diagnostic codes нет.

Источники ошибок включают lexer/parser errors, undefined bindings, reassignment const, неверные operand types, division/remainder by zero, invalid call/arity, invalid list index, missing map key, record field/type validation, invalid Choice payload, invalid loop iterable/count, module-not-found, unexported symbol, circular import и ошибки stdlib.

Лексические токены несут `line`, `column`, `start` и `end`; columns и offsets измеряются в UTF-16 code units, columns начинаются с 1, offsets — с 0, `end` не включается. Синтаксические ошибки Parser-а используют позицию текущего токена. Runtime diagnostics пока не гарантируют полный source range для каждого AST expression. Call stack хранит имена вызванных language functions; это не полный JS stack и не отдельный source frame per line.

## 13. CLI

Фактические команды `dist/cli.js`:

```text
ozvyx run <file>
ozvyx check <file>
ozvyx --version | -v
ozvyx --help | -h
```

`run` исполняет один `.ozvx` file. `check` лексирует и парсит без исполнения и печатает `Синтаксис корректен`. `--help` и отсутствие команды показывают help. `run`/`check` требуют ровно один path; аргументы для скрипта не поддерживаются. Unknown command / invalid argument count завершаются с exit code 1; help/version — 0; ошибки запуска устанавливают `process.exitCode = 1`.

CLI разрешает file path относительно `process.cwd()`, а `basePath` для module imports задаёт как directory script file. `input` читает stdin, `print` пишет stdout, ошибки — stderr.

`npm run build` является alias для `npm run check`; отдельного transpile/bundle build step нет.

## 14. Public JavaScript API

Пакет `ozvyxscript` — ESM, `package.json` указывает `main` и export `.` на `compiler/index.mjs`; bin `ozvyx` указывает `dist/cli.js`; Node engine `>=20`.

Фактически экспортируются:

- `run(source, options = {})`: Lexer → Parser → новый Interpreter(options) → execute; `options.file` по умолчанию `<unknown>`.
- `check(source, options = {})`: Lexer → Parser → `true`; не выполняет код и не делает semantic/type analysis.
- `Lexer`.
- `Parser`.
- `Interpreter`.

Публичные методы Interpreter, подтверждённые кодом:

- `new Interpreter(options = {})`, где используются `basePath` и `file`.
- `setVariable(name, value, isConst = false)` — проверяет имя по ASCII identifier regex, отклоняет `undefined` и возвращает `this`. Документация рекомендует передавать JS primitives `string`, `number`, `boolean`, `null`; сама реализация не выполняет строгую валидацию остальных типов host value.
- `getVariable(name)` — читает global binding, выбрасывает ошибку, если имя отсутствует.
- `run(sourceOrProgram)` — принимает source string или Program AST; возвращает результат последнего statement.

`OzvyxError`, `Environment`, внутренние signals и AST node classes не экспортируются из package root. Хотя `Lexer`, `Parser`, `Interpreter.run(Program AST)` доступны, стабильность низкоуровневой формы token/AST не определена отдельным versioned API contract — Open Question.

## 15. Известные ограничения и Open Questions

Следующие пункты не блокируют выпуск, но ограничивают контракт или требуют отдельного решения для будущих MINOR/MAJOR:

1. **Низкоуровневый API:** `Lexer` и `Parser` экспортируются, а `Interpreter.run()` принимает Program AST, однако формат Token/AST пока не объявлен самостоятельным стабильным API. До отдельной версии AST contract рекомендуется использовать высокоуровневые `run()` и `check()`.
2. **Runtime source locations:** Lexer token и Parser syntax errors имеют line/column/offset/range. Не каждый AST node сохраняет полный source span; поэтому runtime error может содержать только file/line.
3. **Строковые позиции:** `len()` и `text.reverse()` работают по Unicode code points, `text.find()` возвращает UTF-16 code-unit offset. Grapheme-aware indexing/reversal не реализованы.
4. **Многострочные исходники:** физический LF в строковом литерале принимается фактически; общий механизм продолжения произвольного выражения через LF отсутствует. Portable code должен следовать явно поддержанным местам `skipNewlines()`.
5. **Разделители statements:** Parser в отдельных случаях принимает соседние statements без явного `NEWLINE`/`;`. Это не рекомендуется как стиль и не должно использоваться как способ сжатия кода.
6. **Numeric model:** числа представлены JavaScript `number`; отдельные Int64/BigInt/Decimal типы и строгая точная десятичная арифметика не входят в 1.0.0.
7. **Security:** Runtime не является sandbox и не предназначен для исполнения недоверенного кода без внешней изоляции процесса.

Решения, принятые для 1.0.0 Release, перечислены в Приложении A. Эти пункты не должны трактоваться как нерешённые прежние ADR.


## Приложение A. Принятые архитектурные решения Release

- Same-scope redeclarations are rejected; child-scope shadowing remains allowed.
- `ChoiceName.Variant` is canonical; unqualified constructors are compatibility aliases only when unambiguous. Qualified patterns verify the Choice type.
- Identifiers remain ASCII-only in 1.0.0.
- Unknown escapes are errors.
- `len` and `text.reverse` operate on Unicode code points; `text.find` returns UTF-16 code-unit offsets.
- Record fields are shallowly immutable; nested Lists/Maps remain mutable.
- Lexer tokens and parser syntax diagnostics carry UTF-16 source positions. Full runtime source maps are deferred.
- `check()` remains a syntax check, not a semantic or type checker.
- The AST Interpreter remains the reference execution engine. Bytecode VM/JIT are research items, not 1.0.0 features.
- Runtime is not a sandbox. Execute only trusted scripts or isolate the host process externally.
- Memory management is provided by the Node.js/V8 host. No native FFI contract is shipped.
