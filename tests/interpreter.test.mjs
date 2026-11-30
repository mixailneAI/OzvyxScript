import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { Lexer } from '../compiler/lexer.mjs';
import { Parser } from '../compiler/parser.mjs';
import { Interpreter } from '../compiler/interpreter.mjs';
import { OzvyxError } from '../compiler/errors.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function execute(source, file = '<unit-test>', basePath = projectRoot) {
  const lexer = new Lexer(source, file);
  const parser = new Parser(lexer.tokenize(), file);
  const interpreter = new Interpreter({ file, basePath });
  return { result: interpreter.run(parser.parse()), interpreter };
}

// Invalid arity must be rejected before argument expressions can mutate state.
{
  const source = `
let sideEffectCount = 0
fn bump() {
  sideEffectCount += 1
  return 2
}
fn identity(value) {
  return value
}
identity(1, bump())
`;
  const lexer = new Lexer(source, 'arity-side-effects.ozvx');
  const parser = new Parser(lexer.tokenize(), 'arity-side-effects.ozvx');
  const interpreter = new Interpreter({ file: 'arity-side-effects.ozvx' });

  assert.throws(
    () => interpreter.run(parser.parse()),
    error => error instanceof OzvyxError &&
      error.message === 'Функция "identity" ожидает 1 аргумента(ов), но получила 2'
  );
  assert.equal(interpreter.globalEnv.get('sideEffectCount'), 0);
}

// Default expressions are evaluated in parameter order and can use earlier parameters.
{
  const { result } = execute(`
fn combine(left = 10, right = left + 5) {
  return left + right
}
combine()
`);
  assert.equal(result, 25);
}

// A required parameter after an optional one cannot be skipped with positional calls.
{
  assert.throws(
    () => execute('fn combine(left = 10, right) { return left + right }\ncombine(5)'),
    error => error instanceof OzvyxError &&
      error.message === 'Функция "combine" ожидает 2 аргумента(ов), но получила 1'
  );
}

// Choice constructors have a fixed arity just like user-defined functions.
{
  assert.throws(
    () => execute('choice Pair { Pair(Int, Int) }\nPair(1)'),
    error => error instanceof OzvyxError &&
      error.message === 'Конструктор варианта "Pair" ожидает 2 аргумента(ов), но получил 1'
  );
}

// Calling a non-function produces a language error, not a JavaScript TypeError.
{
  assert.throws(
    () => execute('let value = null\nvalue()'),
    error => error instanceof OzvyxError && error.message === 'Значение не является функцией'
  );
}

// Built-ins and standard-library functions enforce their declared arity.
{
  assert.throws(
    () => execute('len()'),
    error => error instanceof OzvyxError &&
      error.message === 'Встроенная функция "len" ожидает 1 аргумента(ов), но получила 0'
  );
  assert.throws(
    () => execute('import math\nmath.pow(2)'),
    error => error instanceof OzvyxError &&
      error.message === 'Встроенная функция "math.pow" ожидает 2 аргумента(ов), но получила 1'
  );
  assert.throws(
    () => execute('let values = []\nvalues.push()'),
    error => error instanceof OzvyxError &&
      error.message === 'Метод "push" ожидает 1 аргумента(ов), но получил 0'
  );
}

// Record and choice payload types are enforced, not merely documented.
{
  assert.throws(
    () => execute('record User { age: Int }\nlet user = User { age: "old" }'),
    error => error instanceof OzvyxError &&
      error.message === 'Поле "age" записи User должно иметь тип Int, получен Text'
  );
  assert.throws(
    () => execute('choice Shape { Circle(Float) }\nCircle("wide")'),
    error => error instanceof OzvyxError &&
      error.message === 'Аргумент 1 конструктора "Circle" должен иметь тип Float, получен Text'
  );
}

// Runtime errors preserve source locations and the language-level call stack.
{
  let capturedError;
  try {
    execute('fn outer() { inner() }\nfn inner() { print(missing) }\nouter()', 'stack.ozvx');
  } catch (error) {
    capturedError = error;
  }
  assert.ok(capturedError instanceof OzvyxError);
  assert.equal(capturedError.file, 'stack.ozvx');
  assert.equal(capturedError.line, 2);
  assert.deepEqual(capturedError.callStack, ['outer', 'inner']);
  assert.match(capturedError.format(), /Стек вызовов:[\s\S]*в outer[\s\S]*в inner/);
}

