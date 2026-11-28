# Практические приёмы

Этот документ описывает устойчивые способы построения скриптов на OzvyxScript. Он показывает, как из отдельных команд собрать понятный код, который легко читать, проверять и изменять.

## Назначение документа

Документ полезен тогда, когда первый скрипт уже запускается, но нужно писать более осмысленные программы. Здесь рассматриваются способы работы с данными, функциями, условиями и проверкой результата.

Основная идея проста: скрипт должен быть построен из небольших частей, каждая из которых решает одну задачу. Такие части можно комбинировать, заменять и проверять по отдельности.

## Базовая структура скрипта

Типичный скрипт можно разделить на три уровня:

- данные;
- функции;
- вызов.

Данные описывают исходное состояние. Функции содержат действия. Вызов соединяет данные с действиями и показывает результат.

Пример:

```ozvx
let appName = "Ozvyx"

fn makeMessage(name) {
  return "Run: " + name
}

print(makeMessage(appName))
```

Ожидаемый вывод:

```text
Run: Ozvyx
```

Такая структура удобна тем, что данные отделены от действий. Если нужно изменить имя приложения, достаточно поменять одно значение в начале файла.

## Имена

Имена переменных и функций должны объяснять смысл. Если имя не объясняет назначение, код быстро становится трудным для понимания.

Плохие имена:

```ozvx
let a = 10
let b = 20

fn calc(x, y) {
  return x + y
}
```

Лучше:

```ozvx
let width = 10
let height = 20

fn calculateArea(w, h) {
  return w * h
}

print(calculateArea(width, height))
```

Ожидаемый вывод:

```text
200
```

Имя `calculateArea` сразу показывает, что функция вычисляет площадь. Имена `width` и `height` показывают смысл чисел.

## Короткие функции

Функция должна быть короткой и направленной на одну задачу. Если функция делает слишком много действий, ее стоит разделить.

Слишком нагруженная функция:

```ozvx
fn processUser(name, age, active) {
  if active {
    return name + " age " + age + " active"
  }

  return name + " age " + age + " inactive"
}
```

Разделение на части:

```ozvx
fn statusText(active) {
  if active {
    return "active"
  }

  return "inactive"
}

fn describeUser(name, age, active) {
  return name + " age " + age + " " + statusText(active)
}

print(describeUser("Ozvyx", 2, true))
```

Ожидаемый вывод:

```text
Ozvyx age 2 active
```

В таком виде логика статуса находится в одном месте, а сборка итоговой строки — в другом.

## Работа с числами

Числа используются для расчетов, счетчиков и сравнений. OzvyxScript поддерживает базовые арифметические действия.

Пример:

```ozvx
let price = 100
let quantity = 3
let total = price * quantity

print(total)
```

Ожидаемый вывод:

```text
300
```

Если нужно изменить количество, достаточно поменять одно значение:

```ozvx
let price = 100
let quantity = 5
let total = price * quantity

print(total)
```

Ожидаемый вывод:

```text
500
```

## Вычисление через функцию

Расчеты лучше выносить в функции, если они используются несколько раз.

```ozvx
fn total(price, quantity) {
  return price * quantity
}

print(total(100, 3))
print(total(100, 5))
print(total(250, 2))
```

Ожидаемый вывод:

```text
300
500
500
```

Такой подход позволяет проверять расчет отдельно от остальной программы.

## Проверка числовых условий

Числовые условия помогают выбрать правильное действие.

```ozvx
fn stockLabel(count) {
  if count == 0 {
    return "empty"
  }

  if count < 10 {
    return "low"
  }

  return "normal"
}

print(stockLabel(0))
print(stockLabel(5))
print(stockLabel(40))
```

Ожидаемый вывод:

```text
empty
low
normal
```

Такие функции удобны для отчетов, интерфейсов и автоматических решений.

## Работа с текстом

Текст используется для сообщений, имен, статусов и отчетов. Основная операция — соединение строк.

```ozvx
let project = "OzvyxScript"
let state = "ready"

print(project + " is " + state)
```

Ожидаемый вывод:

```text
OzvyxScript is ready
```

## Функции для текста

Текстовые операции тоже стоит выносить в функции.

```ozvx
fn makeTitle(name) {
  return "Project: " + name
}

fn makeStatus(name, ready) {
  if ready {
    return name + " is ready"
  }

  return name + " is not ready"
}

print(makeTitle("Ozvyx"))
print(makeStatus("Ozvyx", true))
print(makeStatus("Ozvyx", false))
```

Ожидаемый вывод:

```text
Project: Ozvyx
Ozvyx is ready
Ozvyx is not ready
```

## Повторное использование текста

Если одно и то же сообщение используется несколько раз, его нужно вынести в переменную.

```ozvx
let doneMessage = "Operation finished"

print(doneMessage)
print(doneMessage)
print(doneMessage)
```

Ожидаемый вывод:

```text
Operation finished
Operation finished
Operation finished
```

