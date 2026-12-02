import fs from 'fs';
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
      // Select the comparison from the step sign so negative ranges terminate
      // naturally instead of entering an infinite loop.
      if (step > 0) {
        for (let value = start; value < end; value += step) items.push(value);
      } else {
        for (let value = start; value > end; value += step) items.push(value);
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
    read_lines: builtin('io.read_lines', (args) => ({
      kind: 'list',
      items: fs.readFileSync(args[0], 'utf-8').split('\n')
    })),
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

  function ozvyxToJson(val, interp) {
    if (val === null) return null;
    if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') return val;
    if (val.kind === 'list') return val.items.map(v => ozvyxToJson(v, interp));
    if (val.kind === 'map') {
      const obj = Object.create(null);
      for (const [k, v] of Object.entries(val.data)) obj[k] = ozvyxToJson(v, interp);
      return obj;
    }
    return interp.toString(val);
  }

  return toMap({
    parse: builtin('json.parse', (args) => jsonToOzvyx(JSON.parse(args[0]))),
    stringify: builtin('json.stringify', (args, interp) => {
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
      let fmt = args[1];
      fmt = fmt.replace('YYYY', d.getFullYear());
      fmt = fmt.replace('MM', pad(d.getMonth() + 1));
      fmt = fmt.replace('DD', pad(d.getDate()));
      fmt = fmt.replace('HH', pad(d.getHours()));
      fmt = fmt.replace('mm', pad(d.getMinutes()));
      fmt = fmt.replace('ss', pad(d.getSeconds()));
      return fmt;
    })
  });
}

function createEnvModule() {
  return toMap({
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
    case 'env': return createEnvModule();
    default: return null;
  }
}
