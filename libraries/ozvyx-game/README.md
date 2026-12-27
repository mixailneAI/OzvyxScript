# OzvyxGame — браузерный Canvas 2D host

OzvyxGame — необязательное host-расширение OzvyxScript для Canvas 2D. Игровая логика, состояние, сцены и callbacks остаются в `.ozvx`; JavaScript-адаптер связывает Interpreter с браузерными API.

## Документация

- [Быстрое подключение (RU)](QUICKSTART.ru.md) · [Quickstart (EN)](QUICKSTART.en.md)
- [Разбор Snake (RU)](SNAKE-WALKTHROUGH.ru.md) · [Snake walkthrough (EN)](SNAKE-WALKTHROUGH.en.md)
- [Справочник API (RU)](API-REFERENCE.ru.md) · [API reference (EN)](API-REFERENCE.en.md)

## Демонстрация

Статическая демоверсия размещена в `website/examples/games/snake/`. Сервер запускается из `website/`: `python3 -m http.server 8000`.

Расширение не предоставляет физический движок и не является sandbox. Callbacks синхронны; длительные вычисления блокируют основной поток браузера.
