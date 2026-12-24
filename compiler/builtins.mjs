import fs from 'fs';
import { OzvyxError } from './errors.mjs';
import { builtin } from './callables.mjs';

export function createBuiltins(interpreter) {
  const env = interpreter.globalEnv;

  env.define('print', builtin('print', (args, interp) => {
    console.log(args.map(a => interp.toString(a)).join(' '));
    return null;
  }));

  env.define('len', builtin('len', (args, interp) => {
    const val = args[0];
    if (typeof val === 'string') return Array.from(val).length;
    if (val && val.kind === 'list') return val.items.length;
    if (val && val.kind === 'map') return Object.keys(val.data).length;
    throw new OzvyxError(`len не применим к типу ${interp.typeName(val)}`);
  }));

  env.define('type', builtin('type', (args, interp) => {
    return interp.typeName(args[0]);
  }));

  env.define('str', builtin('str', (args, interp) => {
    return interp.toString(args[0]);
  }));

  env.define('int', builtin('int', (args, interp) => {
    const val = args[0];
    const strict = args.length > 1 ? args[1] : false;
    if (typeof strict !== 'boolean') throw new OzvyxError('Второй аргумент int должен быть логическим значением strict');
    if (typeof val === 'number') return Math.trunc(val);
    if (typeof val === 'string') {
      if (!strict) {
        const legacy = parseInt(val, 10);
        if (Number.isNaN(legacy)) throw new OzvyxError(`Невозможно преобразовать "${val}" в число`);
        return legacy;
      }
      const text = val.trim();
      if (!/^[+-]?\d+$/.test(text)) {
        throw new OzvyxError(`Невозможно строго преобразовать "${val}" в целое число`);
      }
      const n = Number(text);
      if (!Number.isSafeInteger(n)) throw new OzvyxError(`Строгое преобразование "${val}" в целое число выходит за безопасный диапазон JavaScript Number`);
      return n;
    }
    if (typeof val === 'boolean') return val ? 1 : 0;
    throw new OzvyxError(`Невозможно преобразовать ${interp.typeName(val)} в число`);
  }));

  env.define('float', builtin('float', (args, interp) => {
    const val = args[0];
    const strict = args.length > 1 ? args[1] : false;
    if (typeof strict !== 'boolean') throw new OzvyxError('Второй аргумент float должен быть логическим значением strict');
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      if (!strict) {
        const legacy = parseFloat(val);
        if (Number.isNaN(legacy)) throw new OzvyxError(`Невозможно преобразовать "${val}" в число`);
        return legacy;
      }
      const text = val.trim();
      const decimal = /^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:[eE][+-]?\d+)?$/;
      if (!decimal.test(text)) throw new OzvyxError(`Невозможно строго преобразовать "${val}" в число`);
      const n = Number(text);
      if (!Number.isFinite(n)) throw new OzvyxError(`Невозможно строго преобразовать "${val}" в конечное число`);
      return n;
    }
    if (typeof val === 'boolean') return val ? 1.0 : 0.0;
    throw new OzvyxError(`Невозможно преобразовать ${interp.typeName(val)} в число`);
  }));

  env.define('bool', builtin('bool', (args, interp) => {
    return interp.isTruthy(args[0]);
  }));

  env.define('is_int', builtin('is_int', (args) => {
    return typeof args[0] === 'number' && Number.isInteger(args[0]);
  }));

  env.define('is_float', builtin('is_float', (args) => {
    return typeof args[0] === 'number' && !Number.isInteger(args[0]);
  }));

  env.define('is_text', builtin('is_text', (args) => {
    return typeof args[0] === 'string';
  }));

  env.define('is_bool', builtin('is_bool', (args) => {
    return typeof args[0] === 'boolean';
  }));

  env.define('is_null', builtin('is_null', (args) => {
    return args[0] === null;
  }));

  env.define('is_list', builtin('is_list', (args) => {
    return Boolean(args[0] && args[0].kind === 'list');
  }));

  env.define('is_map', builtin('is_map', (args) => {
    return Boolean(args[0] && args[0].kind === 'map');
  }));

  // Synchronous line reader with carry-over storage. A read may contain
  // several lines or split a UTF-8 character across chunks; delimiters are
  // located at the byte level and decoding happens only after a full line.
  let inputBuffer = Buffer.alloc(4096);
  let inputStart = 0;
  let inputEnd = 0;
  let inputEof = false;
  function appendInput(chunk, length) {
    const pending = inputEnd - inputStart;
    if (inputBuffer.length - inputEnd < length) {
      if (inputStart > 0 && inputBuffer.length - pending >= length) {
        inputBuffer.copy(inputBuffer, 0, inputStart, inputEnd);
        inputStart = 0;
        inputEnd = pending;
      } else {
        const capacity = Math.max(inputBuffer.length * 2, pending + length);
        const expanded = Buffer.allocUnsafe(capacity);
        inputBuffer.copy(expanded, 0, inputStart, inputEnd);
        inputBuffer = expanded;
        inputStart = 0;
        inputEnd = pending;
      }
    }
    chunk.copy(inputBuffer, inputEnd, 0, length);
    inputEnd += length;
  }

  function readInputLine() {
    while (true) {
      let delimiter = -1;
      let delimiterLength = 0;
      for (let index = inputStart; index < inputEnd; index++) {
        const byte = inputBuffer[index];
        if (byte === 0x0a) {
          delimiter = index;
          delimiterLength = 1;
          break;
        }
        if (byte === 0x0d) {
          if (index + 1 === inputEnd && !inputEof) break;
          delimiter = index;
          delimiterLength = inputBuffer[index + 1] === 0x0a ? 2 : 1;
          break;
        }
      }
      if (delimiter !== -1) {
        const line = inputBuffer.toString('utf8', inputStart, delimiter);
        inputStart = delimiter + delimiterLength;
        if (inputStart === inputEnd) inputStart = inputEnd = 0;
        return line;
      }
      if (inputEof) {
        if (inputStart === inputEnd) return '';
        const finalLine = inputBuffer.toString('utf8', inputStart, inputEnd);
        inputStart = inputEnd = 0;
        return finalLine;
      }
      const chunk = Buffer.allocUnsafe(4096);
      const bytesRead = fs.readSync(0, chunk, 0, chunk.length, null);
      if (bytesRead === 0) {
        inputEof = true;
      } else {
        appendInput(chunk, bytesRead);
      }
    }
  }

  env.define('input', builtin('input', (args, interp) => {
    const prompt = args.length > 0 ? interp.toString(args[0]) : '';
    const preserveWhitespace = args.length > 1 ? args[1] : false;
    if (typeof preserveWhitespace !== 'boolean') throw new OzvyxError('Второй аргумент input должен быть логическим');
    process.stdout.write(prompt);
    const line = readInputLine();
    return preserveWhitespace ? line : line.trimEnd();
  }));

  env.define('error', builtin('error', (args, interp) => {
    throw new OzvyxError(interp.toString(args[0]));
  }));

  env.define('assert', builtin('assert', (args, interp) => {
    const cond = args[0];
    const msg = args.length > 1 ? interp.toString(args[1]) : 'Утверждение не выполнено';
    if (!interp.isTruthy(cond)) {
      throw new OzvyxError(`Утверждение не выполнено: ${msg}`);
    }
    return null;
  }));

  env.define('some', builtin('some', (args) => {
    return { kind: 'some', value: args[0] };
  }));

  env.define('ok', builtin('ok', (args) => {
    return { kind: 'ok', value: args[0] };
  }));

  env.define('fail', builtin('fail', (args) => {
    return { kind: 'fail', error: args[0] };
  }));
}
