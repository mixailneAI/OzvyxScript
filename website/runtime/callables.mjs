const ARITIES = Object.freeze({
  print: [0, Infinity], len: [1, 1], type: [1, 1], str: [1, 1],
  int: [1, 2], float: [1, 2], bool: [1, 1], is_int: [1, 1],
  is_float: [1, 1], is_text: [1, 1], is_bool: [1, 1], is_null: [1, 1],
  is_list: [1, 1], is_map: [1, 1], error: [1, 1], assert: [1, 2],
  some: [1, 1], ok: [1, 1], fail: [1, 1],
  'math.abs': [1, 1], 'math.sqrt': [1, 1], 'math.pow': [2, 2],
  'math.floor': [1, 1], 'math.ceil': [1, 1], 'math.round': [1, 1],
  'math.sin': [1, 1], 'math.cos': [1, 1], 'math.tan': [1, 1],
  'math.random': [0, 0], 'math.random_int': [2, 2]
});

export function builtin(name, fn) {
  const arity = ARITIES[name];
  if (!arity) throw new Error(`Missing browser-runtime arity metadata: ${name}`);
  return { kind: 'builtin', name, fn, minArgs: arity[0], maxArgs: arity[1] };
}

export function hostBuiltin(name, fn, minArgs = 0, maxArgs = minArgs) {
  if (typeof name !== 'string' || name.trim() === '') throw new TypeError('Host callable name must be a non-empty string');
  if (typeof fn !== 'function') throw new TypeError('Host callable implementation must be a function');
  if (!Number.isInteger(minArgs) || minArgs < 0 || !(maxArgs === Infinity || (Number.isInteger(maxArgs) && maxArgs >= minArgs))) {
    throw new TypeError('Host callable arity must be a valid non-negative range');
  }
  return { kind: 'builtin', name, fn, minArgs, maxArgs };
}
