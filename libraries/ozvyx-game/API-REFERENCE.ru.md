# OzvyxGame — справочник API

## Подключение модуля

`OzvyxGameHost` регистрирует зарезервированный модуль `game` через `Interpreter.registerModule()`. Устанавливайте host до выполнения исходного файла:

```js
const interpreter = new Interpreter({ file: "game.ozvx" });
const host = new OzvyxGameHost({ mount: document.querySelector("#game") });
host.install(interpreter);
interpreter.run(sourceText);
```

Все host-функции — синхронные callable-значения с проверкой количества аргументов. Передавайте именованные функции OzvyxScript, а не анонимные функции или произвольные JavaScript-функции.

## Таблица функций

| Функция | Аргументы | Результат и поведение |
|---|---|---|
| `game.create(title, width, height)` | Text, Number, Number | Создаёт Canvas. Размеры должны быть целыми: ширина от 160 до 4096, высота от 120 до 4096. Устанавливает заголовок документа. |
| `game.on_update(fn)` | Named function | Регистрирует общий update callback; вызывается с `delta` в секундах. |
| `game.on_draw(fn)` | Named function | Регистрирует общий draw callback. |
| `game.add_scene(name, update, draw)` | Text, function, function | Регистрирует сцену; имя должно быть уникальным. Оба callback должны быть именованными функциями OzvyxScript. |
| `game.switch_scene(name)` | Text | Делает зарегистрированную сцену активной. |
| `game.on_key_down(fn)` | Named function | Вызывает callback с именем клавиши при первом `keydown`; повтор клавиши не генерирует повторный вызов. |
| `game.on_key_up(fn)` | Named function | Вызывает callback с именем клавиши при `keyup`. |
| `game.on_mouse_down(fn)` | Named function | Вызывает callback с логическими `x`, `y` и номером кнопки. |
| `game.key_down(key)` | Text | Возвращает Boolean: удерживается ли указанная клавиша. |
| `game.mouse_position()` | — | Возвращает Map `{x, y}` в координатах Canvas. |
| `game.clear(color)` | Text | Устанавливает цвет фона текущего Canvas и очищает его. |
| `game.rect(x, y, width, height, color)` | Number × 4, Text | Рисует заполненный прямоугольник. |
| `game.circle(x, y, radius, color)` | Number × 3, Text | Рисует заполненную окружность. |
| `game.text(text, x, y, size[, color[, align]])` | Text, Number × 3, optional Text | Выводит одну строку. `align`: `left`, `center` или `right`. |
| `game.load_image(url)` | Text | Возвращает кешируемый handle; загрузка изображения продолжается асинхронно. |
| `game.draw_image(handle, x, y, width, height)` | Handle, Number × 4 | Рисует handle, если его поле `loaded` равно `true`; иначе ничего не делает. |
| `game.camera(x, y)` | Number, Number | Задаёт глобальное смещение камеры для следующих draw-команд. |
| `game.intersects(x1, y1, w1, h1, x2, y2, w2, h2)` | Number × 8 | Возвращает Boolean пересечения двух AABB-прямоугольников. |
| `game.play_tone([frequency[, duration[, volume]]])` | 0..3 Number | Воспроизводит короткий тон через Web Audio. Обычно требуется пользовательское действие для активации аудио. |
| `game.size()` | — | Возвращает Map `{width, height}` с логическим размером Canvas. |
| `game.start()` | — | Запускает цикл `requestAnimationFrame`. Требует предварительного `game.create()`. |
| `game.stop()` | — | Останавливает цикл кадров. |

Цвета — CSS color strings. Координаты и размеры задаются в логических пикселях Canvas. Renderer масштабирует backing store отдельно для HiDPI.

## Сцены и callbacks

Сцена хранит пару `update` / `draw`. Имена сцен уникальны; повторный `game.add_scene()` с тем же именем приводит к ошибке. `game.switch_scene()` также выдаёт ошибку, если сцена не зарегистрирована.

```ozvx
fn menu_update(delta) { }
fn menu_draw() {
  game.clear("#0b1220")
  game.text("Press Enter", 200, 120, 22, "#ffffff", "center")
}

game.add_scene("menu", menu_update, menu_draw)
game.switch_scene("menu")
```

За один кадр host выполняет callbacks в следующем порядке:

1. Общий `game.on_update(delta)`.
2. `update(delta)` активной сцены.
3. Подготовка renderer: фон и трансформация камеры.
4. Общий `game.on_draw()`.
5. `draw()` активной сцены.
6. Запрос следующего animation frame.

`delta` ограничен диапазоном от 0 до 0.1 секунды. Если callback выбрасывает ошибку, host останавливает цикл и передаёт ошибку в `onError`, заданный при создании host.

## Ввод

`game.on_key_down(fn)` и `game.on_key_up(fn)` получают строку `event.key`. Повторяющиеся `keydown` браузера игнорируются для callback `on_key_down`. `game.key_down(key)` отражает текущее удерживаемое состояние клавиши. По умолчанию клавиатурные события отслеживаются на `document`; это можно переопределить опцией `eventTarget`.

`game.on_mouse_down(fn)` получает координаты, пересчитанные из CSS-размера Canvas в логические координаты. Движение указателя отслеживается на Canvas.

D-pad и swipe в демонстрации Snake — адаптер уровня страницы, а не встроенная часть `OzvyxGameHost`. Он преобразует сенсорные жесты в обычные KeyboardEvent.

## Жизненный цикл и ошибки

Host создаётся один раз на экземпляр `Interpreter`. `install()` регистрирует модуль `game`; повторная установка в тот же host или повторная регистрация конфликтующего модуля завершается ошибкой. `start()` требует созданного Canvas и доступного `requestAnimationFrame`; повторный вызов во время работы безопасно игнорируется. `stop()` останавливает запрос следующего кадра.

```js
const host = new OzvyxGameHost({ mount, onError: renderError });
host.install(interpreter);
interpreter.run(source);
window.addEventListener("pagehide", () => host.dispose(), { once: true });
```

`dispose()` вызывает `stop()`, отсоединяет keyboard/pointer listeners, очищает image cache, закрывает AudioContext и освобождает callback-ссылки. Используйте его при удалении страницы или компонента.

## Ограничения и безопасность

- Нет физического движка, fixed-step physics solver, общего collision response, sprite animation, tilemap API, вращения спрайтов, gamepad abstraction или проигрывания аудиофайлов.
- `game.intersects` — геометрический AABB helper; обработка столкновения остаётся задачей скрипта.
- Загрузка изображений асинхронна; callback `onload` в OzvyxScript не предоставляется.
- Callbacks синхронны и могут блокировать UI thread.
- Host не создаёт sandbox. JavaScript host-функции — доверенные возможности; не запускайте недоверенные скрипты с доступом к ним.
