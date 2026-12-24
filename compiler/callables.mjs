/**
 * Shared metadata for callable values exposed by the runtime.
 * Keeping arity beside the callable factory lets the interpreter validate
 * calls before evaluating argument expressions.
 */
const BUILTIN_ARITIES = Object.freeze({
  // Global built-ins.
  print: [0, Infinity],
  len: [1, 1],
  type: [1, 1],
  str: [1, 1],
  int: [1, 2],
  float: [1, 2],
  bool: [1, 1],
  is_int: [1, 1],
  is_float: [1, 1],
  is_text: [1, 1],
  is_bool: [1, 1],
  is_null: [1, 1],
  is_list: [1, 1],
  is_map: [1, 1],
  input: [0, 2],
  error: [1, 1],
  assert: [1, 2],
  some: [1, 1],
  ok: [1, 1],
  fail: [1, 1],

  // math
  'math.abs': [1, 1],
  'math.sqrt': [1, 1],
  'math.pow': [2, 2],
  'math.floor': [1, 1],
  'math.ceil': [1, 1],
  'math.round': [1, 1],
  'math.sin': [1, 1],
  'math.cos': [1, 1],
  'math.tan': [1, 1],
  'math.random': [0, 0],
  'math.random_int': [2, 2],

  // text
  'text.upper': [1, 1],
  'text.lower': [1, 1],
  'text.contains': [2, 2],
  'text.find': [2, 2],
  'text.starts_with': [2, 2],
  'text.ends_with': [2, 2],
  'text.trim': [1, 1],
  'text.replace': [3, 3],
  'text.repeat': [2, 2],
  'text.reverse': [1, 1],
  'text.split': [2, 2],
  'text.join': [2, 2],

  // list
  'list.range': [2, 3],
  'list.contains': [2, 2],
  'list.index': [2, 2],
  'list.map': [2, 2],
  'list.filter': [2, 2],
  'list.reduce': [3, 3],
  'list.sum': [1, 1],
  'list.min': [1, 1],
  'list.max': [1, 1],
  'list.reverse': [1, 1],
  'list.sort': [1, 1],

  // map
  'map.keys': [1, 1],
  'map.values': [1, 1],
  'map.has': [2, 2],
  'map.get': [2, 3],
  'map.set': [3, 3],
  'map.remove': [2, 2],
  'map.merge': [2, 2],

  // io
  'io.read_file': [1, 1],
  'io.read_lines': [1, 2],
  'io.write_file': [2, 2],
  'io.append_file': [2, 2],
  'io.exists': [1, 1],
  'io.remove': [1, 1],

  // json
  'json.parse': [1, 1],
  'json.stringify': [1, 2],

  // time
  'time.now': [0, 0],
  'time.sleep': [1, 1],
  'time.format': [2, 2],

  // env
  'env.get': [1, 1],
  'env.arg': [1, 2],
  'env.set': [2, 2],
  'env.has': [1, 1],

  // path
  'path.join': [0, Infinity],
  'path.resolve': [0, Infinity],
  'path.normalize': [1, 1],
  'path.basename': [1, 2],
  'path.dirname': [1, 1],
  'path.extname': [1, 1],
  'path.relative': [2, 2],
  'path.is_absolute': [1, 1]
});

export function builtin(name, fn) {
  const arity = BUILTIN_ARITIES[name];
  if (!arity) {
    throw new Error(`Missing argument-count metadata for built-in: ${name}`);
  }
  const [minArgs, maxArgs] = arity;
  return { kind: 'builtin', name, fn, minArgs, maxArgs };
}


/** Create a synchronous host callable with an explicit argument contract.
 * Host callables use the same tagged representation as built-ins so the
 * interpreter can invoke OzvyxScript functions passed back by JavaScript.
 */
export function hostBuiltin(name, fn, minArgs = 0, maxArgs = minArgs) {
  if (typeof name !== 'string' || name.trim() === '') {
    throw new TypeError('Host callable name must be a non-empty string');
  }
  if (typeof fn !== 'function') {
    throw new TypeError('Host callable implementation must be a function');
  }
  if (!Number.isInteger(minArgs) || minArgs < 0 ||
      !(maxArgs === Infinity || (Number.isInteger(maxArgs) && maxArgs >= minArgs))) {
    throw new TypeError('Host callable arity must be a valid non-negative range');
  }
  return { kind: 'builtin', name, fn, minArgs, maxArgs };
}
