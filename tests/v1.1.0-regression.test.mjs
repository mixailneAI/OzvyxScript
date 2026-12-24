import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Interpreter } from '../compiler/interpreter.mjs';
import { OzvyxError } from '../compiler/errors.mjs';
import { OzvyxGameHost } from '../libraries/ozvyx-game/runtime/host.mjs';
import { hostBuiltin } from '../compiler/callables.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'dist', 'cli.js');
let assertions = 0;
function equal(actual, expected, message) { assert.equal(actual, expected, message); assertions++; }
function ok(value, message) { assert.ok(value, message); assertions++; }
function throws(fn, predicate, message) { assert.throws(fn, predicate, message); assertions++; }
function execute(source, options = {}) {
  const interpreter = new Interpreter({ file: options.file ?? '<v1.1-test>', basePath: options.basePath ?? root, ...options });
  if (options.setup) options.setup(interpreter);
  return { result: interpreter.run(source), interpreter };
}
function cliRun(source, args = [], input = '') {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ozvyxscript-'));
  const file = path.join(directory, 'app.ozvx');
  fs.writeFileSync(file, source, 'utf8');
  try {
    return spawnSync(process.execPath, [cli, 'run', file, ...(args.length ? ['--', ...args] : [])], {
      cwd: root, input, encoding: 'utf8', timeout: 15000
    });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

// A line reader must preserve unread bytes, long lines, UTF-8 split across the
// 4096-byte read boundary, trailing spaces and multiple calls.
{
  const firstLine = `${'x'.repeat(4095)}😀 `;
  const result = cliRun('print(len(input("", true)))\nprint(input())', [], `${firstLine}\r\nsecond line\r\n`);
  equal(result.status, 0, 'input() accepts multiple lines in one stdin stream');
  equal(result.stdout, '4097\nsecond line\n', 'input() preserves long UTF-8 lines when whitespace preservation is requested');
}
{
  const result = cliRun('print(input())\nprint(input())', [], 'last line without newline');
  equal(result.status, 0, 'input() handles EOF after a final unterminated line');
  equal(result.stdout, 'last line without newline\n\n', 'input() returns the final line then an empty string at EOF');
}
{
  const result = cliRun('print(input("", true))\nprint(input("", true))\nprint(input("", true))', [], 'first\rsecond\nthird\r\n');
  equal(result.status, 0, 'input() accepts lone CR, LF and CRLF line separators');
  equal(result.stdout, 'first\nsecond\nthird\n', 'input() preserves all supported line endings across calls');
}
{
  const result = cliRun('print(len(input("", true)))', [], 'z'.repeat(150000) + '\n');
  equal(result.status, 0, 'input() grows its buffer for lines spanning many read chunks');
  equal(result.stdout, '150000\n', 'input() returns the entire long line without quadratic concatenation');
}

// Default numeric conversions preserve their 1.0 prefix-parsing behavior.
// A second `strict` flag provides full-string validation without a breaking change.
{
  const { result } = execute('int(" 42 ") + int(-1.9) + float("1.25e2")');
  equal(result, 166, 'legacy conversions retain whitespace and exponent handling');
  const { result: legacyPrefixes } = execute('int("12px") + int("1e3") + float("2.5ms") + float("1,5")');
  equal(legacyPrefixes, 16.5, 'legacy prefix parsing remains source-compatible');
  const { result: strictValues } = execute('int(" +0042 ", true) + float("1.25e2", true)');
  equal(strictValues, 167, 'strict conversions accept complete decimal and exponent forms');
}
for (const source of [
  'int("12px", true)',
  'int("1e3", true)',
  'float("2.5ms", true)',
  'float("1,5", true)',
  'float("Infinity", true)',
  'int("9999999999999999", true)'
]) {
  throws(() => execute(source), error => error instanceof OzvyxError, `strict numeric conversion rejects ${source}`);
}

// list.range detects loss of numeric progress and applies a bounded result size.
throws(
  () => execute('import list\nlist.range(9007199254740992, 9007199254741000, 0.1)'),
  error => error instanceof OzvyxError && error.message.includes('не изменяет текущее значение'),
  'list.range rejects a step that cannot change the current Number value'
);
throws(
  () => execute('import list\nlist.range(0, 1000001)'),
  error => error instanceof OzvyxError && error.message.includes('1000000'),
  'list.range prevents unbounded result allocation'
);
{
  const { result } = execute('import list\nlen(list.range(5, 0, -2))');
  equal(result, 3, 'negative range steps remain inclusive-exclusive and terminate');
}

// JSON cycle detection distinguishes a back-edge from a repeated shared child.
throws(
  () => execute('import json\nlet items = []\nitems.push(items)\njson.stringify(items)'),
  error => error instanceof OzvyxError && error.message.includes('циклическую структуру'),
  'json.stringify reports a cyclic List as a language error'
);
throws(
  () => execute('import json\nlet data = {}\ndata.self = data\njson.stringify(data)'),
  error => error instanceof OzvyxError && error.message.includes('циклическую структуру'),
  'json.stringify reports a cyclic Map as a language error'
);
{
  const { result } = execute('import json\nlet child = [1]\njson.stringify([child, child])');
  equal(result, '[[1],[1]]', 'json.stringify permits repeated references that are not cycles');
  const { result: deep } = execute('import json\nlet nested = []\nrepeat 1200 { nested = [nested] }\njson.stringify(nested)');
  ok(deep.length > 1200, 'json.stringify traverses deeply nested Lists without recursive traversal');
}

// Time tokens are global, local-time based, and invalid formats are diagnosed.
{
  const timestamp = Date.UTC(2024, 0, 2, 3, 4, 5);
  const date = new Date(timestamp);
  const pad = value => String(value).padStart(2, '0');
  const expected = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  const { result } = execute(`import time\ntime.format(${timestamp}, "YYYY-MM-DD YYYY/MM/DD HH:mm:ss [local time]")`);
  equal(result, `${expected} local time`, 'time.format replaces repeated tokens and supports bracketed local-time literals');
}
throws(
  () => execute('import time\ntime.format("not a date", "YYYY-MM-DD")'),
  error => error instanceof OzvyxError && error.message.includes('некорректную дату'),
  'time.format rejects invalid date values'
);
throws(
  () => execute('import time\ntime.format(0, "YYY-MM-DD")'),
  error => error instanceof OzvyxError && error.message.includes('Неизвестный токен'),
  'time.format rejects unsupported repeated token sequences'
);
throws(
  () => execute('import time\ntime.format(0, "today YYYY")'),
  error => error instanceof OzvyxError && error.message.includes('Неизвестный токен'),
  'time.format requires unknown alphabetic text to be enclosed in brackets'
);

// read_lines normalizes LF, CRLF and lone CR without adding a fake line to an
// empty file. Existing LF behavior for a terminal newline is retained.
{
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ozvyx-io-'));
  const mixed = path.join(directory, 'mixed.txt');
  const empty = path.join(directory, 'empty.txt');
  fs.writeFileSync(mixed, 'alpha\r\nbeta\rgamma\n', 'utf8');
  fs.writeFileSync(empty, '', 'utf8');
  const unicode = path.join(directory, 'unicode.txt');
  const malformed = path.join(directory, 'malformed.txt');
  fs.writeFileSync(unicode, 'Привет, Ozvyx 😀', 'utf8');
  fs.writeFileSync(malformed, Buffer.from([0x66, 0x80, 0x6f]));
  try {
    const { result } = execute('import io\nio.read_lines(mixed_file)', {
      setup(interpreter) { interpreter.setVariable('mixed_file', mixed); }
    });
    equal(JSON.stringify(result.items), JSON.stringify(['alpha', 'beta', 'gamma', '']), 'read_lines normalizes line endings and preserves legacy trailing-empty behavior');
    const { result: normalized } = execute('import io\nio.read_lines(mixed_file, true)', {
      setup(interpreter) { interpreter.setVariable('mixed_file', mixed); }
    });
    equal(JSON.stringify(normalized.items), JSON.stringify(['alpha', 'beta', 'gamma']), 'read_lines can remove the terminal empty item explicitly');
    const { result: emptyLines } = execute('import io\nio.read_lines(empty_file)', {
      setup(interpreter) { interpreter.setVariable('empty_file', empty); }
    });
    equal(JSON.stringify(emptyLines.items), JSON.stringify(['']), 'empty-file legacy result remains compatible');
    const { result: emptyNormalized } = execute('import io\nio.read_lines(empty_file, true)', {
      setup(interpreter) { interpreter.setVariable('empty_file', empty); }
    });
    equal(emptyNormalized.items.length, 0, 'read_lines returns an empty List in normalized mode');
    const { result: unicodeText } = execute('import io\nio.read_file(unicode_file)', {
      setup(interpreter) { interpreter.setVariable('unicode_file', unicode); }
    });
    equal(unicodeText, 'Привет, Ozvyx 😀', 'file I/O reads UTF-8 text including supplementary Unicode characters');
    const { result: malformedText } = execute('import io\nio.read_file(malformed_file)', {
      setup(interpreter) { interpreter.setVariable('malformed_file', malformed); }
    });
    equal(malformedText, 'f\ufffdo', 'Node UTF-8 decoding replaces malformed byte sequences without crashing the runtime');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

// Empty Record declarations and literals now share one grammar rule.
{
  const { result, interpreter } = execute('record Empty {}\nlet value = Empty {}\nvalue');
  equal(result.kind, 'record', 'empty Record literal creates a record value');
  equal(Object.keys(interpreter.getVariable('value').fields).length, 0, 'empty Record literal has no fields');
}
{
  const { result } = execute('let enabled = true\nif enabled {}\n42');
  equal(result, 42, 'an empty if block after an identifier condition is not parsed as a Record literal');
  const { result: switchResult } = execute('let selected = 1\nswitch selected {}\n42');
  equal(switchResult, 42, 'an empty switch body after an identifier expression remains valid');
  const { result: untilResult } = execute('let finished = true\nuntil finished {}\n42');
  equal(untilResult, 42, 'an empty until block after an identifier condition remains valid');
  const { result: grouped } = execute('record Empty {}\nif (Empty {}) {}\n42');
  equal(grouped, 42, 'parentheses disambiguate an empty Record literal used as a condition');
}

// The path module follows the host platform's path conventions.
{
  const { result } = execute(`import path\nlet file = path.join("data", "users", "users.json")\npath.basename(file) + "|" + path.dirname(file) + "|" + path.extname(file) + "|" + str(path.is_absolute(path.resolve(file)))`);
  const filename = path.join('data', 'users', 'users.json');
  equal(result, `${path.basename(filename)}|${path.dirname(filename)}|${path.extname(filename)}|true`, 'path module delegates to native platform semantics');
  const { result: relative } = execute('import path\npath.relative("/a/b", "/a/c/file.txt")');
  equal(relative, path.relative('/a/b', '/a/c/file.txt'), 'path.relative is platform-native');
  const { result: emptyJoin } = execute('import path\npath.join()');
  equal(emptyJoin, path.join(), 'path.join() matches the zero-argument Node.js contract');
}
throws(
  () => execute('import path\npath.join("safe", 12)'),
  error => error instanceof OzvyxError && error.message.includes('строковые аргументы'),
  'path functions validate argument types'
);

// CLI argument forwarding is explicit after `--` and is exposed by env.args.
{
  const result = cliRun('import env\nprint(env.args)\nprint(env.arg(1, "missing"))', ['alpha', 'two words']);
  equal(result.status, 0, 'CLI accepts arguments after --');
  equal(result.stdout, '["alpha", "two words"]\ntwo words\n', 'env.args and env.arg expose CLI arguments');
}
{
  const result = spawnSync(process.execPath, [cli, '--version'], { cwd: root, encoding: 'utf8' });
  equal(result.status, 0, 'CLI --version remains available');
  equal(result.stdout.trim(), '1.1.0', 'CLI reports the candidate package version');
}

// Runtime diagnostics now include the original source excerpt and a caret.
{
  let error;
  try { execute('let answer = 1\nprint(missing)', { file: 'diagnostic.ozvx' }); } catch (caught) { error = caught; }
  ok(error instanceof OzvyxError, 'runtime undefined-name error remains an OzvyxError');
  ok(error.format().includes('2 | print(missing)'), 'diagnostic includes the source line');
  ok(error.format().includes('^'), 'diagnostic includes a caret marker');
}


// Host extension modules stay behind the Interpreter API and preserve callable arity.
{
  const interpreter = new Interpreter();
  interpreter.registerModule('host', {
    kind: 'map',
    data: Object.assign(Object.create(null), { add: hostBuiltin('host.add', args => args[0] + args[1], 2, 2) })
  });
  equal(interpreter.run('import host\nhost.add(20, 22)'), 42, 'registered host module functions execute through the interpreter');
  throws(() => interpreter.run('host.add(20)'), error => error instanceof OzvyxError && error.message.includes('ожидает 2'), 'host builtin arity is checked before invocation');
  throws(() => interpreter.registerModule('math', { kind: 'map', data: {} }), error => error instanceof TypeError, 'host modules cannot replace standard library modules');
}

// Call-depth protection converts recursive runaway into a language diagnostic.
throws(
  () => execute('fn recurse(n) { return recurse(n + 1) }\nrecurse(0)', { maxCallDepth: 32 }),
  error => error instanceof OzvyxError && error.message.includes('максимальная глубина вызовов'),
  'recursive functions stop at the configured interpreter call-depth limit'
);
throws(
  () => new Interpreter({ maxCallDepth: 513 }),
  error => error instanceof TypeError && error.message.includes('1 to 512'),
  'call-depth configuration rejects values above the tested safe upper bound'
);
throws(
  () => execute('fn recurse(n) { return recurse(n + 1) }\nrecurse(0)', { maxCallDepth: 512 }),
  error => error instanceof OzvyxError && error.message.includes('максимальная глубина вызовов'),
  'the maximum supported call-depth value still fails as a language error before the host stack limit'
);

class FakeContext {
  constructor() { this.operations = []; }
  setTransform(...args) { this.operations.push(['setTransform', ...args]); }
  translate(...args) { this.operations.push(['translate', ...args]); }
  fillRect(...args) { this.operations.push(['fillRect', ...args]); }
  beginPath() { this.operations.push(['beginPath']); }
  arc(...args) { this.operations.push(['arc', ...args]); }
  fill() { this.operations.push(['fill']); }
  fillText(...args) { this.operations.push(['fillText', ...args]); }
  drawImage(...args) { this.operations.push(['drawImage', ...args]); }
  save() { this.operations.push(['save']); }
  restore() { this.operations.push(['restore']); }
}
class FakeElement {
  constructor() {
    this.style = {};
    this.listeners = new Map();
    this.attributes = {};
    this.context = new FakeContext();
    this.width = 300;
    this.height = 150;
  }
  setAttribute(name, value) { this.attributes[name] = value; }
  getContext() { return this.context; }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  removeEventListener(name) { this.listeners.delete(name); }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
  remove() { this.removed = true; }
  fire(name, event) { this.listeners.get(name)?.(event); }
}
class FakeDocument {
  constructor() {
    this.title = '';
    this.listeners = new Map();
    this.children = [];
    this.body = { appendChild: element => this.children.push(element) };
    this.defaultView = { listeners: new Map(), addEventListener(name, cb) { this.listeners.set(name, cb); }, removeEventListener(name) { this.listeners.delete(name); } };
  }
  createElement() { return new FakeElement(); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  removeEventListener(name) { this.listeners.delete(name); }
  fire(name, event) { this.listeners.get(name)?.(event); }
}

// A real Interpreter callback is executed by the separate JS Canvas host.
{
  const document = new FakeDocument();
  const pendingFrames = new Map();
  let nextFrame = 1;
  const errors = [];
  const host = new OzvyxGameHost({
    document,
    eventTarget: document,
    requestAnimationFrame(callback) { const id = nextFrame++; pendingFrames.set(id, callback); return id; },
    cancelAnimationFrame(id) { pendingFrames.delete(id); },
    onError(error) { errors.push(error); }
  });
  const interpreter = new Interpreter({ file: 'game-test.ozvx' });
  host.install(interpreter);
  interpreter.run(`
import game
let updates = 0
let elapsed = 0
let scene_updates = 0
let last_key = ""
fn update(delta) { updates += 1; elapsed += delta }
fn draw() { game.clear("#123456"); game.rect(10, 10, 20, 20, "#ffffff"); game.text("test", 10, 50, 16, "#ffffff") }
fn scene_update(delta) { scene_updates += 1 }
fn scene_draw() { game.circle(50, 50, 5, "#ff0000") }
fn key_pressed(key) { last_key = key }
game.create("Host integration", 320, 240)
game.add_scene("test", scene_update, scene_draw)
game.switch_scene("test")
game.on_update(update)
game.on_draw(draw)
game.on_key_down(key_pressed)
game.start()
`);
  equal(document.title, 'Host integration', 'game.create configures the browser document title');
  equal(document.children.length, 1, 'game.create mounts a real Canvas element');
  const canvas = document.children[0];
  document.fire('keydown', { key: 'ArrowLeft', repeat: false });
  equal(interpreter.getVariable('last_key'), 'ArrowLeft', 'keyboard events call OzvyxScript callbacks');
  ok(host.input.isDown('ArrowLeft'), 'keyboard state is queryable during gameplay');
  const frame = pendingFrames.entries().next().value;
  pendingFrames.delete(frame[0]);
  frame[1](1000);
  const next = pendingFrames.entries().next().value;
  pendingFrames.delete(next[0]);
  next[1](1016);
  equal(interpreter.getVariable('updates'), 2, 'the host calls the Ozvyx update function once per frame');
  equal(interpreter.getVariable('scene_updates'), 2, 'active scene update callbacks run');
  ok(Math.abs(interpreter.getVariable('elapsed') - 0.016) < 0.000001, 'delta time is passed in seconds');
  ok(canvas.context.operations.some(operation => operation[0] === 'fillRect'), 'Canvas renderer draws the game scene');
  equal(errors.length, 0, 'game loop and input callbacks complete without host errors');
  host.dispose();
  equal(pendingFrames.size, 0, 'dispose cancels the animation frame');
  equal(document.listeners.size, 0, 'dispose removes document input listeners');
}

// Execute the complete Breakout source through the interpreter and real host
// adapter (with deterministic browser primitives) rather than only parsing it.
{
  const document = new FakeDocument();
  const pendingFrames = new Map();
  let nextFrame = 1;
  const errors = [];
  const host = new OzvyxGameHost({
    document,
    eventTarget: document,
    requestAnimationFrame(callback) { const id = nextFrame++; pendingFrames.set(id, callback); return id; },
    cancelAnimationFrame(id) { pendingFrames.delete(id); },
    onError(error) { errors.push(error); }
  });
  const interpreter = new Interpreter({ file: 'examples/games/breakout/main.ozvx', basePath: root });
  host.install(interpreter);
  const source = fs.readFileSync(path.join(root, 'examples/games/breakout/main.ozvx'), 'utf8');
  interpreter.run(source);
  equal(host.activeScene, 'menu', 'Breakout starts in its title scene');
  equal(document.children.length, 1, 'Breakout creates its browser Canvas');

  function nextTick(timestamp) {
    const pending = pendingFrames.entries().next().value;
    assert.ok(pending, 'game loop scheduled the next animation frame');
    pendingFrames.delete(pending[0]);
    pending[1](timestamp);
    assertions++;
  }
  nextTick(1000);
  ok(document.children[0].context.operations.some(operation => operation[0] === 'fillText' && operation[1] === 'OZVYX BREAKOUT'), 'title scene draws its branded title');
  document.fire('keydown', { key: ' ', repeat: false });
  equal(host.activeScene, 'play', 'Space switches Breakout into the play scene');
  document.fire('keydown', { key: 'Escape', repeat: false });
  equal(host.activeScene, 'menu', 'Escape returns Breakout to the title scene');
  document.fire('keydown', { key: 'Enter', repeat: false });
  equal(host.activeScene, 'play', 'Enter also switches Breakout into the play scene');
  equal(interpreter.getVariable('bricks').items.length, 40, 'Breakout initializes all 40 bricks in OzvyxScript');
  nextTick(1016);
  ok(document.children[0].context.operations.some(operation => operation[0] === 'arc'), 'Breakout draws the ball through the Canvas renderer');
  equal(errors.length, 0, 'the complete Breakout game runs without runtime errors');
  host.dispose();
}

console.log(`PASS  OzvyxScript 1.1.0 regression tests (${assertions} assertions)`);
