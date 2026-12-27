# OzvyxGame — быстрое подключение

## Назначение и границы

OzvyxGame — host-расширение OzvyxScript для HTML5 Canvas 2D. Интерпретатор выполняет игровую логику из `.ozvx`, а JavaScript-адаптер отвечает за Canvas, события ввода, загрузку изображений и цикл кадров. Расширение не добавляет Canvas API в синтаксис языка и не является частью Node.js CLI.

Вызовы host-функций синхронны. Обработчики должны завершаться быстро: длительный цикл или тяжёлое вычисление блокирует основной поток браузера и может привести к пропуску кадров.

## Требования

- Современный браузер с ES modules, Canvas 2D, `requestAnimationFrame`, клавиатурными и pointer-событиями.
- Запуск по HTTP или HTTPS. `file://` не подходит: браузер должен загрузить `.ozvx` через `fetch()`.
- Экземпляр `Interpreter` из OzvyxScript 1.1.0 и DOM-узел для монтирования canvas.
- Для звукового сигнала — Web Audio API; браузер может разрешить звук только после действия пользователя.

## Структура интеграции

`OzvyxGameHost.install(interpreter)` регистрирует зарезервированный модуль `game`. Поэтому устанавливайте host до `interpreter.run()`. Модуль использует стандартное tagged-представление `Map` интерпретатора; вручную собирать `game` из обычного JavaScript-объекта не нужно.

```js
import { Interpreter } from "ozvyxscript";
import { OzvyxGameHost } from "ozvyxscript/ozvyx-game";

const mount = document.querySelector("#game");
const interpreter = new Interpreter({ file: "game.ozvx" });
const host = new OzvyxGameHost({
  mount,
  eventTarget: document,
  onError(error) {
    console.error(error?.format?.() ?? error);
  }
});

host.install(interpreter);
const response = await fetch("./game.ozvx");
if (!response.ok) throw new Error(`Game source: HTTP ${response.status}`);
interpreter.run(await response.text());

window.addEventListener("pagehide", () => host.dispose(), { once: true });
```

`game.create()` создаёт Canvas внутри `mount`. Переданный `eventTarget` получает события `keydown` и `keyup`; по умолчанию host использует `document`. События указателя привязываются непосредственно к Canvas.

## Минимальный скрипт

Сохраните следующий текст как `game.ozvx`:

```ozvx
import game

fn update(delta) {
  // delta задан в секундах.
}

fn draw() {
  game.clear("#101827")
  game.text("Hello from OzvyxGame", 20, 42, 22, "#e2e8f0")
}

game.create("OzvyxGame demo", 640, 360)
game.on_update(update)
game.on_draw(draw)
game.start()
```

В `main.js` должны находиться только интеграция браузера: создание `Interpreter`, установка `OzvyxGameHost`, загрузка исходника `.ozvx`, отображение ошибок и адаптация ввода. Правила игры, состояние и отрисовка остаются в `.ozvx`.

## Запуск демонстрации Snake

Из корня репозитория запустите:

```bash
cd website
python3 -m http.server 8000
```

Откройте `http://127.0.0.1:8000/examples/games/snake/`. На клавиатуре используются стрелки или WASD; Enter/Space запускают и перезапускают игру. На сенсорном экране доступны D-pad и свайп по игровому полю.

## Browser runtime демонстрации

Статический сайт поставляет отдельный браузерный runtime в `website/runtime/`. Он содержит парсер и интерпретатор, необходимые host-модули и ограниченный набор встроенных возможностей для Snake. В нём доступны базовые функции и модуль `math`; Node-only модули файловой системы, окружения и путей не предоставляются. Это не замена полному Node.js runtime и не меняет `compiler/` или `dist/` в корне.

## Жизненный цикл

1. Создать `Interpreter`.
2. Создать host и вызвать `host.install(interpreter)`.
3. Загрузить и выполнить `.ozvx`.
4. Скрипт вызывает `game.create`, регистрирует callbacks/scenes и вызывает `game.start`.
5. При размонтировании страницы вызвать `host.dispose()`.

`dispose()` останавливает цикл кадров, удаляет обработчики клавиатуры и указателя, очищает cache изображений, закрывает Web Audio context и освобождает ссылки на callbacks.

## Ограничения

- Callbacks — именованные функции OzvyxScript; функции вызываются синхронно.
- Асинхронный синтаксис, физический движок, sprite/tilemap framework и аудиофайловый проигрыватель не входят в API.
- `game.intersects` — только AABB-проверка; физику, движение и обработку столкновений реализует игровой скрипт.
- Загрузка изображения асинхронна; готовность проверяется через поле `loaded` у handle. Callback готовности не предусмотрен.
- Host предоставляет доверенные JavaScript-возможности и не является песочницей для недоверенного кода.