// Failed and cyclic module loads do not leave poisoned cache entries or state.
{
  const modulesDir = path.join(projectRoot, 'tests', 'modules');
  const cyclicInterpreter = new Interpreter({ file: 'cycle-root.ozvx', basePath: modulesDir });
  const cycleSource = 'import { fromA } from "./cycle-a.ozvx"';
  const cycleParser = new Parser(new Lexer(cycleSource, 'cycle-root.ozvx').tokenize(), 'cycle-root.ozvx');
  assert.throws(
    () => cyclicInterpreter.run(cycleParser.parse()),
    error => error instanceof OzvyxError && error.message.includes('циклический импорт')
  );
  assert.equal(cyclicInterpreter.moduleCache.size, 0);
  assert.equal(cyclicInterpreter.moduleLoading.size, 0);
  assert.equal(cyclicInterpreter.file, 'cycle-root.ozvx');

  const failingInterpreter = new Interpreter({ file: 'failure-root.ozvx', basePath: modulesDir });
  const failureSource = 'import { partial } from "./failing-module.ozvx"';
  const failureParser = new Parser(new Lexer(failureSource, 'failure-root.ozvx').tokenize(), 'failure-root.ozvx');
  assert.throws(() => failingInterpreter.run(failureParser.parse()), /module initialization failed/);
  assert.equal(failingInterpreter.moduleCache.size, 0);
  assert.equal(failingInterpreter.moduleLoading.size, 0);
  assert.equal(failingInterpreter.file, 'failure-root.ozvx');
}

// Control-flow statements outside their legal context fail with a language error.
{
  assert.throws(
    () => execute('return 1'),
    error => error instanceof OzvyxError && error.message === 'Оператор return можно использовать только внутри функции'
  );
  assert.throws(
    () => execute('break'),
    error => error instanceof OzvyxError && error.message === 'Оператор break можно использовать только внутри цикла или switch'
  );
}

// Assignment targets are evaluated once, and invalid l-values are rejected.
{
  const source = `
let values = [1]
let receiverCalls = 0
fn get_values() {
  receiverCalls += 1
  return values
}
get_values()[0] += 4
`;
  const { interpreter } = execute(source);
  assert.equal(interpreter.globalEnv.get('receiverCalls'), 1);
  assert.equal(interpreter.globalEnv.get('values').items[0], 5);
  assert.throws(
    () => execute('1 = 2'),
    error => error instanceof OzvyxError &&
      error.message === 'Слева от оператора присваивания должна находиться переменная, индекс или поле словаря'
  );
}

// Repeat counts and list indexes reject invalid numeric values.
{
  assert.throws(
    () => execute('repeat 1.5 { print("x") }'),
    error => error instanceof OzvyxError &&
      error.message === 'Количество повторений должно быть неотрицательным целым числом'
  );
  assert.throws(
    () => execute('let values = [1]\nvalues[1] = 2'),
    error => error instanceof OzvyxError && error.message.includes('выходит за границы списка')
  );
}

// Map keys that collide with JavaScript object prototype names remain ordinary keys.
{
  const { result } = execute('import map\nlet data = {"__proto__": 7, "toString": 8}\nmap.has(data, "constructor")');
  assert.equal(result, false);
}


// Embedding API accepts source text and allows the host to seed/read globals.
{
  const interpreter = new Interpreter({ file: 'embedded.ozvx' });
  interpreter.setVariable('hostName', 'Ozvyx');
  const result = interpreter.run('let greeting = "Hello, " + hostName\ngreeting');
  assert.equal(result, 'Hello, Ozvyx');
  assert.equal(interpreter.getVariable('greeting'), 'Hello, Ozvyx');
  assert.throws(
    () => interpreter.setVariable('not-valid!', 1),
    error => error instanceof TypeError
  );
}


// Host errors from standard-library functions become source-aware language errors.
{
  let capturedError;
  try {
    execute('import list\nfn noop(value) { return value }\nlist.map("not a list", noop)', 'bad-builtin.ozvx');
  } catch (error) {
    capturedError = error;
  }
  assert.ok(capturedError instanceof OzvyxError);
  assert.equal(capturedError.file, 'bad-builtin.ozvx');
  assert.equal(capturedError.line, 3);
  assert.match(capturedError.message, /Ошибка встроенной функции "list.map"/);
  assert.deepEqual(capturedError.callStack, ['list.map']);
}

// Choice identity is nominal: same-looking variants from different choices differ.
{
  const { result } = execute(`
choice First { FirstShared }
choice Second { SecondShared }
FirstShared == SecondShared
`);
  assert.equal(result, false);
}

// Top-level control flow inside an imported module is normalized and cleaned up.
{
  const modulesDir = path.join(projectRoot, 'tests', 'modules');
  const modulePath = path.join(modulesDir, 'invalid-return.ozvx');
  fs.writeFileSync(modulePath, 'return 1\n');
  try {
    const interpreter = new Interpreter({ file: 'root.ozvx', basePath: modulesDir });
    const parser = new Parser(new Lexer('import { value } from "./invalid-return.ozvx"').tokenize(), 'root.ozvx');
    assert.throws(
      () => interpreter.run(parser.parse()),
      error => error instanceof OzvyxError &&
        error.message === 'Оператор return можно использовать только внутри функции' &&
        error.file === './invalid-return.ozvx'
    );
    assert.equal(interpreter.moduleLoading.size, 0);
    assert.equal(interpreter.file, 'root.ozvx');
    assert.equal(interpreter.callStack.length, 0);
  } finally {
    fs.unlinkSync(modulePath);
  }
}

