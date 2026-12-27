import { OzvyxError } from './errors.mjs';
import { builtin } from './callables.mjs';

export function createBuiltins(interpreter) {
  const env = interpreter.globalEnv;
  env.define('print', builtin('print', (args, interp) => {
    console.log(args.map(value => interp.toString(value)).join(' '));
    return null;
  }));
  env.define('len', builtin('len', (args, interp) => {
    const value = args[0];
    if (typeof value === 'string') return Array.from(value).length;
    if (value?.kind === 'list') return value.items.length;
    if (value?.kind === 'map') return Object.keys(value.data).length;
    throw new OzvyxError(`len не применим к типу ${interp.typeName(value)}`);
  }));
  env.define('type', builtin('type', args => interpreter.typeName(args[0])));
  env.define('str', builtin('str', args => interpreter.toString(args[0])));
  env.define('int', builtin('int', (args, interp) => {
    const value = args[0];
    const strict = args.length > 1 ? args[1] : false;
    if (typeof strict !== 'boolean') throw new OzvyxError('Второй аргумент int должен быть логическим значением strict');
    if (typeof value === 'number') return Math.trunc(value);
    if (typeof value === 'string') {
      if (!strict) {
        const result = parseInt(value, 10);
        if (Number.isNaN(result)) throw new OzvyxError(`Невозможно преобразовать "${value}" в число`);
        return result;
      }
      const text = value.trim();
      if (!/^[+-]?\d+$/.test(text)) throw new OzvyxError(`Невозможно строго преобразовать "${value}" в целое число`);
      const result = Number(text);
      if (!Number.isSafeInteger(result)) throw new OzvyxError(`Строгое преобразование "${value}" в целое число выходит за безопасный диапазон JavaScript Number`);
      return result;
    }
    if (typeof value === 'boolean') return value ? 1 : 0;
    throw new OzvyxError(`Невозможно преобразовать ${interp.typeName(value)} в число`);
  }));
  env.define('float', builtin('float', (args, interp) => {
    const value = args[0];
    const strict = args.length > 1 ? args[1] : false;
    if (typeof strict !== 'boolean') throw new OzvyxError('Второй аргумент float должен быть логическим значением strict');
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      if (!strict) {
        const result = parseFloat(value);
        if (Number.isNaN(result)) throw new OzvyxError(`Невозможно преобразовать "${value}" в число`);
        return result;
      }
      const text = value.trim();
      if (!/^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:[eE][+-]?\d+)?$/.test(text)) throw new OzvyxError(`Невозможно строго преобразовать "${value}" в число`);
      const result = Number(text);
      if (!Number.isFinite(result)) throw new OzvyxError(`Невозможно строго преобразовать "${value}" в конечное число`);
      return result;
    }
    if (typeof value === 'boolean') return value ? 1.0 : 0.0;
    throw new OzvyxError(`Невозможно преобразовать ${interp.typeName(value)} в число`);
  }));
  env.define('bool', builtin('bool', args => interpreter.isTruthy(args[0])));
  for (const [name, predicate] of Object.entries({
    is_int: value => typeof value === 'number' && Number.isInteger(value),
    is_float: value => typeof value === 'number' && !Number.isInteger(value),
    is_text: value => typeof value === 'string',
    is_bool: value => typeof value === 'boolean',
    is_null: value => value === null,
    is_list: value => Boolean(value && value.kind === 'list'),
    is_map: value => Boolean(value && value.kind === 'map')
  })) env.define(name, builtin(name, args => predicate(args[0])));
  env.define('error', builtin('error', args => { throw new OzvyxError(interpreter.toString(args[0])); }));
  env.define('assert', builtin('assert', args => {
    if (!interpreter.isTruthy(args[0])) throw new OzvyxError(`Утверждение не выполнено: ${args.length > 1 ? interpreter.toString(args[1]) : 'Утверждение не выполнено'}`);
    return null;
  }));
  env.define('some', builtin('some', args => ({ kind: 'some', value: args[0] })));
  env.define('ok', builtin('ok', args => ({ kind: 'ok', value: args[0] })));
  env.define('fail', builtin('fail', args => ({ kind: 'fail', error: args[0] })));
}
