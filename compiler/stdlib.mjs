import fs from 'node:fs';
import nodePath from 'node:path';
import { OzvyxError } from './errors.mjs';
import { builtin } from './callables.mjs';

function toMap(data) {
  return { kind: 'map', data: Object.assign(Object.create(null), data) };
}

function createMathModule() {
  return toMap({
    pi: Math.PI,
    e: Math.E,
    abs: builtin('math.abs', (args) => Math.abs(args[0])),
    sqrt: builtin('math.sqrt', (args) => Math.sqrt(args[0])),
    pow: builtin('math.pow', (args) => Math.pow(args[0], args[1])),
    floor: builtin('math.floor', (args) => Math.floor(args[0])),
    ceil: builtin('math.ceil', (args) => Math.ceil(args[0])),
    round: builtin('math.round', (args) => Math.round(args[0])),
    sin: builtin('math.sin', (args) => Math.sin(args[0])),
    cos: builtin('math.cos', (args) => Math.cos(args[0])),
    tan: builtin('math.tan', (args) => Math.tan(args[0])),
    random: builtin('math.random', () => Math.random()),
    random_int: builtin('math.random_int', (args) => {
      const min = args[0];
      const max = args[1];
      if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
        throw new OzvyxError('math.random_int ожидает целые границы, где минимум не превышает максимум');
      }
      return Math.floor(Math.random() * (max - min + 1)) + min;
    })
  });
}

function createTextModule() {
  return toMap({
    upper: builtin('text.upper', (args) => String(args[0]).toUpperCase()),
    lower: builtin('text.lower', (args) => String(args[0]).toLowerCase()),
    contains: builtin('text.contains', (args) => String(args[0]).includes(String(args[1]))),
    find: builtin('text.find', (args) => String(args[0]).indexOf(String(args[1]))),
    starts_with: builtin('text.starts_with', (args) => String(args[0]).startsWith(String(args[1]))),
    ends_with: builtin('text.ends_with', (args) => String(args[0]).endsWith(String(args[1]))),
    trim: builtin('text.trim', (args) => String(args[0]).trim()),
    replace: builtin('text.replace', (args) => String(args[0]).split(args[1]).join(args[2])),
    repeat: builtin('text.repeat', (args) => String(args[0]).repeat(args[1])),
    reverse: builtin('text.reverse', (args) => Array.from(String(args[0])).reverse().join('')),
    split: builtin('text.split', (args) => ({
      kind: 'list',
      items: String(args[0]).split(args[1])
    })),
    join: builtin('text.join', (args) => args[0].items.join(args[1]))
  });
}

