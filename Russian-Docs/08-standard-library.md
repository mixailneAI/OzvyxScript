# Стандартная библиотека

Стандартная библиотека OzvyxScript — это набор встроенных функций и модулей, доступных без установки дополнительных пакетов. Все функции из этого документа работают сразу после запуска интерпретатора.

## Как пользоваться

Встроенные функции доступны в любом скрипте без импорта:

```ozvx
let x = 42
print(x)
```

Модули стандартной библиотеки подключаются через `import`:

```ozvx
import math
import text

print(math.sqrt(16))
print(text.upper("ozvyx"))
```

## Встроенные функции

Эти функции доступны всегда, без импорта.

### Вывод

`print` — печатает значение в терминал с переводом строки.

```ozvx
print("Hello")
print(42)
print(true)
```

Вывод:

```
Hello
42
true
```

`print` принимает любое количество аргументов и печатает их через пробел:

```ozvx
print("x =", 10, "y =", 20)
```

Вывод:

```
x = 10 y = 20
```

### Длина

`len` — возвращает длину значения.

Для строк возвращает количество символов:

```ozvx
print(len("ozvyx"))
```

Вывод:

```
5
```

Для списков возвращает количество элементов:

```ozvx
print(len([1, 2, 3]))
```

Вывод:

```
3
```

Для словарей возвращает количество пар:

```ozvx
let d = {"a": 1, "b": 2}
print(len(d))
```

Вывод:

```
2
```

### Тип значения

`type` — возвращает имя типа значения в виде строки.

```ozvx
print(type(42))
print(type(3.14))
print(type("text"))
print(type(true))
print(type([1, 2]))
print(type({"a": 1}))
print(type(null))
```

Вывод:

```
Int
Float
Text
Bool
List
Map
Null
```

### Преобразование типов

`str` — преобразует значение в строку.

```ozvx
let n = 42
let s = str(n)
print(type(s))
```

Вывод:

```
Text
```

`int` — преобразует значение в целое число.

```ozvx
print(int("123"))
print(int(3.9))
print(int(true))
```

Вывод:

```
123
3
1
```

Если преобразование невозможно, вызывается ошибка:

```ozvx
int("abc")
```

`float` — преобразует значение в дробное число.

```ozvx
print(float("3.14"))
print(float(42))
```

Вывод:

```
3.14
42.0
```

`bool` — преобразует значение в логическое.

```ozvx
print(bool(1))
print(bool(0))
print(bool(""))
print(bool("text"))
print(bool(null))
```

Вывод:

```
true
false
false
true
false
```

Правила преобразования в `bool`:

- Число 0 и 0.0 → `false`
- Пустая строка → `false`
- `null` → `false`
- Пустой список → `false`
- Пустой словарь → `false`
- Всё остальное → `true`

### Проверка типа

`is_int` — проверяет, является ли значение целым числом.

```ozvx
print(is_int(42))
print(is_int(3.14))
print(is_int("42"))
```

Вывод:

```
true
false
false
```

`is_float` — проверяет, является ли значение дробным числом.

```ozvx
print(is_float(3.14))
print(is_float(42))
```

Вывод:

```
true
false
```

`is_text` — проверяет, является ли значение строкой.

```ozvx
print(is_text("hello"))
print(is_text(42))
```

Вывод:

```
true
false
```

`is_bool` — проверяет, является ли значение логическим.

```ozvx
print(is_bool(true))
print(is_bool(1))
```

Вывод:

```
true
false
```

`is_null` — проверяет, является ли значение пустым.

```ozvx
print(is_null(null))
print(is_null(0))
```

Вывод:

```
true
false
```

`is_list` — проверяет, является ли значение списком.

```ozvx
print(is_list([1, 2]))
print(is_list("ab"))
```

Вывод:

```
true
false
```

`is_map` — проверяет, является ли значение словарём.

```ozvx
print(is_map({"a": 1}))
print(is_map([1]))
```

Вывод:

```
true
false
```

### Ввод данных

`input` — читает строку из терминала.

```ozvx
let name = input("Как тебя зовут? ")
print("Привет, " + name)
```

