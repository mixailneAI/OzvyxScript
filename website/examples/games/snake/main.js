import "../../../runtime/browser-platform.mjs";

const status = document.querySelector("#game-status");
const mount = document.querySelector("#game-mount");
let host = null;

function showError(error) {
  if (status) {
    status.hidden = false;
    status.textContent = error?.format?.() ?? String(error?.stack || error);
  }
  console.error(error);
}

function emitKey(key, type = "keydown") {
  document.dispatchEvent(new KeyboardEvent(type, {
    key,
    bubbles: true,
    cancelable: true
  }));
}

function pulseKey(key) {
  emitKey(key, "keydown");
  emitKey(key, "keyup");
}

try {
  const [{ Interpreter }, { OzvyxGameHost }] = await Promise.all([
    import("../../../runtime/interpreter.mjs"),
    import("../../../runtime/ozvyx-game/host.mjs")
  ]);

  const interpreter = new Interpreter({ file: "main.ozvx", basePath: "/" });
  host = new OzvyxGameHost({
    mount,
    eventTarget: document,
    onError: showError
  });
  host.install(interpreter);

  const response = await fetch("./main.ozvx", { cache: "no-cache" });
  if (!response.ok) throw new Error(`Unable to load main.ozvx (HTTP ${response.status})`);
  interpreter.run(await response.text());

  document.querySelectorAll(".touch-btn").forEach(button => {
    const key = button.dataset.key;
    const press = event => {
      event.preventDefault();
      button.classList.add("is-pressed");
      emitKey(key, "keydown");
      button.setPointerCapture?.(event.pointerId);
    };
    const release = event => {
      event.preventDefault();
      button.classList.remove("is-pressed");
      emitKey(key, "keyup");
    };
    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });

  let startX = 0;
  let startY = 0;
  let trackingSwipe = false;
  mount?.addEventListener("pointerdown", event => {
    startX = event.clientX;
    startY = event.clientY;
    trackingSwipe = true;
  });
  mount?.addEventListener("pointerup", event => {
    if (!trackingSwipe) return;
    trackingSwipe = false;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) pulseKey(dx > 0 ? "ArrowRight" : "ArrowLeft");
    else pulseKey(dy > 0 ? "ArrowDown" : "ArrowUp");
  });
  mount?.addEventListener("pointercancel", () => { trackingSwipe = false; });

  window.addEventListener("pagehide", () => host?.dispose(), { once: true });
} catch (error) {
  showError(error);
  host?.dispose();
}
