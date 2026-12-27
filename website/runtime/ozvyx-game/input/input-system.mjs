export class InputSystem {
  constructor(dispatch) {
    this.dispatch = dispatch;
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, button: 0 };
    this.target = null;
    this.canvas = null;
    this.handlers = { keyDown: null, keyUp: null, mouseDown: null };
    this.listeners = null;
  }

  attach(canvas, target = globalThis.document) {
    this.detach();
    this.canvas = canvas;
    this.target = target;
    if (!target?.addEventListener || !canvas?.addEventListener) return;

    const keyDown = event => {
      this.keys.add(event.key);
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault?.();
      if (!event.repeat && this.handlers.keyDown) this.dispatch(this.handlers.keyDown, [event.key]);
    };
    const keyUp = event => {
      this.keys.delete(event.key);
      if (this.handlers.keyUp) this.dispatch(this.handlers.keyUp, [event.key]);
    };
    const pointerDown = event => {
      this.updatePointer(event);
      this.mouse.button = event.button ?? 0;
      if (this.handlers.mouseDown) this.dispatch(this.handlers.mouseDown, [this.mouse.x, this.mouse.y, this.mouse.button]);
    };
    const pointerMove = event => this.updatePointer(event);
    const blur = () => this.keys.clear();

    target.addEventListener('keydown', keyDown);
    target.addEventListener('keyup', keyUp);
    target.defaultView?.addEventListener?.('blur', blur);
    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    this.listeners = { keyDown, keyUp, pointerDown, pointerMove, blur };
  }

  updatePointer(event) {
    const bounds = this.canvas?.getBoundingClientRect?.();
    if (!bounds || bounds.width === 0 || bounds.height === 0) return;
    const logicalWidth = this.canvas.__ozvyxLogicalWidth ?? this.canvas.width;
    const logicalHeight = this.canvas.__ozvyxLogicalHeight ?? this.canvas.height;
    this.mouse.x = (event.clientX - bounds.left) * logicalWidth / bounds.width;
    this.mouse.y = (event.clientY - bounds.top) * logicalHeight / bounds.height;
  }

  isDown(key) { return this.keys.has(key); }

  detach() {
    if (this.listeners && this.target && this.canvas) {
      this.target.removeEventListener?.('keydown', this.listeners.keyDown);
      this.target.removeEventListener?.('keyup', this.listeners.keyUp);
      this.target.defaultView?.removeEventListener?.('blur', this.listeners.blur);
      this.canvas.removeEventListener?.('pointerdown', this.listeners.pointerDown);
      this.canvas.removeEventListener?.('pointermove', this.listeners.pointerMove);
    }
    this.listeners = null;
    this.keys.clear();
    this.target = null;
    this.canvas = null;
  }
}
