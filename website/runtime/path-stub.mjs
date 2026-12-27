const path = {
  join(...parts) { return parts.filter(value => value !== undefined && value !== null && value !== '').join('/').replace(/\/+/g, '/'); },
  resolve(...parts) { const joined = path.join(...parts); return joined.startsWith('/') ? joined : `/${joined}`; },
  dirname(value) { const text = String(value); const index = text.lastIndexOf('/'); return index <= 0 ? '/' : text.slice(0, index); },
  basename(value) { const text = String(value); const index = text.lastIndexOf('/'); return index < 0 ? text : text.slice(index + 1); },
  extname(value) { const base = path.basename(value); const index = base.lastIndexOf('.'); return index < 0 ? '' : base.slice(index); },
  normalize(value) { return String(value).replace(/\/+/g, '/'); },
  isAbsolute(value) { return String(value).startsWith('/'); },
  sep: '/'
};
export default path;
export const join = (...args) => path.join(...args);
export const resolve = (...args) => path.resolve(...args);
export const dirname = (...args) => path.dirname(...args);
export const basename = (...args) => path.basename(...args);
export const extname = (...args) => path.extname(...args);
