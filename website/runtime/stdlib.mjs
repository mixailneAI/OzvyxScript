import { OzvyxError } from './errors.mjs';
import { builtin } from './callables.mjs';

function toMap(data) {
  return { kind: 'map', data: Object.assign(Object.create(null), data) };
}

function createMathModule() {
  return toMap({
    pi: Math.PI,
    e: Math.E,
    abs: builtin('math.abs', args => Math.abs(args[0])),
    sqrt: builtin('math.sqrt', args => Math.sqrt(args[0])),
    pow: builtin('math.pow', args => Math.pow(args[0], args[1])),
    floor: builtin('math.floor', args => Math.floor(args[0])),
    ceil: builtin('math.ceil', args => Math.ceil(args[0])),
    round: builtin('math.round', args => Math.round(args[0])),
    sin: builtin('math.sin', args => Math.sin(args[0])),
    cos: builtin('math.cos', args => Math.cos(args[0])),
    tan: builtin('math.tan', args => Math.tan(args[0])),
    random: builtin('math.random', () => Math.random()),
    random_int: builtin('math.random_int', args => {
      const min = args[0], max = args[1];
      if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
        throw new OzvyxError('math.random_int ожидает целые границы, где минимум не превышает максимум');
      }
      return Math.floor(Math.random() * (max - min + 1)) + min;
    })
  });
}

export function getStdlibModule(name) {
  return name === 'math' ? createMathModule() : null;
}
