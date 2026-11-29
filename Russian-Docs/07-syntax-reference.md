# Справочник по синтаксису

Этот документ является полным справочником по синтаксису языка OzvyxScript. В отличие от обзора и руководства по быстрому старту, здесь собраны все конструкции языка в одном месте с формальными правилами и примерами использования.

## Исходный файл

Программа на OzvyxScript хранится в текстовом файле с расширением `.ozvx` в кодировке UTF-8. Исполнение начинается с первой строки файла и продолжается вниз до конца файла или до явного прерывания.

Пустые строки и лишние пробелы игнорируются интерпретатором и служат только для визуального оформления.

## Комментарии

Комментарии позволяют оставлять пояснения в коде, которые не влияют на выполнение.

### Однострочный комментарий

Начинается с символа `#` и продолжается до конца строки.

```ozvx
# Это комментарий
let value = 1  # Комментарий после кода
```

### Многострочный комментарий

Начинается с `##` и используется для документирования функций и модулей.

```ozvx
## Вычисляет сумму двух чисел.
## Возвращает результат сложения.
fn add(a, b) {
  return a + b
}
```

Комментарии должны объяснять причину решения, а не дублировать код. Хороший комментарий отвечает на вопрос «почему сделано так».

## Идентификаторы

Идентификатор — это имя переменной, функции или другой сущности.

### Правила именования

- Имя должно начинаться с буквы или символа подчеркивания.
- Дальше могут идти буквы, цифры и символы подчеркивания.
- Регистр имеет значение: `name` и `Name` — разные имена.
- Ключевые слова языка не могут использоваться как идентификаторы.

### Правильные имена

```ozvx
let value = 1
let user_name = "Ozvyx"
let counter2 = 10
let _private = true
```

### Неправильные имена

```ozvx
let 2value = 1        # начинается с цифры
let user-name = "x"   # содержит дефис
let let = 1           # ключевое слово
```

### Соглашения об именах

- `snake_case` — для переменных и функций: `user_name`, `calculate_total`
- `PascalCase` — для типов и записей: `User`, `HttpRequest`
- `UPPER_CASE` — для констант: `MAX_SIZE`, `DEFAULT_PORT`
- `_prefix` — для приватных сущностей: `_internal_helper`

## Литералы

Литерал — это запись значения непосредственно в коде.

### Целые числа

```ozvx
let count = 10
let negative = -5
let zero = 0
let big = 1000000
```

### Дробные числа

```ozvx
let price = 19.99
let ratio = 0.5
let tiny = 0.001
```

### Строки

Строки заключаются в двойные кавычки. Поддерживают базовые escape-последовательности.

```ozvx
let name = "Ozvyx"
let message = "Hello, world!"
let newline = "line1\nline2"
let tab = "col1\tcol2"
let quote = "He said \"hi\""
```

### Логические значения

```ozvx
let enabled = true
let finished = false
```

### Пустое значение

Для обозначения отсутствия значения используется специальное ключевое слово `null`.

```ozvx
let nothing = null
```

## Переменные

Переменные хранят значения и позволяют обращаться к ним по имени.

### Объявление через let

Переменная, объявленная через `let`, может быть изменена после создания.

```ozvx
let count = 0
count = 1
count = count + 1
```

### Объявление через const

Переменная, объявленная через `const`, не может быть переназначена после создания.

```ozvx
const VERSION = 1
const APP_NAME = "OzvyxScript"
```

Попытка переназначить `const` приведёт к ошибке выполнения.

### Область видимости переменных

Переменная, объявленная в блоке, существует только внутри этого блока.

```ozvx
let outer = 1

if outer > 0 {
  let inner = 2
  print(inner)
}

# print(inner)  # ошибка: inner не существует
```

## Операторы

### Арифметические операторы

```ozvx
let a = 10
let b = 3

print(a + b)   # 13, сложение
print(a - b)   # 7, вычитание
print(a * b)   # 30, умножение
print(a / b)   # 3.333..., деление
print(a % b)   # 1, остаток от деления
```

### Операторы сравнения

Возвращают логическое значение `true` или `false`.

```ozvx
let x = 5

print(x == 5)   # true, равно
print(x != 5)   # false, не равно
print(x > 3)    # true, больше
print(x < 3)    # false, меньше
print(x >= 5)   # true, больше или равно
print(x <= 5)   # true, меньше или равно
```

### Логические операторы

```ozvx
let a = true
let b = false

print(a && b)   # false, логическое И
print(a || b)   # true, логическое ИЛИ
print(!a)       # false, логическое НЕ
```