Если сообщение нужно изменить, правка выполняется только в одном месте.

## Условия и ветвление

Условия позволяют программе реагировать на данные. В простом виде условие выбирает один из двух блоков.

```ozvx
let temperature = 18

if temperature < 20 {
  print("cold")
} else {
  print("normal")
}
```

Ожидаемый вывод:

```text
cold
```

Если вариантов больше, можно использовать несколько проверок.

```ozvx
fn level(score) {
  if score > 90 {
    return "expert"
  }

  if score > 60 {
    return "normal"
  }

  return "basic"
}

print(level(95))
print(level(75))
print(level(20))
```

Ожидаемый вывод:

```text
expert
normal
basic
```

## Условия внутри функций

Условия лучше размещать внутри функций, если результат нужен как значение.

```ozvx
fn accessLabel(age) {
  if age >= 18 {
    return "allowed"
  }

  return "denied"
}

print(accessLabel(21))
print(accessLabel(15))
```

Ожидаемый вывод:

```text
allowed
denied
```

Такой код удобно проверять и использовать в других частях программы.

## Возврат результата

Функции могут возвращать результат вместо прямого вывода. Это делает их более гибкими.

Прямой вывод:

```ozvx
fn showSum(a, b) {
  print(a + b)
}

showSum(2, 3)
```

Возврат результата:

```ozvx
fn sum(a, b) {
  return a + b
}

let result = sum(2, 3)

print(result)
```

Второй вариант лучше, потому что результат можно сохранить, передать в другую функцию или использовать в условии.

## Комбинирование функций

Функции можно вызывать внутри других функций.

```ozvx
fn double(value) {
  return value * 2
}

fn doublePlusTen(value) {
  return double(value) + 10
}

print(doublePlusTen(5))
```

Ожидаемый вывод:

```text
20
```

Здесь `doublePlusTen` использует `double`. Такое соединение функций позволяет строить сложное поведение из простых частей.

## Один результат — одна ответственность

Если функция возвращает результат, она должна отвечать за одну операцию. Не нужно внутри одной функции одновременно считать данные, менять их и печатать отчет. Лучше разделить эти действия.

```ozvx
fn calculate(a, b) {
  return a * b
}

fn formatResult(value) {
  return "Result: " + value
}

print(formatResult(calculate(4, 5)))
```

Ожидаемый вывод:

```text
Result: 20
```

## Проверка входных данных

Перед выполнением действия часто нужно проверить данные. Например, число не должно быть нулем, а текст не должен быть пустым.

```ozvx
fn divide(a, b) {
  if b == 0 {
    return "error"
  }

  return a / b
}

print(divide(10, 2))
print(divide(10, 0))
```

Ожидаемый вывод:

```text
5
error
```

Такой подход не прерывает программу внезапно, а возвращает понятный результат.

## Проверка пустого текста

```ozvx
fn nameOrUnknown(name) {
  if name == "" {
    return "unknown"
  }

  return name
}

print(nameOrUnknown("Ozvyx"))
print(nameOrUnknown(""))
```

Ожидаемый вывод:

```text
Ozvyx
unknown
```

## Проверка логических значений

```ozvx
fn stateText(enabled) {
  if enabled {
    return "on"
  }

  return "off"
}

print(stateText(true))
print(stateText(false))
```

Ожидаемый вывод:

```text
on
off
```

Такие функции удобны для формирования статуса, отчетов и пользовательских сообщений.

## Небольшой отчет

Соберем несколько приемов в одном скрипте.

```ozvx
let project = "OzvyxScript"
let version = 1
let ready = true

fn statusText(state) {
  if state {
    return "ready"
  }

  return "not ready"
}

fn buildReport(name, ver, state) {
  return name + " v" + ver + " is " + statusText(state)
}

print(buildReport(project, version, ready))
```

Ожидаемый вывод:

```text
OzvyxScript v1 is ready
```

Если поменять `ready` на `false`:

```ozvx
let ready = false
```

вывод будет:

```text
OzvyxScript v1 is not ready
```

## Разделение данных и логики

В отчете выше данные находятся в начале файла, а логика — внутри функций. Такое разделение позволяет менять данные без изменения функций.

Если нужно использовать другой проект:

```ozvx
let project = "Ozvyx"
let version = 2
let ready = false

fn statusText(state) {
  if state {
    return "ready"
  }

  return "not ready"
}

fn buildReport(name, ver, state) {
  return name + " v" + ver + " is " + statusText(state)
}

print(buildReport(project, version, ready))
```

Ожидаемый вывод:

```text
Ozvyx v2 is not ready
```

Функции остались прежними, изменились только входные данные.

## Отладка через вывод

Если скрипт работает не так, как ожидается, нужно проверить значения по шагам. Для этого используется `print`.

```ozvx
let a = 4
let b = 6
let sum = a + b
let doubled = sum * 2

print(a)
print(b)
print(sum)
print(doubled)
```

Ожидаемый вывод:

```text
4
6
10
20
```

Такой вывод показывает, на каком шаге появляется значение. Если результат неверный, можно понять, какое именно действие дает неожиданный результат.

## Временные проверки

Иногда полезно вывести результат функции до того, как он используется дальше.

```ozvx
fn makeLabel(value) {
  if value > 100 {
    return "high"
  }

  return "low"
}

let current = 42

print(makeLabel(current))
```

Ожидаемый вывод:

```text
low
```

Если результат неожиданный, нужно проверить условие и входное значение.

## Малые изменения

Менять скрипт лучше небольшими шагами. После каждого изменения нужно выполнять запуск:

```bash
node dist/cli.js run script.ozvx
```

Если изменение большое, при ошибке трудно найти источник. Если изменение маленькое, причина обычно видна сразу.

## Повторяемые вычисления

Если одно и то же вычисление встречается несколько раз, его нужно вынести в функцию.

Плохо:

```ozvx
let width = 8
let height = 4

print(width * height)
print(width * height)
print(width * height)
```

Лучше:

```ozvx
let width = 8
let height = 4

fn area(w, h) {
  return w * h
}

print(area(width, height))
print(area(width, height))
print(area(width, height))
```

Ожидаемый вывод:

```text
32
32
32
```

Если формула изменится, правка будет только внутри функции.

## Повторяемые сообщения

То же правило работает для текста.

```ozvx
fn readyMessage(name) {
  return name + " is ready"
}

print(readyMessage("Ozvyx"))
print(readyMessage("Docs"))
print(readyMessage("CLI"))
```

Ожидаемый вывод:

```text
Ozvyx is ready
Docs is ready
CLI is ready
```

Такой код легче поддерживать, потому что формат сообщения задан один раз.

## Проверка скрипта

После создания скрипта его нужно выполнить:

```bash
node dist/cli.js run script.ozvx
```

Если файл называется иначе, нужно указать его имя:

```bash
node dist/cli.js run report.ozvx
```

Если команда не находит файл, нужно проверить текущую директорию:

```bash
pwd
ls -la
```

## Итоговый пример

Ниже приведен полный скрипт, который использует переменные, функции, условия и возврат результата.

```ozvx
let product = "OzvyxScript"
let version = 1
let active = true

fn stateText(state) {
  if state {
    return "active"
  }

  return "inactive"
}

fn buildLine(name, ver, state) {
  return name + " v" + ver + " " + stateText(state)
}

print(buildLine(product, version, active))
```

Ожидаемый вывод:

```text
OzvyxScript v1 active
```

Если поменять `active` на `false`:

```ozvx
let active = false
```

вывод будет:

```text
OzvyxScript v1 inactive
```

Этот пример показывает основной стиль работы: данные задаются отдельно, действия находятся в функциях, результат получается через вызов функции.

## Организация скриптов

Каждый скрипт должен иметь понятное имя. Имя файла должно отражать его действие.

Хорошие имена файлов:

```text
report.ozvx
calculate.ozvx
status.ozvx
validate.ozvx
format.ozvx
```

Плохие имена файлов:

```text
test1.ozvx
script.ozvx
new.ozvx
final.ozvx
```

Если файлов становится много, плохие имена быстро создают путаницу.

## Разделение по задачам

Если один файл решает несколько разных задач, его стоит разделить. Например, можно иметь отдельный файл для расчетов, отдельный файл для отчетов и отдельный файл для проверок.

Пример разделения:

```text
math.ozvx
report.ozvx
validate.ozvx
```

Такое разделение помогает быстро находить нужную часть программы.

## Читаемость

Читаемый код легче проверять и исправлять. Для читаемости важны:

- понятные имена;
- короткие функции;
- одна задача на функцию;
- явные проверки;
- разделение данных и действий.

Эти правила не являются формальностью. Они напрямую влияют на скорость поиска ошибок и уверенность при изменении кода.

## Проверка скрипта

После создания скрипта его нужно выполнить:

```bash
node dist/cli.js run script.ozvx
```

Если файл называется иначе, нужно указать его имя:

```bash
node dist/cli.js run report.ozvx
```

Если команда не находит файл, нужно проверить текущую директорию:

```bash
pwd
ls -la
```

## Итоговый пример

Ниже приведен полный скрипт, который использует переменные, функции, условия и возврат результата.

```ozvx
let product = "OzvyxScript"
let version = 1
let active = true

fn stateText(state) {
  if state {
    return "active"
  }

  return "inactive"
}

fn buildLine(name, ver, state) {
  return name + " v" + ver + " " + stateText(state)
}

print(buildLine(product, version, active))
```

Ожидаемый вывод:

```text
OzvyxScript v1 active
```

Если поменять `active` на `false`:

```ozvx
let active = false
```

вывод будет:

```text
OzvyxScript v1 inactive
```

Этот пример показывает основной стиль работы: данные задаются отдельно, действия находятся в функциях, результат получается через вызов функции.