Функция печатает приглашение и ждёт ввода пользователя.

### Ошибки

`error` — вызывает ошибку выполнения с сообщением.

```ozvx
fn divide(a, b) {
  if b == 0 {
    error("деление на ноль")
  }
  return a / b
}
```

`assert` — проверяет условие и вызывает ошибку, если условие ложно.

```ozvx
assert(2 + 2 == 4, "математика сломалась")
assert(1 > 2, "это не выполнится")
```

Если условие истинно, ничего не происходит. Если ложно — программа останавливается с сообщением.

## Модуль math

Модуль `math` содержит математические функции.

```ozvx
import math
```

### Константы

```ozvx
print(math.pi)
print(math.e)
```

Вывод:

```
3.141592653589793
2.718281828459045
```

### Основные функции

`math.abs` — модуль числа.

```ozvx
print(math.abs(-5))
print(math.abs(5))
```

Вывод:

```
5
5
```

`math.sqrt` — квадратный корень.

```ozvx
print(math.sqrt(16))
print(math.sqrt(2))
```

Вывод:

```
4.0
1.4142135623730951
```

`math.pow` — возведение в степень.

```ozvx
print(math.pow(2, 10))
print(math.pow(3, 2))
```

Вывод:

```
1024.0
9.0
```

`math.floor` — округление вниз.

```ozvx
print(math.floor(3.7))
print(math.floor(-3.2))
```

Вывод:

```
3
-4
```

`math.ceil` — округление вверх.

```ozvx
print(math.ceil(3.2))
print(math.ceil(-3.7))
```

Вывод:

```
4
-3
```

`math.round` — округление к ближайшему целому.

```ozvx
print(math.round(3.5))
print(math.round(3.4))
```

Вывод:

```
4
3
```

### Тригонометрия

```ozvx
print(math.sin(math.pi / 2))
print(math.cos(0))
print(math.tan(math.pi / 4))
```

Вывод:

```
1.0
1.0
0.9999999999999999
```

### Случайные числа

`math.random` — случайное число от 0 до 1.

```ozvx
print(math.random())
```

`math.random_int` — случайное целое число в диапазоне.

```ozvx
print(math.random_int(1, 100))
```

Возвращает целое число от 1 до 100 включительно.

## Модуль text

Модуль `text` содержит функции для работы со строками.

```ozvx
import text
```

### Регистр

`text.upper` — переводит строку в верхний регистр.

```ozvx
print(text.upper("ozvyx"))
```

Вывод:

```
OZVYX
```

`text.lower` — переводит строку в нижний регистр.

```ozvx
print(text.lower("OZVYX"))
```

Вывод:

```
ozvyx
```

### Поиск

`text.contains` — проверяет, содержит ли строка подстроку.

```ozvx
print(text.contains("ozvyx script", "vyx"))
print(text.contains("ozvyx", "abc"))
```

Вывод:

```
true
false
```

`text.find` — возвращает позицию первого вхождения подстроки. Если не найдено, возвращает -1.

```ozvx
print(text.find("ozvyx", "vyx"))
print(text.find("ozvyx", "abc"))
```

Вывод:

```
2
-1
```

`text.starts_with` — проверяет, начинается ли строка с подстроки.

```ozvx
print(text.starts_with("ozvyx", "oz"))
print(text.starts_with("ozvyx", "vyx"))
```

Вывод:

```
true
false
```

`text.ends_with` — проверяет, заканчивается ли строка подстрокой.

```ozvx
print(text.ends_with("ozvyx", "vyx"))
print(text.ends_with("ozvyx", "oz"))
```

Вывод:

```
true
false
```

### Изменение

`text.trim` — убирает пробелы в начале и конце строки.

```ozvx
print(text.trim("  ozvyx  "))
```

Вывод:

```
ozvyx
```

`text.replace` — заменяет подстроку на другую.

```ozvx
print(text.replace("hello world", "world", "ozvyx"))
```

Вывод:

```
hello ozvyx
```

`text.repeat` — повторяет строку несколько раз.

```ozvx
print(text.repeat("ab", 3))
```

Вывод:

