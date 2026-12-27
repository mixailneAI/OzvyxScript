# Snake walkthrough in OzvyxScript

## Purpose of the example

Snake demonstrates separation of responsibilities: `main.ozvx` owns state, rules, scenes, input and drawing, while `main.js` only starts the browser runtime and connects it to the DOM. There is no separate game engine or JavaScript implementation of the game rules.

Source file: `website/examples/games/snake/main.ozvx`.

## Playfield dimensions

The opening declarations define the board:

```ozvx
let W = 20
let H = 15
let CELL = 24
let screen_w = W * CELL
let screen_h = H * CELL + 40
```

The grid has 20 × 15 cells. Each cell is 24 logical pixels; a 40-pixel header strip is reserved for the score. The Canvas size is 480 × 400.

## Game state

- `snake` is a list of segments; each segment is a Map with `x` and `y` coordinates.
- `dir_x`, `dir_y` hold the direction used for the current step.
- `next_dx`, `next_dy` hold the last valid direction selected by the player.
- `food_x`, `food_y` store the food cell.
- `score` increases by 10 when food is eaten.
- `alive` indicates whether the run is active.
- `tick` accumulates time since the previous movement.
- `speed` is the snake movement rate in cells per second.

`reset()` creates a three-segment snake and restores the direction, score, speed and timer. `place_food()` selects a random cell with `math.random()` and `math.floor()`, retrying when the selected cell is occupied by the snake.

## The menu and play scenes

The menu and game scene are registered independently:

```ozvx
game.add_scene("menu", menu_update, menu_draw)
game.add_scene("play", play_update, play_draw)
game.switch_scene("menu")
```

`menu_update` does not currently change state. `menu_draw` clears the background and shows the game title, controls and start prompt. `play_update` advances the game state; `play_draw` renders the score, grid boundary, snake segments and food.

Switching scenes does not create another interpreter. State remains in the `.ozvx` global environment, so values prepared by `reset()` are still available after switching to `play`.

## Update: input, tick and speed

`play_update(delta)` is called once per host frame. `delta` is the frame duration in seconds; the host clamps it to at most 0.1. Snake uses a time accumulator:

```ozvx
tick = tick + delta
if tick < (1 / speed) {
  return
}
tick = 0
```

`speed` sets the movement frequency in cells per second. It starts at 8 and increases after food, up to 16. The rate is therefore not directly tied to whether the display runs at 30, 60 or 120 FPS. This teaching implementation performs at most one movement step per update call; it does not process a backlog of catch-up steps after a long pause.

Input is read before movement. The opposite direction is rejected by comparing the requested direction with `dir_x` / `dir_y`, preventing the snake from turning directly into itself.

## Collision and growth

The next head position is calculated from the current head and direction. If either coordinate falls outside `[0, W)` or `[0, H)`, `alive` becomes false. The script determines whether the move will eat food before checking the body. When the snake does not grow, the last segment is excluded: the tail leaves that cell during the same step, so the head may move into it. When food is eaten, the tail stays in place and every segment is checked.

After a successful check, a new list is built with the new head first and the previous segments after it. When the head reaches the food, the score increases by 10, speed increases and new food is placed. Otherwise the final segment is removed with `snake.pop()`, keeping the length unchanged.

This is an exact grid-cell coordinate check, not AABB or a physics simulation. The script intentionally operates in grid space.

## Drawing and GAME OVER

`play_draw()` runs each frame after `play_update()`. It clears the background, draws the score and separator, then draws the snake segments, food and — when `alive == false` — a `GAME OVER` message with a restart prompt.

`game.rect()` and `game.text()` use logical Canvas coordinates. The renderer handles backing-store scaling for HiDPI displays.

## Input and restart

`game.key_down(key)` polls whether a key is held during `play_update()`. This is useful for directions that should remain active while a key is pressed.

`game.on_key_down(on_key)` separately registers a key-press callback. `on_key(key)` applies direction changes immediately, so even a short D-pad tap or swipe updates `next_dx` / `next_dy` without waiting for another frame. Enter and Space call `reset()`, place new food and switch to `play`; Escape returns to `menu`.

The browser page adds a D-pad and swipe input. `main.js` converts those gestures into synthetic `KeyboardEvent` objects and dispatches them to `document`, the event target used by `InputSystem`. A swipe emits a `keydown` / `keyup` pair: the callback receives the direction immediately, without leaving the key pressed. Touch controls therefore use the same input path as a physical keyboard.

## Lifecycle

1. `main.js` creates the `Interpreter` and `OzvyxGameHost`.
2. `host.install(interpreter)` registers the `game` module.
3. The browser loads `main.ozvx`; `interpreter.run(source)` evaluates declarations, creates the Canvas and registers callbacks.
4. `game.start()` starts `requestAnimationFrame`.
5. When the page is left, `host.dispose()` stops the loop and removes listeners.

## Example limitations

Snake does not include a persistent high score, levels, obstacles, pause, sound, automatic grid scaling or a complex collision model. `delta` drives the movement interval, but the update intentionally performs only one movement step per call. These choices keep the example small and focus attention on the host API structure.
