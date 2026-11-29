# OzvyxScript

OzvyxScript — скриптовый язык для автоматизации, прототипирования и решения прикладных задач.

## Особенности

- Простой читаемый синтаксис
- Быстрый запуск скриптов
- Интеграция с JavaScript и TypeScript
- Минимальные требования к окружению

## Быстрый старт

### Требования

- Git
- Node.js 20 или выше
- npm

### Установка

```bash
git clone https://github.com/mixailneAI/OzvyxScript.git
cd OzvyxScript
npm install
npm run build
```

### Запуск первого скрипта

Создайте файл `hello.ozvx`:

```ozvx
print("Hello, Ozvyx!")
```

Запустите:

```bash
node dist/cli.js run hello.ozvx
```

## Структура проекта

```
OzvyxScript/
├── compiler/          # Исходный код компилятора/интерпретатора
├── examples/          # Примеры скриптов
├── tests/             # Тесты
├── Russian-Docs/      # Русская документация
├── English-Docs/      # Английская документация
├── dist/              # Собранные файлы
└── index.html         # Сайт документации
```

## Документация

### Русский язык

- [Обзор](Russian-Docs/01-overview.md)
- [Установка](Russian-Docs/02-installation.md)
- [Быстрый старт](Russian-Docs/03-quickstart.md)
- [Практические приёмы](Russian-Docs/04-practices.md)
- [Язык и синтаксис](Russian-Docs/05-language.md)
- [CLI](Russian-Docs/06-cli.md)

### English

- [Overview](English-Docs/01-overview.md)
- [Installation](English-Docs/02-installation.md)
- [Quickstart](English-Docs/03-quickstart.md)
- [Practices](English-Docs/04-practices.md)
- [Language](English-Docs/05-language.md)
- [CLI](English-Docs/06-cli.md)

## Разработка

```bash
npm run dev      # Режим разработки
npm run build    # Сборка проекта
npm test         # Запуск тестов
npm run lint     # Проверка кода
```

## Лицензия

MIT
