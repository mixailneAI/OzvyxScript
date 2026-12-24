# Breakout — OzvyxGame demo

A complete small browser arcade game. The gameplay and scene callbacks live in `main.ozvx`; JavaScript only loads the source, installs the Canvas host adapter, and starts the interpreter.

## Run locally

From the repository root:

```bash
python -m http.server 8000
```

Open `http://127.0.0.1:8000/examples/games/breakout/` in a modern browser. A local HTTP server is required because the demo fetches `main.ozvx` as a source file and uses ES modules.

Controls: Left/Right arrows or A/D to move, Enter or Space to start/restart, Escape to return to the title scene.

## Files

- `main.ozvx` — game rules, scenes, keyboard input, drawing, collisions and score.
- `main.js` — JavaScript host bootstrap; it does not contain game rules.
- `index.html` and `style.css` — presentation shell.

The game is a browser demonstration of the separately documented OzvyxGame MVP, not a feature of the Node.js CLI interpreter.
