# OzvyxGame API reference

The host registers the reserved name `game` through `Interpreter.registerModule()`. Every exposed callable validates arity before argument expressions are evaluated. Colors are CSS color strings. Positions and sizes are Canvas logical pixels. `delta` is seconds, clamped to at most 0.1 per frame.

| Function | Arguments | Behavior |
|---|---|---|
| `game.create(title, width, height)` | Text, Int, Int | Creates and mounts a Canvas. Width/height must be 160..4096 and 120..4096. |
| `game.on_update(fn)` | Named function | Sets global per-frame update callback, called with `delta`. |
| `game.on_draw(fn)` | Named function | Sets global draw callback. |
| `game.add_scene(name, update, draw)` | Text, function, function | Registers a scene with synchronous update/draw functions. Scene names must be unique. |
| `game.switch_scene(name)` | Text | Selects a registered scene. |
| `game.on_key_down(fn)` | Named function | Called with key text for non-repeated keydown events. |
| `game.on_key_up(fn)` | Named function | Called with key text on keyup. |
| `game.on_mouse_down(fn)` | Named function | Called with logical x, y and button index. |
| `game.key_down(key)` | Text | Returns whether the key is currently held. |
| `game.mouse_position()` | — | Returns Map `{x, y}` in logical canvas coordinates. |
| `game.clear(color)` | Text | Changes the frame background color. |
| `game.rect(x, y, width, height, color)` | Number × 4, Text | Draws a filled rectangle. |
| `game.circle(x, y, radius, color)` | Number × 3, Text | Draws a filled circle. |
| `game.text(text, x, y, size[, color[, align]])` | Text, Number × 3, optional Text | Draws one line of text; alignment is `left`, `center` or `right`. |
| `game.load_image(url)` | Text | Returns a cached image handle; browser loading continues asynchronously. |
| `game.draw_image(handle, x, y, width, height)` | Handle, Number × 4 | Draws an image when loading has completed; otherwise does nothing. |
| `game.camera(x, y)` | Number, Number | Sets a global camera offset applied to the next frame's draw commands. |
| `game.intersects(x1, y1, w1, h1, x2, y2, w2, h2)` | Number × 8 | Returns AABB overlap Boolean. |
| `game.play_tone([frequency[, duration[, volume]]])` | Number, optional Number × 2 | Plays an oscillator tone through Web Audio. Usually requires a user gesture to unlock audio. |
| `game.size()` | — | Returns Map `{width, height}`. |
| `game.start()` / `game.stop()` | — | Starts/stops the frame loop. |

## Callback order

Each frame: global update, active scene update, renderer background/camera setup, global draw, active scene draw. The host then requests the next animation frame. A callback error stops the loop and is passed to the host's `onError` callback. Switching scenes during a callback changes the active scene for the next frame; the current frame uses its previously resolved scene.

## Lifecycle and limitations

`OzvyxGameHost.dispose()` cancels the loop, removes keyboard/pointer listeners, clears the asset cache, closes Web Audio and releases callbacks. It does not revoke network-loaded image URLs or create an execution sandbox. Input is listened for on the supplied event target/document and the created canvas. The renderer is Canvas 2D only. No rotation API, sprite animation/tilemap framework, general collision system, fixed-step physics solver, controller/touch gesture abstraction or audio-file playback is included.
