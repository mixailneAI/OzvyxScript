# OzvyxGame — browser Canvas 2D host

OzvyxGame is an optional host extension for the OzvyxScript Interpreter. It renders in an HTML5 Canvas 2D context and runs game callbacks synchronously from `requestAnimationFrame`. The JavaScript adapter handles browser APIs; the game logic remains in `.ozvx` source.

## Requirements and boundaries

- A modern browser with Canvas 2D, `requestAnimationFrame`, keyboard/pointer events and (for tones) Web Audio.
- Run through HTTP(S), not `file://`, so the browser can fetch `.ozvx` scripts and images.
- The interpreter runs in the browser bundle/ES module host; this is not available from the `ozvyx run` Node CLI.
- Callbacks are named OzvyxScript functions and are invoked synchronously. Async/await is not added to the language.
- Image handles load asynchronously in the browser and are drawn only after their `loaded` flag becomes true; no image-ready callback or asset-pack compiler is provided.
- Physics is application logic plus an AABB overlap helper, not a rigid-body solver.

## Launch Breakout

From the repository root:

```bash
python -m http.server 8000
```

Open `http://127.0.0.1:8000/examples/games/breakout/`. Press Enter or Space to start, use Left/Right arrows or A/D to move, and Escape to pause/return to the menu. The game script is `main.ozvx`; `main.js` only loads the script, installs the adapter and reports host errors.

## Minimal embedding

```js
import { Interpreter } from "../../../compiler/index.mjs";
import { OzvyxGameHost } from "../../../libraries/ozvyx-game/runtime/host.mjs";

const interpreter = new Interpreter({ file: "game.ozvx" });
const host = new OzvyxGameHost({ mount: document.querySelector("#game") });
host.install(interpreter);
interpreter.run(sourceText);
// Script calls game.create(...), registers callbacks, then game.start().
window.addEventListener("pagehide", () => host.dispose(), { once: true });
```

The interpreter must be retained for the lifetime of the game. Dispose the host when the page/component is removed to cancel the frame loop and detach input listeners.

See [API.md](API.md) for the exposed functions.