### Операторы присваивания

```ozvx
let value = 10

value += 5    # value = 15
value -= 3    # value = 12
value *= 2    # value = 24
value /= 4    # value = 6
value %= 4    # value = 2
```

### Строковый оператор

Оператор `+` соединяет строки.

```ozvx
let first = "Hello"
let second = "World"
let message = first + ", " + second + "!"

print(message)  # Hello, World!
```

При соединении строки с числом число автоматически приводится к строке.

```ozvx
let name = "Ozvyx"
let version = 2
let label = name + " v" + version

print(label)  # Ozvyx v2
```

## Условия

Условия позволяют выбирать ветвь выполнения в зависимости от результата проверки.

### Простое условие

```ozvx
let value = 10

if value > 5 {
  print("big")
}
```

### Условие с else

```ozvx
let value = 3

if value > 5 {
  print("big")
} else {
  print("small")
}
```

### Условие с else if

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

### Вложенные условия

Условия могут вкладываться друг в друга.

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

## Функции

Функции объединяют набор действий под одним именем.

### Объявление функции

```ozvx
fn name(argument1, argument2) {
  # тело функции
  return value
}
```

### Простая функция

```ozvx
fn add(a, b) {
  return a + b
}

print(add(2, 3))  # 5
```

### Функция без возврата

Функция может не возвращать значение, а выполнять действие.

```ozvx
fn announce(message) {
  print(message)
}

announce("Hello")
```

### Функция с несколькими возвратами

`return` прерывает выполнение функции и возвращает значение.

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

### Рекурсия

Функция может вызывать саму себя.

```ozvx
fn factorial(n) {
  if n <= 1 {
    return 1
  }

  return n * factorial(n - 1)
}

print(factorial(5))  # 120
```

### Значения аргументов по умолчанию

Аргументы могут иметь значения по умолчанию.

```ozvx
fn greet(name = "stranger") {
  return "Hello, " + name
}

print(greet())         # Hello, stranger
print(greet("Ozvyx"))  # Hello, Ozvyx
```

## Циклы

Циклы позволяют повторять действия несколько раз.

### Цикл until

Выполняет тело, пока условие не станет истинным.

```ozvx
let i = 0

until i >= 5 {
  print(i)
  i += 1
}
```

Вывод:
```
0
1
2
3
4
```

### Цикл for

Перебирает элементы коллекции.

```ozvx
let items = ["a", "b", "c"]

for item in items {
  print(item)
}
```

### Цикл repeat

Повторяет тело заданное число раз.

```ozvx
repeat 3 {
  print("again")
}
```

### Бесконечный цикл

`repeat` без числа создаёт бесконечный цикл. Для выхода используется `break`.

```ozvx
let counter = 0

repeat {
  counter += 1

  if counter >= 5 {
    break
  }
}
```

### break и continue

`break` прерывает цикл, `continue` переходит к следующей итерации.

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

Вывод:
```
1
2
4
```

## Списки

Список — это упорядоченная коллекция элементов.

### Создание списка

```ozvx
let empty = []
let numbers = [1, 2, 3]
let mixed = [1, "two", true]
```

### Доступ по индексу

Индексы начинаются с нуля.

```ozvx
let items = ["a", "b", "c"]

print(items[0])  # a
print(items[1])  # b
print(items[2])  # c
```

### Изменение элемента

```ozvx
let items = [1, 2, 3]
items[1] = 20

print(items)  # [1, 20, 3]
```

### Длина списка

```ozvx
let items = [1, 2, 3]
print(items.length)  # 3
```

### Добавление элементов

```ozvx
let items = [1, 2]

items.push(3)
items.push(4)

print(items)  # [1, 2, 3, 4]
```

### Удаление элементов

```ozvx
let items = [1, 2, 3, 4]

items.pop()         # удаляет последний
items.remove_at(0)  # удаляет по индексу

print(items)  # [2, 3]
```

## Словари

Словарь хранит пары «ключ-значение».

### Создание словаря

```ozvx
let empty = {}
let user = {
  "name": "Ozvyx",
  "age": 1
}
```

### Доступ по ключу

```ozvx
let user = {
  "name": "Ozvyx",
  "role": "script"
}

print(user["name"])  # Ozvyx
```

### Изменение значения

```ozvx
let user = { "name": "Ozvyx" }
user["name"] = "OzvyxScript"

print(user["name"])  # OzvyxScript
```

### Добавление новой пары