```
ababab
```

`text.reverse` — переворачивает строку.

```ozvx
print(text.reverse("ozvyx"))
```

Вывод:

```
xvyzo
```

### Разделение и соединение

`text.split` — разбивает строку на список по разделителю.

```ozvx
let parts = text.split("a,b,c", ",")
print(parts)
```

Вывод:

```
["a", "b", "c"]
```

`text.join` — соединяет список строк в одну строку с разделителем.

```ozvx
let result = text.join(["a", "b", "c"], "-")
print(result)
```

Вывод:

```
a-b-c
```

## Модуль list

Модуль `list` содержит функции для работы со списками.

```ozvx
import list
```

### Создание

`list.range` — создаёт список чисел в диапазоне.

```ozvx
print(list.range(0, 5))
print(list.range(1, 10, 2))
```

Вывод:

```
[0, 1, 2, 3, 4]
[1, 3, 5, 7, 9]
```

Первый аргумент включается, последний исключается. Третий аргумент — шаг.

### Поиск

`list.contains` — проверяет, есть ли элемент в списке.

```ozvx
print(list.contains([1, 2, 3], 2))
print(list.contains([1, 2, 3], 5))
```

Вывод:

```
true
false
```

`list.index` — возвращает индекс первого вхождения элемента. Если не найден, возвращает -1.

```ozvx
print(list.index([10, 20, 30], 20))
print(list.index([10, 20, 30], 99))
```

Вывод:

```
1
-1
```

### Преобразование

`list.map` — применяет функцию к каждому элементу и возвращает новый список.

```ozvx
fn double(x) {
  return x * 2
}

print(list.map([1, 2, 3], double))
```

Вывод:

```
[2, 4, 6]
```

`list.filter` — возвращает элементы, для которых функция вернула `true`.

```ozvx
fn is_even(x) {
  return x % 2 == 0
}

print(list.filter([1, 2, 3, 4, 5], is_even))
```

Вывод:

```
[2, 4]
```

`list.reduce` — сворачивает список в одно значение.

```ozvx
fn add(a, b) {
  return a + b
}

print(list.reduce([1, 2, 3, 4], add, 0))
```

Вывод:

```
10
```

Первый аргумент — список, второй — функция, третий — начальное значение.

### Агрегация

`list.sum` — сумма всех элементов.

```ozvx
print(list.sum([1, 2, 3]))
```

Вывод:

```
6
```

`list.min` — минимальный элемент.

```ozvx
print(list.min([3, 1, 2]))
```

Вывод:

```
1
```

`list.max` — максимальный элемент.

```ozvx
print(list.max([3, 1, 2]))
```

Вывод:

```
3
```

### Изменение порядка

`list.reverse` — переворачивает список.

```ozvx
print(list.reverse([1, 2, 3]))
```

Вывод:

```
[3, 2, 1]
```

`list.sort` — сортирует список.

```ozvx
print(list.sort([3, 1, 2]))
```

Вывод:

```
[1, 2, 3]
```

## Модуль map

Модуль `map` содержит функции для работы со словарями.

```ozvx
import map
```

### Получение данных

`map.keys` — возвращает список всех ключей.

```ozvx
let d = {"a": 1, "b": 2}
print(map.keys(d))
```

Вывод:

```
["a", "b"]
```

`map.values` — возвращает список всех значений.

```ozvx
let d = {"a": 1, "b": 2}
print(map.values(d))
```

Вывод:

```
[1, 2]
```

`map.has` — проверяет наличие ключа.

```ozvx
let d = {"a": 1}
print(map.has(d, "a"))
print(map.has(d, "b"))
```

Вывод:

```
true
false
```

`map.get` — возвращает значение по ключу или значение по умолчанию.

```ozvx
let d = {"a": 1}
print(map.get(d, "a", 0))
print(map.get(d, "b", 0))
```

Вывод:

```
1
0
```

### Изменение

`map.set` — устанавливает значение по ключу и возвращает новый словарь.

```ozvx
let d = {"a": 1}
let d2 = map.set(d, "b", 2)
print(d2)
```

Вывод:

