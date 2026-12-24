import { hostBuiltin } from '../../../compiler/callables.mjs';
import { AssetManager } from '../assets/asset-manager.mjs';
import { InputSystem } from '../input/input-system.mjs';
import { CanvasRenderer } from '../renderer/canvas-renderer.mjs';

function asNumber(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(`${label} must be a finite number`);
  return value;
}

function asString(value, label) {
  if (typeof value !== 'string') throw new TypeError(`${label} must be a string`);
  return value;
}

function isCallable(interpreter, value) {
  return Boolean(value && interpreter.isCallable(value));
}

function aabb(x1, y1, width1, height1, x2, y2, width2, height2) {
  return x1 < x2 + width2 && x1 + width1 > x2 && y1 < y2 + height2 && y1 + height1 > y2;
}

export class OzvyxGameHost {
  constructor(options = {}) {
    this.document = options.document ?? globalThis.document;
    this.eventTarget = options.eventTarget ?? this.document;
    this.mount = options.mount ?? null;
    this.raf = options.requestAnimationFrame ?? globalThis.requestAnimationFrame?.bind(globalThis);
    this.caf = options.cancelAnimationFrame ?? globalThis.cancelAnimationFrame?.bind(globalThis);
    this.renderer = new CanvasRenderer({ document: this.document, mount: this.mount });
    this.assets = new AssetManager(options);
    this.input = new InputSystem((callback, args) => this.invoke(callback, args));
    this.interpreter = null;
    this.callbacks = { update: null, draw: null };
    this.scenes = new Map();
    this.activeScene = null;
    this.running = false;
    this.frameHandle = null;
    this.lastTimestamp = null;
    this.lastError = null;
    this.onError = options.onError ?? (error => console.error(error?.format?.() ?? error));
    this.frame = timestamp => this.tick(timestamp);
  }

  install(interpreter) {
    if (!interpreter || typeof interpreter.registerModule !== 'function' || typeof interpreter.callValue !== 'function') {
      throw new TypeError('OzvyxGame requires an OzvyxScript Interpreter instance');
    }
    if (this.interpreter) throw new Error('OzvyxGame host is already installed');
    this.interpreter = interpreter;
    const add = (name, min, max, handler) => [name, hostBuiltin(`game.${name}`, (args, activeInterpreter) => handler(args, activeInterpreter), min, max)];
    const functions = Object.fromEntries([
      add('create', 3, 3, args => this.create(args[0], args[1], args[2])),
      add('on_update', 1, 1, (args, activeInterpreter) => this.setCallback('update', args[0], activeInterpreter)),
      add('on_draw', 1, 1, (args, activeInterpreter) => this.setCallback('draw', args[0], activeInterpreter)),
      add('on_key_down', 1, 1, (args, activeInterpreter) => this.setInputCallback('keyDown', args[0], activeInterpreter)),
      add('on_key_up', 1, 1, (args, activeInterpreter) => this.setInputCallback('keyUp', args[0], activeInterpreter)),
      add('on_mouse_down', 1, 1, (args, activeInterpreter) => this.setInputCallback('mouseDown', args[0], activeInterpreter)),
      add('add_scene', 3, 3, (args, activeInterpreter) => this.addScene(args, activeInterpreter)),
      add('switch_scene', 1, 1, args => this.switchScene(args[0])),
      add('start', 0, 0, () => this.start()),
      add('stop', 0, 0, () => this.stop()),
      add('key_down', 1, 1, args => this.input.isDown(asString(args[0], 'key'))),
      add('mouse_position', 0, 0, () => this.map({ x: this.input.mouse.x, y: this.input.mouse.y })),
      add('clear', 1, 1, args => this.renderer.clear(asString(args[0], 'color'))),
      add('rect', 5, 5, args => this.renderer.rect(...args.map((value, index) => index === 4 ? asString(value, 'color') : asNumber(value, 'rectangle argument')))),
      add('circle', 4, 4, args => this.renderer.circle(asNumber(args[0], 'x'), asNumber(args[1], 'y'), asNumber(args[2], 'radius'), asString(args[3], 'color'))),
      add('text', 4, 6, args => this.renderer.text(asString(args[0], 'text'), asNumber(args[1], 'x'), asNumber(args[2], 'y'), asNumber(args[3], 'size'), args.length > 4 ? asString(args[4], 'color') : '#ffffff', args.length > 5 ? asString(args[5], 'alignment') : 'left')),
      add('load_image', 1, 1, args => this.assets.loadImage(asString(args[0], 'image source'))),
      add('draw_image', 5, 5, args => this.renderer.image(args[0], asNumber(args[1], 'x'), asNumber(args[2], 'y'), asNumber(args[3], 'width'), asNumber(args[4], 'height'))),
      add('camera', 2, 2, args => this.renderer.setCamera(asNumber(args[0], 'camera x'), asNumber(args[1], 'camera y'))),
      add('intersects', 8, 8, args => aabb(...args.map(value => asNumber(value, 'collision argument')))),
      add('play_tone', 0, 3, args => this.assets.playTone(args[0] ?? 440, args[1] ?? 0.08, args[2] ?? 0.08)),
      add('size', 0, 0, () => this.map({ width: this.renderer.width, height: this.renderer.height }))
    ]);
    interpreter.registerModule('game', this.map(functions));
    return this;
  }