// Pure map helpers preserve keys that collide with JavaScript prototype names.
{
  const { result } = execute(`
import map
let original = {"__proto__": 1}
let changed = map.set(original, "constructor", 2)
let merged = map.merge(changed, {"toString": 3})
map.has(merged, "__proto__") && map.has(merged, "constructor") && map.has(merged, "toString")
`);
  assert.equal(result, true);
}


// Errors thrown inside exported functions retain the imported module as their source.
{
  const modulesDir = path.join(projectRoot, 'tests', 'modules');
  const modulePath = path.join(modulesDir, 'source-error.ozvx');
  fs.writeFileSync(modulePath, 'export fn explodeIt() {\n  return missingValue\n}\n');
  try {
    const interpreter = new Interpreter({ file: 'root.ozvx', basePath: modulesDir });
    const source = 'import { explodeIt } from "./source-error.ozvx"\nexplodeIt()';
    const parser = new Parser(new Lexer(source, 'root.ozvx').tokenize(), 'root.ozvx');
    assert.throws(
      () => interpreter.run(parser.parse()),
      error => error instanceof OzvyxError &&
        error.file === './source-error.ozvx' &&
        error.line === 2 &&
        error.callStack.includes('explodeIt')
    );
    assert.equal(interpreter.file, 'root.ozvx');
    assert.equal(interpreter.callStack.length, 0);
  } finally {
    fs.unlinkSync(modulePath);
  }
}


// Tokens preserve the opening line for multiline strings and newline tokens.
{
  const tokens = new Lexer('"first\nsecond"\nlet value = 1').tokenize();
  assert.equal(tokens[0].type, 'STRING');
  assert.equal(tokens[0].line, 1);
  assert.equal(tokens[1].type, 'NEWLINE');
  assert.equal(tokens[1].line, 2);
  assert.equal(tokens[2].type, 'LET');
  assert.equal(tokens[2].line, 3);
}


// Imported functions resolve nested file imports relative to their defining module.
{
  const modulesDir = path.join(projectRoot, 'tests', 'modules');
  const nestedDir = path.join(modulesDir, 'nested');
  fs.mkdirSync(nestedDir, { recursive: true });
  const loaderPath = path.join(nestedDir, 'loader.ozvx');
  const valuePath = path.join(nestedDir, 'nested-value.ozvx');
  fs.writeFileSync(loaderPath, 'export fn readNested() {\n  import { nestedValue } from "./nested-value.ozvx"\n  return nestedValue\n}\n');
  fs.writeFileSync(valuePath, 'export let nestedValue = 73\n');
  try {
    const interpreter = new Interpreter({ file: 'root.ozvx', basePath: modulesDir });
    const source = 'import { readNested } from "./nested/loader.ozvx"\nreadNested()';
    const parser = new Parser(new Lexer(source, 'root.ozvx').tokenize(), 'root.ozvx');
    assert.equal(interpreter.run(parser.parse()), 73);
    assert.equal(interpreter.file, 'root.ozvx');
    assert.equal(interpreter.basePath, modulesDir);
    assert.equal(interpreter.callStack.length, 0);
  } finally {
    fs.rmSync(nestedDir, { recursive: true, force: true });
  }
}

// Standard-library edge cases must terminate and must not leak undefined values.
{
  const { result, interpreter } = execute(`
import list
import math
let values = []
let popped = values.pop()
let reverseRange = list.range(5, 0, -1)
let wrongDirection = list.range(0, 5, -1)
is_list(null) == false && is_map(null) == false && popped == null && len(reverseRange) == 5 && len(wrongDirection) == 0
`);
  assert.equal(result, true);
  assert.throws(
    () => execute('import list\nlist.range(0, 5, 0)'),
    error => error instanceof OzvyxError && error.message.includes('Шаг list.range не может быть равен нулю')
  );
  assert.throws(
    () => execute('import list\nlist.min([])'),
    error => error instanceof OzvyxError && error.message.includes('list.min не принимает пустой список')
  );
  assert.throws(
    () => execute('import math\nmath.random_int(5, 1)'),
    error => error instanceof OzvyxError && error.message.includes('math.random_int ожидает целые границы')
  );
  assert.throws(
    () => execute('import time\ntime.sleep(-1)'),
    error => error instanceof OzvyxError && error.message.includes('time.sleep ожидает неотрицательное')
  );
}


// Arithmetic and ordered comparisons reject implicit JavaScript coercion.
{
  assert.throws(
    () => execute('1 - "2"'),
    error => error instanceof OzvyxError && error.message.includes('Оператор - требует числовые операнды')
  );
  assert.throws(
    () => execute('1 + {"value": 2}'),
    error => error instanceof OzvyxError && error.message.includes('Оператор + применим')
  );
  assert.throws(
    () => execute('true < false'),
    error => error instanceof OzvyxError && error.message.includes('Оператор < требует два числа или две строки')
  );
  assert.equal(execute('"alpha" < "beta"').result, true);
  assert.equal(execute('"version " + 1').result, 'version 1');
}

console.log('PASS  interpreter regression tests (68 assertions)');