```
{"a": 1, "b": 2}
```

Исходный словарь не изменяется.

`map.remove` — удаляет ключ и возвращает новый словарь.

```ozvx
let d = {"a": 1, "b": 2}
let d2 = map.remove(d, "a")
print(d2)
```

Вывод:

```
{"b": 2}
```

`map.merge` — объединяет два словаря.

```ozvx
let d1 = {"a": 1}
let d2 = {"b": 2}
print(map.merge(d1, d2))
```

Вывод:

```
{"a": 1, "b": 2}
```

Если ключи совпадают, значение берётся из второго словаря.

## Модуль io

Модуль `io` содержит функции для работы с файлами и терминалом.

```ozvx
import io
```

### Чтение файлов

`io.read_file` — читает содержимое файла как строку.

```ozvx
let content = io.read_file("data.txt")
print(content)
```

Если файл не существует, вызывается ошибка.

`io.read_lines` — читает файл и возвращает список строк.

```ozvx
let lines = io.read_lines("data.txt")
print(len(lines))
```

### Запись файлов

`io.write_file` — записывает строку в файл. Если файл существует, он перезаписывается.

```ozvx
io.write_file("output.txt", "Hello, Ozvyx!")
```

`io.append_file` — дописывает строку в конец файла.

```ozvx
io.append_file("log.txt", "новая строка лога")
```

### Проверка файлов

`io.exists` — проверяет, существует ли файл.

```ozvx
print(io.exists("data.txt"))
```

`io.remove` — удаляет файл.

```ozvx
io.remove("temp.txt")
```

Если файл не существует, вызывается ошибка.

## Модуль json

Модуль `json` содержит функции для работы с форматом JSON.

```ozvx
import json
```

### Парсинг

`json.parse` — преобразует строку JSON в значение OzvyxScript.

```ozvx
let data = json.parse('{"name": "Ozvyx", "version": 1}')
print(data["name"])
print(data["version"])
```

Вывод:

```
Ozvyx
1
```

Объекты JSON становятся словарями. Массивы становятся списками.

### Сериализация

`json.stringify` — преобразует значение в строку JSON.

```ozvx
let data = {"name": "Ozvyx", "items": [1, 2, 3]}
let text = json.stringify(data)
print(text)
```

Вывод:

```
{"name":"Ozvyx","items":[1,2,3]}
```

Второй аргумент задаёт отступ для красивого вывода:

```ozvx
print(json.stringify(data, 2))
```

Вывод:

```
{
  "name": "Ozvyx",
  "items": [
    1,
    2,
    3
  ]
}
```

## Модуль time

Модуль `time` содержит функции для работы со временем.

```ozvx
import time
```

`time.now` — возвращает текущее время в миллисекундах с эпохи.

```ozvx
print(time.now())
```

`time.sleep` — приостанавливает выполнение на указанное количество миллисекунд.

```ozvx
print("старт")
time.sleep(1000)
print("прошла секунда")
```

`time.format` — форматирует время в строку.

```ozvx
let t = time.now()
print(time.format(t, "YYYY-MM-DD HH:mm:ss"))
```

Вывод:

```
2026-11-29 15:30:45
```

## Модуль env

Модуль `env` содержит функции для работы с переменными окружения.

```ozvx
import env
```

`env.get` — возвращает значение переменной окружения.

```ozvx
print(env.get("HOME"))
print(env.get("PATH"))
```

Если переменная не установлена, возвращает `null`.

`env.set` — устанавливает переменную окружения для текущего процесса.

```ozvx
env.set("MY_VAR", "value")
```

`env.has` — проверяет наличие переменной окружения.

```ozvx
print(env.has("HOME"))
```

## Сводная таблица модулей

| Модуль | Назначение |
|--------|-----------|
| `math` | Математические функции |
| `text` | Работа со строками |
| `list` | Работа со списками |
| `map` | Работа со словарями |
| `io` | Файлы и терминал |
| `json` | Формат JSON |
| `time` | Время |
| `env` | Переменные окружения |

Все модули стандартной библиотеки распространяются вместе с языком и не требуют дополнительной установки.