function createListModule(interpreter) {
  return toMap({
    range: builtin('list.range', (args) => {
      const start = args[0];
      const end = args[1];
      const step = args.length === 3 ? args[2] : 1;
      if (![start, end, step].every(value => typeof value === 'number' && Number.isFinite(value))) {
        throw new OzvyxError('list.range ожидает конечные числовые аргументы');
      }
      if (step === 0) {
        throw new OzvyxError('Шаг list.range не может быть равен нулю');
      }

      const items = [];
      const ascending = step > 0;
      let value = start;
      const maxItems = interpreter?.maxRangeItems ?? 1_000_000;
      while (ascending ? value < end : value > end) {
        if (items.length >= maxItems) {
          throw new OzvyxError(`list.range ограничивает результат ${maxItems} элементами; настройте Interpreter.maxRangeItems`);
        }
        items.push(value);
        const next = value + step;
        if (next === value) {
          throw new OzvyxError('Шаг list.range не изменяет текущее значение из-за точности чисел');
        }
        value = next;
      }
      return { kind: 'list', items };
    }),
    contains: builtin('list.contains', (args, interp) => {
      return args[0].items.some(item => interp.isEqual(item, args[1]));
    }),
    index: builtin('list.index', (args, interp) => {
      return args[0].items.findIndex(item => interp.isEqual(item, args[1]));
    }),
    map: builtin('list.map', (args, interp) => {
      const result = args[0].items.map(item => interp.callValue(args[1], [item]));
      return { kind: 'list', items: result };
    }),
    filter: builtin('list.filter', (args, interp) => {
      const result = args[0].items.filter(item => interp.isTruthy(interp.callValue(args[1], [item])));
      return { kind: 'list', items: result };
    }),
    reduce: builtin('list.reduce', (args, interp) => {
      let acc = args[2];
      for (const item of args[0].items) {
        acc = interp.callValue(args[1], [acc, item]);
      }
      return acc;
    }),
    sum: builtin('list.sum', (args) => args[0].items.reduce((a, b) => a + b, 0)),
    min: builtin('list.min', (args) => {
      if (args[0].items.length === 0) throw new OzvyxError('list.min не принимает пустой список');
      return args[0].items.reduce((minimum, value) => Math.min(minimum, value));
    }),
    max: builtin('list.max', (args) => {
      if (args[0].items.length === 0) throw new OzvyxError('list.max не принимает пустой список');
      return args[0].items.reduce((maximum, value) => Math.max(maximum, value));
    }),
    reverse: builtin('list.reverse', (args) => ({
      kind: 'list',
      items: [...args[0].items].reverse()
    })),
    sort: builtin('list.sort', (args) => ({
      kind: 'list',
      items: [...args[0].items].sort((a, b) => a - b)
    }))
  });
}

function createMapModule() {
  return toMap({
    keys: builtin('map.keys', (args) => ({
      kind: 'list',
      items: Object.keys(args[0].data)
    })),
    values: builtin('map.values', (args) => ({
      kind: 'list',
      items: Object.values(args[0].data)
    })),
    has: builtin('map.has', (args) => Object.hasOwn(args[0].data, args[1])),
    get: builtin('map.get', (args) => {
      if (Object.hasOwn(args[0].data, args[1])) return args[0].data[args[1]];
      return args.length > 2 ? args[2] : null;
    }),
    set: builtin('map.set', (args) => {
      const newData = Object.assign(Object.create(null), args[0].data);
      newData[args[1]] = args[2];
      return toMap(newData);
    }),
    remove: builtin('map.remove', (args) => {
      const newData = Object.assign(Object.create(null), args[0].data);
      delete newData[args[1]];
      return toMap(newData);
    }),
    merge: builtin('map.merge', (args) => {
      return toMap(Object.assign(Object.create(null), args[0].data, args[1].data));
    })
  });
}

function createIoModule() {
  return toMap({
    read_file: builtin('io.read_file', (args) => fs.readFileSync(args[0], 'utf-8')),
    read_lines: builtin('io.read_lines', (args) => {
      const content = fs.readFileSync(args[0], 'utf-8').replace(/\r\n?/g, '\n');
      const lines = content.split('\n');
      if (args.length > 1) {
        if (typeof args[1] !== 'boolean') throw new OzvyxError('Второй аргумент io.read_lines должен быть логическим');
        if (args[1] && lines[lines.length - 1] === '') lines.pop();
      }
      return { kind: 'list', items: lines };
    }),
    write_file: builtin('io.write_file', (args) => {
      fs.writeFileSync(args[0], args[1], 'utf-8');
      return null;
    }),
    append_file: builtin('io.append_file', (args) => {
      fs.appendFileSync(args[0], args[1] + '\n', 'utf-8');
      return null;
    }),
    exists: builtin('io.exists', (args) => fs.existsSync(args[0])),
    remove: builtin('io.remove', (args) => {
      fs.unlinkSync(args[0]);
      return null;
    })
  });
}

