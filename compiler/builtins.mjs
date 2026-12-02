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
    if (typeof val === 'number') return Math.trunc(val);
    if (typeof val === 'string') {
      const n = parseInt(val, 10);
      if (isNaN(n)) throw new OzvyxError(`Невозможно преобразовать "${val}" в число`);
      return n;
    }
    if (typeof val === 'boolean') return val ? 1 : 0;
    throw new OzvyxError(`Невозможно преобразовать ${interp.typeName(val)} в число`);
  }));

  env.define('float', builtin('float', (args, interp) => {
    const val = args[0];
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      const n = parseFloat(val);
      if (isNaN(n)) throw new OzvyxError(`Невозможно преобразовать "${val}" в число`);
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

  env.define('input', builtin('input', (args, interp) => {
    const prompt = args.length > 0 ? interp.toString(args[0]) : '';
    process.stdout.write(prompt);
    const buf = Buffer.alloc(4096);
    const n = fs.readSync(0, buf, 0, 4096);
    return buf.toString('utf8', 0, n).trimEnd();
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
