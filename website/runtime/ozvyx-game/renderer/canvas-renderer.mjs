export class CanvasRenderer {
  constructor(options = {}) {
    this.document = options.document ?? globalThis.document;
    this.mount = options.mount ?? null;
    this.canvas = null;
    this.context = null;
    this.width = 0;
    this.height = 0;
    this.pixelRatio = 1;
    this.cameraX = 0;
    this.cameraY = 0;
    this.background = '#101827';
  }

  create(title, width, height) {
    if (!this.document?.createElement) {
      throw new Error('OzvyxGame requires a browser document to create a Canvas');
    }
    const mount = this.mount ?? this.document.body;
    if (!mount?.appendChild) throw new Error('OzvyxGame mount element is not available');
    if (this.canvas?.remove) this.canvas.remove();

    const canvas = this.document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    // Keep logical game dimensions explicit; the backing store may be scaled
    // for high-DPI rendering and must not be used as input-space coordinates.
    canvas.__ozvyxLogicalWidth = width;
    canvas.__ozvyxLogicalHeight = height;
    canvas.setAttribute?.('aria-label', title);
    canvas.setAttribute?.('role', 'img');
    canvas.className = 'ozvyx-game-canvas';
    if (canvas.style) {
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.maxWidth = `${width}px`;
      canvas.style.height = 'auto';
      canvas.style.aspectRatio = `${width} / ${height}`;
      canvas.style.background = this.background;
      canvas.style.touchAction = 'none';
    }
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas 2D context is unavailable');

    this.canvas = canvas;
    this.context = context;
    this.width = width;
    this.height = height;
    this.pixelRatio = Math.max(1, Math.min(2, globalThis.devicePixelRatio || 1));
    canvas.width = Math.round(width * this.pixelRatio);
    canvas.height = Math.round(height * this.pixelRatio);
    mount.appendChild(canvas);
    return canvas;
  }

  beginFrame() {
    const ctx = this.context;
    if (!ctx) return;
    ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    ctx.fillStyle = this.background;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.translate(-this.cameraX, -this.cameraY);
  }

  clear(color) {
    if (typeof color === 'string') this.background = color;
    const ctx = this.context;
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    ctx.fillStyle = this.background;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  rect(x, y, width, height, color = '#ffffff') {
    const ctx = this.context;
    if (!ctx) return;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  circle(x, y, radius, color = '#ffffff') {
    const ctx = this.context;
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  text(value, x, y, size = 18, color = '#ffffff', align = 'left') {
    const ctx = this.context;
    if (!ctx) return;
    ctx.fillStyle = color;
    ctx.font = `${size}px system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(value), x, y);
  }

  image(imageAsset, x, y, width, height) {
    if (!imageAsset?.loaded || !imageAsset.element || !this.context) return false;
    this.context.drawImage(imageAsset.element, x, y, width, height);
    return true;
  }

  setCamera(x, y) {
    this.cameraX = x;
    this.cameraY = y;
  }
}
