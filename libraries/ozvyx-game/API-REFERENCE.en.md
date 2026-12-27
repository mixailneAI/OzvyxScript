# OzvyxGame — API reference

## Registering the module

`OzvyxGameHost` registers the reserved `game` module through `Interpreter.registerModule()`. Install the host before running the source file:

```js
const interpreter = new Interpreter({ file: "game.ozvx" });
const host = new OzvyxGameHost({ mount: document.querySelector("#game") });
host.install(interpreter);
interpreter.run(sourceText);
```

All host functions are synchronous callable values with argument-count validation. Pass named OzvyxScript functions, not anonymous functions or arbitrary JavaScript functions.

## Function table

| Function | Arguments | Result and behavior |
|---|---|---|
| `game.create(title, width, height)` | Text, Number, Number | Creates a Canvas. Width must be an integer from 160 through 4096; height must be an integer from 120 through 4096. Sets the document title. |
| `game.on_update(fn)` | Named function | Registers a global update callback, called with `delta` in seconds. |
| `game.on_draw(fn)` | Named function | Registers the global draw callback. |
| `game.add_scene(name, update, draw)` | Text, function, function | Registers a scene; its name must be unique. Both callbacks must be named OzvyxScript functions. |
| `game.switch_scene(name)` | Text | Makes a registered scene active. |
| `game.on_key_down(fn)` | Named function | Calls the callback with the key name on the first `keydown`; key repeat does not call it again. |
| `game.on_key_up(fn)` | Named function | Calls the callback with the key name on `keyup`. |
| `game.on_mouse_down(fn)` | Named function | Calls the callback with logical `x`, `y` and button index. |
| `game.key_down(key)` | Text | Returns a Boolean indicating whether the key is held. |
| `game.mouse_position()` | — | Returns a Map `{x, y}` in Canvas coordinates. |
| `game.clear(color)` | Text | Sets the current Canvas background color and clears it. |
| `game.rect(x, y, width, height, color)` | Number × 4, Text | Draws a filled rectangle. |
| `game.circle(x, y, radius, color)` | Number × 3, Text | Draws a filled circle. |
| `game.text(text, x, y, size[, color[, align]])` | Text, Number × 3, optional Text | Draws one line. `align` is `left`, `center` or `right`. |
| `game.load_image(url)` | Text | Returns a cached handle; image loading continues asynchronously. |
| `game.draw_image(handle, x, y, width, height)` | Handle, Number × 4 | Draws the handle only when its `loaded` property is `true`; otherwise it does nothing. |
| `game.camera(x, y)` | Number, Number | Sets a global camera offset for subsequent drawing commands. |
| `game.intersects(x1, y1, w1, h1, x2, y2, w2, h2)` | Number × 8 | Returns a Boolean for AABB overlap. |
| `game.play_tone([frequency[, duration[, volume]]])` | 0..3 Numbers | Plays a short Web Audio tone. A user gesture is usually required to unlock audio. |
| `game.size()` | — | Returns a Map `{width, height}` with the logical Canvas size. |
| `game.start()` | — | Starts the `requestAnimationFrame` loop. Requires `game.create()` first. |
| `game.stop()` | — | Stops the frame loop. |

Colors are CSS color strings. Positions and dimensions use logical Canvas pixels. The renderer scales the backing store separately for HiDPI displays.

## Scenes and callbacks

A scene stores an `update` / `draw` pair. Scene names must be unique; adding another scene with the same name throws an error. `game.switch_scene()` also throws if the requested scene has not been registered.

```ozvx
fn menu_update(delta) { }
fn menu_draw() {
  game.clear("#0b1220")
  game.text("Press Enter", 200, 120, 22, "#ffffff", "center")
}

game.add_scene("menu", menu_update, menu_draw)
game.switch_scene("menu")
```

For each frame, the host runs callbacks in this order:

1. Global `game.on_update(delta)`.
2. Active scene `update(delta)`.
3. Renderer preparation: background and camera transform.
4. Global `game.on_draw()`.
5. Active scene `draw()`.
6. Request the next animation frame.

`delta` is clamped from 0 to 0.1 seconds. If a callback throws, the host stops the loop and passes the error to the `onError` callback supplied when the host was created.

## Input

`game.on_key_down(fn)` and `game.on_key_up(fn)` receive a string containing `event.key`. Browser key-repeat events are ignored by `on_key_down`. `game.key_down(key)` reports the current held-key state. Keyboard events are listened for on `document` by default; override this with the `eventTarget` host option.

`game.on_mouse_down(fn)` receives coordinates converted from the Canvas CSS size to logical Canvas coordinates. Pointer movement is tracked on the Canvas itself.

The D-pad and swipe controls in the Snake demo are page-level adapters, not built-in parts of `OzvyxGameHost`. They translate touch gestures into ordinary KeyboardEvent objects.

## Lifecycle and errors

A host is created once for an `Interpreter` instance. `install()` registers the `game` module; installing the same host twice or registering a conflicting module throws. `start()` requires a created Canvas and an available `requestAnimationFrame`; repeated calls while the loop is active are harmless. `stop()` stops scheduling additional frames.

```js
const host = new OzvyxGameHost({ mount, onError: renderError });
host.install(interpreter);
interpreter.run(source);
window.addEventListener("pagehide", () => host.dispose(), { once: true });
```

`dispose()` calls `stop()`, detaches keyboard/pointer listeners, clears the image cache, closes the AudioContext and releases callback references. Call it when the page or component is removed.

## Limitations and security

- There is no physics engine, fixed-step solver, general collision response, sprite animation, tilemap API, sprite rotation, gamepad abstraction or audio-file playback.
- `game.intersects` is an AABB helper; collision response remains the script's responsibility.
- Images load asynchronously; no OzvyxScript `onload` callback is exposed.
- Callbacks are synchronous and can block the UI thread.
- The host does not create a sandbox. JavaScript host functions are trusted capabilities; do not run untrusted scripts with access to them.
