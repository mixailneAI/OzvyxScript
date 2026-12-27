/* Browser-only compatibility layer. The Node.js compiler and CLI are not modified. */
if (typeof globalThis.process === 'undefined') {
  globalThis.process = {
    cwd: () => '/',
    env: Object.create(null),
    platform: 'browser',
    versions: Object.freeze({}),
    argv: Object.freeze([])
  };
}
if (typeof globalThis.Buffer === 'undefined') {
  class BrowserBuffer extends Uint8Array {
    static from(value) {
      if (value instanceof ArrayBuffer) return new BrowserBuffer(value);
      if (ArrayBuffer.isView(value)) return new BrowserBuffer(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
      return new BrowserBuffer(new TextEncoder().encode(String(value)));
    }
    static alloc(length) { return new BrowserBuffer(length); }
    static allocUnsafe(length) { return new BrowserBuffer(length); }
    copy(target, targetStart = 0, sourceStart = 0, sourceEnd = this.length) {
      const bytes = this.subarray(sourceStart, sourceEnd);
      target.set(bytes, targetStart);
      return bytes.length;
    }
    toString(encoding = 'utf-8', start = 0, end = this.length) {
      return new TextDecoder(encoding === 'utf8' ? 'utf-8' : encoding).decode(this.subarray(start, end));
    }
  }
  globalThis.Buffer = BrowserBuffer;
}
