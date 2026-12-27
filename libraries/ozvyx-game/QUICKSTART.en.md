# OzvyxGame — quickstart

## Purpose and boundaries

OzvyxGame is an HTML5 Canvas 2D host extension for OzvyxScript. The interpreter executes game logic from `.ozvx`; the JavaScript adapter owns Canvas, input events, image loading and the frame loop. The extension does not add Canvas APIs to the language syntax and is not part of the Node.js CLI.

Host callbacks are synchronous. Keep them short: long loops or expensive calculations block the browser main thread and can cause dropped frames.

## Requirements

- A modern browser with ES modules, Canvas 2D, `requestAnimationFrame`, keyboard and pointer events.
- Serve the page over HTTP or HTTPS. `file://` is not supported because the browser must fetch the `.ozvx` source.
- An OzvyxScript 1.1.0 `Interpreter` instance and a DOM element where the canvas can be mounted.
- Web Audio API for tones; browsers may require a user gesture before audio playback.

## Integration structure

`OzvyxGameHost.install(interpreter)` registers the reserved `game` module. Install the host before calling `interpreter.run()`. The module uses the interpreter's tagged `Map` representation; do not construct the `game` module from a plain JavaScript object yourself.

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

`game.create()` creates a Canvas inside `mount`. The supplied `eventTarget` receives `keydown` and `keyup`; the default target is `document`. Pointer events are attached directly to the Canvas.

## Minimal script

Save this as `game.ozvx`:

```ozvx
import game

fn update(delta) {
  // delta is measured in seconds.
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

Keep `main.js` limited to browser integration: create the `Interpreter`, install `OzvyxGameHost`, load `.ozvx` source, display errors and adapt input. Game rules, state and drawing belong in `.ozvx`.

## Run the Snake demo

From the repository root:

```bash
cd website
python3 -m http.server 8000
```

Open `http://127.0.0.1:8000/examples/games/snake/`. Use the arrow keys or WASD; Enter/Space starts or restarts the game. Touch devices get a D-pad and swipe input on the playfield.

## Browser runtime used by the demo

The static site provides a separate browser runtime under `website/runtime/`. It contains the parser and interpreter, the host modules required by the demo and a deliberately limited set of built-ins for Snake. Basic built-ins and the `math` module are available; Node-only filesystem, environment and path modules are not. This is not a replacement for the full Node.js runtime and does not modify the root `compiler/` or `dist/`.

## Lifecycle

1. Create an `Interpreter`.
2. Create the host and call `host.install(interpreter)`.
3. Fetch and execute the `.ozvx` source.
4. The script calls `game.create`, registers callbacks/scenes and calls `game.start`.
5. Call `host.dispose()` when the page/component is removed.

`dispose()` stops the frame loop, removes keyboard and pointer listeners, clears the image cache, closes Web Audio and releases callback references.

## Limitations

- Callbacks are named OzvyxScript functions and run synchronously.
- Async language syntax, a physics engine, sprite/tilemap framework and audio-file playback are not included.
- `game.intersects` is an AABB overlap helper only; game scripts own physics, movement and collision response.
- Images load asynchronously; check the handle's `loaded` property before drawing. There is no image-ready callback.
- The host exposes trusted JavaScript capabilities and is not a sandbox for untrusted scripts.
