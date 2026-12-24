export class AssetManager {
  constructor(options = {}) {
    this.ImageCtor = options.ImageCtor ?? globalThis.Image;
    this.AudioContextCtor = options.AudioContextCtor ?? globalThis.AudioContext ?? globalThis.webkitAudioContext;
    this.images = new Map();
    this.audioContext = null;
  }

  loadImage(source) {
    if (typeof source !== 'string' || source.length === 0) throw new TypeError('Image source must be a non-empty string');
    if (this.images.has(source)) return this.images.get(source);
    if (typeof this.ImageCtor !== 'function') throw new Error('Image loading is unavailable in this host');
    const asset = { kind: 'ozvyx-game-image', source, element: new this.ImageCtor(), loaded: false, error: null };
    asset.element.onload = () => { asset.loaded = true; };
    asset.element.onerror = () => { asset.error = new Error(`Unable to load image: ${source}`); };
    asset.element.src = source;
    this.images.set(source, asset);
    return asset;
  }

  playTone(frequency = 440, duration = 0.08, volume = 0.08) {
    if (typeof this.AudioContextCtor !== 'function') throw new Error('Web Audio API is unavailable');
    if (!Number.isFinite(frequency) || frequency <= 0 || frequency > 20000) throw new RangeError('Frequency must be between 0 and 20000 Hz');
    if (!Number.isFinite(duration) || duration <= 0 || duration > 10) throw new RangeError('Duration must be between 0 and 10 seconds');
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) throw new RangeError('Volume must be between 0 and 1');
    this.audioContext ??= new this.AudioContextCtor();
    const context = this.audioContext;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  }

  dispose() {
    this.images.clear();
    if (this.audioContext && this.audioContext.state !== 'closed') this.audioContext.close();
    this.audioContext = null;
  }
}