function createJsonModule(interpreter) {
  function jsonToOzvyx(val) {
    if (val === null) return null;
    if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') return val;
    if (Array.isArray(val)) return { kind: 'list', items: val.map(jsonToOzvyx) };
    const data = Object.create(null);
    for (const [k, v] of Object.entries(val)) data[k] = jsonToOzvyx(v);
    return { kind: 'map', data: Object.assign(Object.create(null), data) };
  }

  function childrenOf(value) {
    if (Array.isArray(value)) return value;
    if (value.kind === 'list' && Array.isArray(value.items)) return value.items;
    if (value.kind === 'map' && value.data && typeof value.data === 'object') return Object.values(value.data);
    if (value.kind === 'record' && value.fields && typeof value.fields === 'object') return Object.values(value.fields);
    if (value.kind === 'some' || value.kind === 'ok') return [value.value];
    if (value.kind === 'fail') return [value.error];
    if (value.kind === 'choice' && Array.isArray(value.values)) return value.values;
    return [];
  }

  function assertAcyclic(value) {
    // Iterative depth-first traversal avoids consuming the JavaScript call
    // stack while walking deeply nested language Lists and Maps.
    const active = new Set();
    const complete = new Set();
    const stack = [{ value, exit: false }];
    while (stack.length > 0) {
      const frame = stack.pop();
      const current = frame.value;
      if (current === null || typeof current !== 'object') continue;
      if (frame.exit) {
        active.delete(current);
        complete.add(current);
        continue;
      }
      if (active.has(current)) {
        throw new OzvyxError('json.stringify не может сериализовать циклическую структуру');
      }
      if (complete.has(current)) continue;
      active.add(current);
      stack.push({ value: current, exit: true });
      const children = childrenOf(current);
      for (let index = children.length - 1; index >= 0; index--) {
        stack.push({ value: children[index], exit: false });
      }
    }
  }

  function ozvyxToJson(value, interp) {
    const root = { value: null };
    const stack = [{ source: value, parent: root, key: 'value' }];
    while (stack.length > 0) {
      const frame = stack.pop();
      const current = frame.source;
      if (current === null || typeof current === 'number' || typeof current === 'string' || typeof current === 'boolean') {
        frame.parent[frame.key] = current;
        continue;
      }
      if (current && current.kind === 'list' && Array.isArray(current.items)) {
        const array = new Array(current.items.length);
        frame.parent[frame.key] = array;
        for (let index = current.items.length - 1; index >= 0; index--) {
          stack.push({ source: current.items[index], parent: array, key: index });
        }
        continue;
      }
      if (current && current.kind === 'map' && current.data && typeof current.data === 'object') {
        const object = Object.create(null);
        frame.parent[frame.key] = object;
        const entries = Object.entries(current.data);
        for (let index = entries.length - 1; index >= 0; index--) {
          const [key, child] = entries[index];
          stack.push({ source: child, parent: object, key });
        }
        continue;
      }
      frame.parent[frame.key] = interp.toString(current);
    }
    return root.value;
  }

  return toMap({
    parse: builtin('json.parse', (args) => jsonToOzvyx(JSON.parse(args[0]))),
    stringify: builtin('json.stringify', (args, interp) => {
      assertAcyclic(args[0]);
      const obj = ozvyxToJson(args[0], interp);
      const indent = args.length > 1 ? args[1] : undefined;
      return JSON.stringify(obj, null, indent);
    })
  });
}

