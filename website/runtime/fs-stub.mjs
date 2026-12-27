const files = new Map();
const fs = {
  existsSync(path) { return files.has(String(path)); },
  readFileSync(path) {
    const key = String(path);
    if (!files.has(key)) {
      const error = new Error(`ENOENT: browser demo runtime cannot read '${key}'`);
      error.code = 'ENOENT';
      throw error;
    }
    return files.get(key);
  },
  writeFileSync(path, value) { files.set(String(path), String(value)); },
  appendFileSync(path, value) { const key = String(path); files.set(key, (files.get(key) || '') + String(value)); },
  readSync() { return 0; },
  mkdirSync() {},
  readdirSync() { return []; },
  statSync() { return { isFile: () => true, isDirectory: () => false }; }
};
export default fs;
export const existsSync = (...args) => fs.existsSync(...args);
export const readFileSync = (...args) => fs.readFileSync(...args);
export const writeFileSync = (...args) => fs.writeFileSync(...args);
export const appendFileSync = (...args) => fs.appendFileSync(...args);