  map(values) {
    return { kind: 'map', data: Object.assign(Object.create(null), values) };
  }

  create(title, width, height) {
    asString(title, 'game title');
    asNumber(width, 'game width');
    asNumber(height, 'game height');
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 160 || height < 120 || width > 4096 || height > 4096) {
      throw new RangeError('Game size must be integer dimensions within 160..4096 by 120..4096');
    }
    if (this.document) this.document.title = title;
    const canvas = this.renderer.create(title, width, height);
    this.input.attach(canvas, this.eventTarget);
    return this.map({ width, height });
  }

  setCallback(name, callback, interpreter) {
    if (!isCallable(interpreter, callback)) throw new TypeError(`game.on_${name} expects a named OzvyxScript function`);
    this.callbacks[name] = callback;
    return null;
  }

  setInputCallback(name, callback, interpreter) {
    if (!isCallable(interpreter, callback)) throw new TypeError(`game.${name} expects a named OzvyxScript function`);
    this.input.handlers[name] = callback;
    return null;
  }

  addScene(args, interpreter) {
    const name = asString(args[0], 'scene name');
    if (!isCallable(interpreter, args[1]) || !isCallable(interpreter, args[2])) {
      throw new TypeError('game.add_scene expects named update and draw functions');
    }
    if (this.scenes.has(name)) throw new Error(`Scene already exists: ${name}`);
    this.scenes.set(name, { update: args[1], draw: args[2] });
    return null;
  }

  switchScene(value) {
    const name = asString(value, 'scene name');
    if (!this.scenes.has(name)) throw new Error(`Scene not found: ${name}`);
    this.activeScene = name;
    return null;
  }

  invoke(callback, args) {
    if (!callback || !this.interpreter) return null;
    try {
      return this.interpreter.callValue(callback, args);
    } catch (error) {
      this.lastError = error;
      this.stop();
      this.onError(error);
      return null;
    }
  }

  start() {
    if (!this.renderer.canvas) throw new Error('Call game.create() before game.start()');
    if (typeof this.raf !== 'function') throw new Error('requestAnimationFrame is not available in this host');
    if (this.running) return null;
    this.running = true;
    this.lastTimestamp = null;
    this.frameHandle = this.raf(this.frame);
    return null;
  }

  stop() {
    this.running = false;
    if (this.frameHandle !== null && typeof this.caf === 'function') this.caf(this.frameHandle);
    this.frameHandle = null;
    return null;
  }

  tick(timestamp) {
    if (!this.running) return;
    const delta = this.lastTimestamp === null ? 0 : Math.min(Math.max((timestamp - this.lastTimestamp) / 1000, 0), 0.1);
    this.lastTimestamp = timestamp;
    this.invoke(this.callbacks.update, [delta]);
    if (!this.running) return;
    const scene = this.activeScene === null ? null : this.scenes.get(this.activeScene);
    if (scene) this.invoke(scene.update, [delta]);
    if (!this.running) return;

    this.renderer.beginFrame();
    this.invoke(this.callbacks.draw, []);
    if (!this.running) return;
    if (scene) this.invoke(scene.draw, []);
    if (!this.running) return;
    this.frameHandle = this.raf(this.frame);
  }

  dispose() {
    this.stop();
    this.input.detach();
    this.assets.dispose();
    this.scenes.clear();
    this.callbacks.update = null;
    this.callbacks.draw = null;
    this.interpreter = null;
  }
}