function createTimeModule() {
  function sleepMs(ms) {
    const sab = new SharedArrayBuffer(4);
    const arr = new Int32Array(sab);
    Atomics.wait(arr, 0, 0, ms);
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  return toMap({
    now: builtin('time.now', () => Date.now()),
    sleep: builtin('time.sleep', (args) => {
      const milliseconds = args[0];
      if (typeof milliseconds !== 'number' || !Number.isFinite(milliseconds) || milliseconds < 0) {
        throw new OzvyxError('time.sleep ожидает неотрицательное конечное число миллисекунд');
      }
      sleepMs(milliseconds);
      return null;
    }),
    format: builtin('time.format', (args) => {
      const d = new Date(args[0]);
      if (Number.isNaN(d.getTime())) throw new OzvyxError('time.format получил некорректную дату');
      if (typeof args[1] !== 'string') throw new OzvyxError('time.format ожидает строковый шаблон');
      const fmt = args[1];
      const replacements = {
        YYYY: String(d.getFullYear()).padStart(4, '0'),
        MM: pad(d.getMonth() + 1),
        DD: pad(d.getDate()),
        HH: pad(d.getHours()),
        mm: pad(d.getMinutes()),
        ss: pad(d.getSeconds())
      };
      let rendered = '';
      for (let index = 0; index < fmt.length;) {
        if (fmt[index] === '[') {
          const closing = fmt.indexOf(']', index + 1);
          if (closing === -1) throw new OzvyxError('time.format: незакрытый литерал в квадратных скобках');
          rendered += fmt.slice(index + 1, closing);
          index = closing + 1;
          continue;
        }
        if (/[A-Za-z]/.test(fmt[index])) {
          let end = index + 1;
          while (end < fmt.length && /[A-Za-z]/.test(fmt[end])) end++;
          const token = fmt.slice(index, end);
          if (Object.hasOwn(replacements, token)) {
            rendered += replacements[token];
          } else {
            throw new OzvyxError(`Неизвестный токен time.format: ${token}; используйте [текст] для литералов`);
          }
          index = end;
          continue;
        }
        rendered += fmt[index];
        index++;
      }
      return rendered;
    })
  });
}


function createPathModule() {
  function stringArg(value, name) {
    if (typeof value !== 'string') throw new OzvyxError(`${name} ожидает строковые аргументы`);
    return value;
  }
  return toMap({
    join: builtin('path.join', args => nodePath.join(...args.map(value => stringArg(value, 'path.join')))),
    resolve: builtin('path.resolve', args => nodePath.resolve(...args.map(value => stringArg(value, 'path.resolve')))),
    normalize: builtin('path.normalize', args => nodePath.normalize(stringArg(args[0], 'path.normalize'))),
    basename: builtin('path.basename', args => nodePath.basename(stringArg(args[0], 'path.basename'), args[1] === undefined ? undefined : stringArg(args[1], 'path.basename'))),
    dirname: builtin('path.dirname', args => nodePath.dirname(stringArg(args[0], 'path.dirname'))),
    extname: builtin('path.extname', args => nodePath.extname(stringArg(args[0], 'path.extname'))),
    relative: builtin('path.relative', args => nodePath.relative(stringArg(args[0], 'path.relative'), stringArg(args[1], 'path.relative'))),
    is_absolute: builtin('path.is_absolute', args => nodePath.isAbsolute(stringArg(args[0], 'path.is_absolute')))
  });
}

function createEnvModule(interpreter) {
  return toMap({
    args: { kind: 'list', items: [...interpreter.args] },
    arg: builtin('env.arg', (args, interp) => {
      const index = args[0];
      if (!Number.isInteger(index) || index < 0) throw new OzvyxError('env.arg ожидает неотрицательный целый индекс');
      const values = interpreter.args;
      return index < values.length ? values[index] : (args.length > 1 ? args[1] : null);
    }),
    get: builtin('env.get', (args) => {
      return process.env[args[0]] !== undefined ? process.env[args[0]] : null;
    }),
    set: builtin('env.set', (args) => {
      process.env[args[0]] = args[1];
      return null;
    }),
    has: builtin('env.has', (args) => {
      return process.env[args[0]] !== undefined;
    })
  });
}

export function getStdlibModule(name, interpreter) {
  switch (name) {
    case 'math': return createMathModule();
    case 'text': return createTextModule();
    case 'list': return createListModule(interpreter);
    case 'map': return createMapModule();
    case 'io': return createIoModule();
    case 'json': return createJsonModule(interpreter);
    case 'time': return createTimeModule();
    case 'env': return createEnvModule(interpreter);
    case 'path': return createPathModule();
    default: return null;
  }
}