```ozvx
let user = { "name": "Ozvyx" }
user["version"] = 1

print(user)  # { "name": "Ozvyx", "version": 1 }
```

### Проверка наличия ключа

```ozvx
let user = { "name": "Ozvyx" }

print(user.has("name"))   # true
print(user.has("email"))  # false
```

## Записи

Запись — это структура с именованными полями фиксированного набора.

### Объявление записи

```ozvx
record User {
  name: Text,
  age: Int
}
```

### Создание экземпляра

```ozvx
let user = User { name: "Ozvyx", age: 1 }

print(user.name)  # Ozvyx
print(user.age)   # 1
```

### Неизменяемость полей

Поля записи нельзя изменить после создания. Для нового состояния создаётся новая запись.

```ozvx
let user = User { name: "Ozvyx", age: 1 }
let older = User { name: user.name, age: user.age + 1 }
```

## Варианты

Вариант описывает значение, которое может принимать одну из нескольких форм.

### Объявление варианта

```ozvx
choice Shape {
  Circle(Float),
  Square(Float),
  Rectangle(Float, Float)
}
```

### Создание значения

```ozvx
let circle = Circle(5.0)
let square = Square(3.0)
let rect = Rectangle(4.0, 6.0)
```

### Разбор через switch

```ozvx
fn area(shape) {
  switch shape {
    on Circle(r) {
      return 3.14159 * r * r
    }
    on Square(s) {
      return s * s
    }
    on Rectangle(w, h) {
      return w * h
    }
  }
}
```

## Switch

Конструкция `switch` выбирает ветвь в зависимости от значения.

### Базовый синтаксис

```ozvx
switch value {
  on "a" {
    print("got a")
  }
  on "b" {
    print("got b")
  }
  else {
    print("something else")
  }
}
```

### Ветвь else

Ветвь `else` выполняется, если ни одно из условий `on` не подошло.

```ozvx
switch status {
  on "ok" {
    print("success")
  }
  else {
    print("failure")
  }
}
```

## Maybe и Outcome

Специальные типы для работы с отсутствующими значениями и результатами операций.

### Maybe

Представляет значение, которое может отсутствовать.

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

Представляет результат, который может быть успешным или содержать ошибку.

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

## Модули и импорты

### Экспорт

Чтобы сущность была доступна из других модулей, используется `export`.

```ozvx
export fn public_function() {
  return "public"
}

fn private_function() {
  return "private"
}
```

### Импорт

```ozvx
import helpers
import { public_function } from "./helpers.ozvx"
```

## Ключевые слова

Полный список зарезервированных слов языка:

```
let, const, fn, if, else, switch, on, until, for, repeat,
break, continue, return, import, export, record, choice,
true, false, null, some, none, ok, fail
```

Эти слова не могут использоваться как идентификаторы.

## Приоритет операторов

Операторы выполняются в следующем порядке (от высшего к низшему):

1. Вызов функции `f(x)`, индексация `a[i]`, доступ к полю `a.b`
2. Унарные операторы `!`, `-`
3. Умножение, деление, остаток `*`, `/`, `%`
4. Сложение, вычитание `+`, `-`
5. Сравнение `<`, `<=`, `>`, `>=`
6. Равенство `==`, `!=`
7. Логическое И `&&`
8. Логическое ИЛИ `||`
9. Присваивание `=`, `+=`, `-=`, `*=`, `/=`

Для изменения приоритета используются круглые скобки.

```ozvx
let result = (2 + 3) * 4  # 20
```

## Таблица синтаксиса

| Конструкция | Пример |
|---|---|
| Переменная | `let x = 1` |
| Константа | `const PI = 3.14` |
| Функция | `fn add(a, b) { return a + b }` |
| Условие | `if x > 0 { ... } else { ... }` |
| Switch | `switch v { on 1 { ... } else { ... } }` |
| Until | `until x > 10 { x += 1 }` |
| For | `for item in list { ... }` |
| Repeat | `repeat 5 { ... }` |
| Список | `[1, 2, 3]` |
| Словарь | `{ "a": 1 }` |
| Запись | `record User { name: Text }` |
| Вариант | `choice Shape { Circle(Float) }` |
| Maybe | `some(42)`, `none` |
| Outcome | `ok(value)`, `fail(message)` |

## Резюме

Этот справочник содержит все конструкции языка OzvyxScript. При написании скриптов используйте его как основной источник информации о допустимом синтаксисе. Если конструкция не описана здесь, она не поддерживается текущей версией языка.
