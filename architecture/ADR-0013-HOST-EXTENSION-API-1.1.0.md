# ADR-0013: Host extension API for 1.1.0

- **Status:** Accepted for the 1.1.0 review candidate
- **Date:** 2026-12-24
- **Context:** The language needs a real integration boundary for capabilities such as browser graphics without conflating JavaScript host code with language implementation.

## Decision

Expose `Interpreter.registerModule(name, moduleValue)` for a host-provided namespaced Map module and `hostBuiltin(name, fn, minArgs, maxArgs)` for arity-aware host callables. Reserved standard-library modules cannot be replaced. Module values use the existing tagged runtime Map representation.

OzvyxGame remains a separate browser extension. Its host calls existing interpreter call dispatch synchronously; no async language feature is introduced. Renderer, keyboard/pointer input, asset loader and frame scheduler belong to the JavaScript adapter. Game state and callbacks belong to OzvyxScript.

## Consequences

- Core language grammar and standard library do not depend on Canvas or DOM.
- Host adapters can expose other capabilities without changing the Parser.
- Host functions can execute arbitrary JavaScript and are trusted capabilities; registration is not sandboxing.
- Tagged Map representation is an implementation-level integration contract and must be versioned/documented if later changed.
- Synchronous callbacks may block the browser main thread; long-running script handlers can drop frames.

## Alternatives rejected

- Add `async`/`await` to the language for the game loop: rejected as broader semantic work than the release requires.
- Pretend Canvas methods are native language runtime capabilities: rejected because they are host JavaScript.
- Rewrite Interpreter to implement browser frame scheduling: rejected; the adapter owns browser lifecycle.
