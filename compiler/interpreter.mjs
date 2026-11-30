import fs from 'fs';
import path from 'path';
import { OzvyxError, BreakSignal, ContinueSignal, ReturnSignal } from './errors.mjs';
import { Lexer } from './lexer.mjs';
import { Parser } from './parser.mjs';
import { createBuiltins } from './builtins.mjs';
import { getStdlibModule } from './stdlib.mjs';

export class Environment {
  constructor(parent = null) {
    this.vars = new Map();
    this.consts = new Set();
    this.parent = parent;
  }

  define(name, value, isConst = false) {
    this.vars.set(name, value);
    if (isConst) this.consts.add(name);
  }

  get(name, line = null, file = null) {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name, line, file);
    throw new OzvyxError(`Переменная "${name}" не объявлена`, line, file);
  }

  set(name, value, line = null, file = null) {
    if (this.vars.has(name)) {
      if (this.consts.has(name)) {
        throw new OzvyxError(`Константа "${name}" не может быть изменена`, line, file);
      }
      this.vars.set(name, value);
      return;
    }
    if (this.parent) return this.parent.set(name, value, line, file);
    throw new OzvyxError(`Переменная "${name}" не объявлена`, line, file);
  }

  has(name) {
    if (this.vars.has(name)) return true;
    if (this.parent) return this.parent.has(name);
    return false;
  }
}

export class Interpreter {
  constructor(options = {}) {
    this.basePath = options.basePath || process.cwd();
    this.file = options.file || '<unknown>';
    this.globalEnv = new Environment();
    this.exports = new Map();
    this.moduleCache = new Map();
    createBuiltins(this);
  }

  run(program) {
    let result = null;
    for (const stmt of program.body) {
      result = this.execute(stmt, this.globalEnv);
    }
    return result;
  }

  execute(node, env) {
    if (!node) return null;
    switch (node.type) {
      case 'Program': return this.execBlock(node, env);
      case 'BlockStatement': return this.execBlock(node, env);
      case 'LetDeclaration': return this.execLet(node, env);
      case 'FunctionDeclaration': return this.execFunction(node, env);
      case 'IfStatement': return this.execIf(node, env);
      case 'UntilStatement': return this.execUntil(node, env);
      case 'ForStatement': return this.execFor(node, env);
      case 'RepeatStatement': return this.execRepeat(node, env);
      case 'BreakStatement': throw new BreakSignal();
      case 'ContinueStatement': throw new ContinueSignal();
      case 'ReturnStatement': {
        const value = node.value ? this.evaluate(node.value, env) : null;
        throw new ReturnSignal(value);
      }
      case 'ImportStatement': return this.execImport(node, env);
      case 'ExportDeclaration': return this.execExport(node, env);
      case 'ReExportStatement': return this.execReExport(node, env);
      case 'RecordDeclaration': return this.execRecord(node, env);
      case 'ChoiceDeclaration': return this.execChoice(node, env);
      case 'SwitchStatement': return this.execSwitch(node, env);
      case 'ExpressionStatement': return this.evaluate(node.expression, env);
      default: return this.evaluate(node, env);
    }
  }

  execBlock(node, env) {
    const blockEnv = new Environment(env);
    let result = null;
    for (const stmt of node.body) {
      result = this.execute(stmt, blockEnv);
    }
    return result;
  }

  execLet(node, env) {
    const value = this.evaluate(node.value, env);
    env.define(node.name, value, node.isConst);
    return value;
  }

  execFunction(node, env) {
    const fn = {
      kind: 'function',
      name: node.name,
      params: node.params,
      defaults: node.defaults,
      body: node.body,
      closure: env
    };
    env.define(node.name, fn);
    return fn;
  }

  execIf(node, env) {
    const cond = this.evaluate(node.condition, env);
    if (this.isTruthy(cond)) {
      return this.execute(node.consequent, env);
    } else if (node.alternate) {
      return this.execute(node.alternate, env);
    }
    return null;
  }

  execUntil(node, env) {
    while (true) {
      const cond = this.evaluate(node.condition, env);
      if (this.isTruthy(cond)) break;
      try {
        this.execute(node.body, env);
      } catch (e) {
        if (e instanceof BreakSignal) break;
        if (e instanceof ContinueSignal) continue;
        throw e;
      }
    }
    return null;
  }

  execFor(node, env) {
    const iterable = this.evaluate(node.iterable, env);
    if (iterable && iterable.kind === 'list') {
      for (const item of iterable.items) {
        const loopEnv = new Environment(env);
        loopEnv.define(node.variable, item);
        try {
          this.execute(node.body, loopEnv);
        } catch (e) {
          if (e instanceof BreakSignal) break;
          if (e instanceof ContinueSignal) continue;
          throw e;
        }
      }
    } else if (iterable && iterable.kind === 'map') {
      for (const [key, value] of Object.entries(iterable.data)) {
        const entry = { kind: 'map', data: { key, value } };
        const loopEnv = new Environment(env);
        loopEnv.define(node.variable, entry);
        try {
          this.execute(node.body, loopEnv);
        } catch (e) {
          if (e instanceof BreakSignal) break;
          if (e instanceof ContinueSignal) continue;
          throw e;
        }
      }
    } else {
      throw new OzvyxError('Цикл for может перебирать только списки и словари', null, this.file);
    }
    return null;
  }

  execRepeat(node, env) {
    if (node.count === null) {
      while (true) {
        try {
          this.execute(node.body, env);
        } catch (e) {
          if (e instanceof BreakSignal) break;
          if (e instanceof ContinueSignal) continue;
          throw e;
        }
      }
    } else {
      const n = this.evaluate(node.count, env);
      for (let i = 0; i < n; i++) {
        try {
          this.execute(node.body, env);
        } catch (e) {
          if (e instanceof BreakSignal) break;
          if (e instanceof ContinueSignal) continue;
          throw e;
        }
      }
    }
    return null;
  }

  execImport(node, env) {
    if (node.moduleName) {
      const mod = getStdlibModule(node.moduleName, this);
      if (mod) {
        env.define(node.moduleName, mod);
        return;
      }
      const filePath = node.moduleName + '.ozvx';
      const fullPath = path.resolve(this.basePath, filePath);
      if (fs.existsSync(fullPath)) {
        const moduleExports = this.loadModule(fullPath, filePath);
        const modData = {};
        for (const [name, value] of moduleExports) {
          modData[name] = value;
        }
        env.define(node.moduleName, { kind: 'map', data: modData });
        return;
      }
      throw new OzvyxError(`Модуль "${node.moduleName}" не найден`, null, this.file);
    }

    const fullPath = path.resolve(this.basePath, node.path);
    if (!fs.existsSync(fullPath)) {
      throw new OzvyxError(`Модуль "${node.path}" не найден`, null, this.file);
    }
    const moduleExports = this.loadModule(fullPath, node.path);
    for (const name of node.names) {
      if (!moduleExports.has(name)) {
        throw new OzvyxError(`Функция "${name}" не экспортирована из модуля "${node.path}"`, null, this.file);
      }
      env.define(name, moduleExports.get(name));
    }
  }

  loadModule(fullPath, displayPath) {
    const cacheKey = fullPath;
    if (this.moduleCache.has(cacheKey)) {
      return this.moduleCache.get(cacheKey);
    }

    const source = fs.readFileSync(fullPath, 'utf-8');
    const lexer = new Lexer(source, displayPath);
    const tokens = lexer.tokenize();
    const parser = new Parser(tokens, displayPath);
    const ast = parser.parse();

    const moduleEnv = new Environment(this.globalEnv);
    const savedExports = this.exports;
    const savedBasePath = this.basePath;
    const savedFile = this.file;

    this.exports = new Map();
    this.basePath = path.dirname(fullPath);
    this.file = displayPath;

    try {
      for (const stmt of ast.body) {
        this.execute(stmt, moduleEnv);
      }
    } finally {
      const moduleExports = this.exports;
      this.exports = savedExports;
      this.basePath = savedBasePath;
      this.file = savedFile;
      this.moduleCache.set(cacheKey, moduleExports);
    }

    return this.moduleCache.get(cacheKey);
  }

  execExport(node, env) {
    const decl = node.declaration;
    this.execute(decl, env);
    let name = null;
    if (decl.type === 'FunctionDeclaration') name = decl.name;
    else if (decl.type === 'LetDeclaration') name = decl.name;
    else if (decl.type === 'RecordDeclaration') name = decl.name;
    else if (decl.type === 'ChoiceDeclaration') name = decl.name;
    if (name && env.has(name)) {
      this.exports.set(name, env.get(name));
    }
  }

  execReExport(node, env) {
    const fullPath = path.resolve(this.basePath, node.path);
    if (!fs.existsSync(fullPath)) {
      throw new OzvyxError(`Модуль "${node.path}" не найден`, null, this.file);
    }
    const moduleExports = this.loadModule(fullPath, node.path);
    for (const name of node.names) {
      if (!moduleExports.has(name)) {
        throw new OzvyxError(`Функция "${name}" не экспортирована из модуля "${node.path}"`, null, this.file);
      }
      const value = moduleExports.get(name);
      env.define(name, value);
      this.exports.set(name, value);
    }
  }

  execRecord(node, env) {
    const recordType = { kind: 'recordType', name: node.name, fields: node.fields };
    env.define(node.name, recordType);
    if (node.exported) {
      this.exports.set(node.name, recordType);
    }
  }

  execChoice(node, env) {
    const choiceType = { kind: 'choiceType', name: node.name, variants: node.variants };
    env.define(node.name, choiceType);
    if (node.exported) {
      this.exports.set(node.name, choiceType);
    }
    for (const variant of node.variants) {
if (variant.types.length === 0) {
const choiceValue = { kind: 'choice', choiceName: node.name, variant: variant.name, values: [] };
env.define(variant.name, choiceValue);
if (node.exported) {
this.exports.set(variant.name, choiceValue);
}
continue;
}
const ctor = {
kind: 'choiceConstructor',
choiceName: node.name,
variant: variant.name,
arity: variant.types.length
};
env.define(variant.name, ctor);
if (node.exported) {
this.exports.set(variant.name, ctor);
}
}
  }

  execSwitch(node, env) {
    const value = this.evaluate(node.value, env);
    for (const c of node.cases) {
      const bindings = this.matchPattern(c.pattern, value, env);
      if (bindings !== null) {
        const switchEnv = new Environment(env);
        for (const [name, val] of Object.entries(bindings)) {
          switchEnv.define(name, val);
        }
        try {
          return this.execute(c.body, switchEnv);
        } catch (e) {
          if (e instanceof BreakSignal) return null;
          throw e;
        }
      }
    }
    if (node.alternate) {
      try {
        return this.execute(node.alternate, env);
      } catch (e) {
        if (e instanceof BreakSignal) return null;
        throw e;
      }
    }
    return null;
  }

  matchPattern(pattern, value, env) {
    switch (pattern.type) {
      case 'LiteralPattern': {
        let expected = pattern.value;
        if (pattern.tokenType === 'TRUE') expected = true;
        if (pattern.tokenType === 'FALSE') expected = false;
        if (pattern.tokenType === 'NULL') expected = null;
        return this.isEqual(value, expected) ? {} : null;
      }
      case 'NonePattern':
        return (value && value.kind === 'none') ? {} : null;
      case 'IdentifierPattern': {
        if (value && value.kind === 'choice' && value.variant === pattern.name && value.values.length === 0) {
          return {};
        }
        if (value && value.kind === 'choice') {
          return null;
        }
        return { [pattern.name]: value };
      }
      case 'ConstructorPattern': {
        if (pattern.name === 'some') {
          if (value && value.kind === 'some') {
            return { [pattern.bindings[0]]: value.value };
          }
          return null;
        }
        if (pattern.name === 'ok') {
          if (value && value.kind === 'ok') {
            return { [pattern.bindings[0]]: value.value };
          }
          return null;
        }
        if (pattern.name === 'fail') {
          if (value && value.kind === 'fail') {
            return { [pattern.bindings[0]]: value.error };
          }
          return null;
        }
        if (value && value.kind === 'choice' && value.variant === pattern.name) {
          const bindings = {};
          for (let i = 0; i < pattern.bindings.length; i++) {
            bindings[pattern.bindings[i]] = value.values[i];
          }
          return bindings;
        }
        return null;
      }
      default:
        return null;
    }
  }

  evaluate(node, env) {
    if (!node) return null;
    switch (node.type) {
      case 'Literal': return node.value;
      case 'NoneLiteral': return { kind: 'none' };
      case 'Identifier': return env.get(node.name, node.line, this.file);
      case 'BinaryExpression': return this.evalBinary(node, env);
      case 'LogicalExpression': return this.evalLogical(node, env);
      case 'UnaryExpression': return this.evalUnary(node, env);
      case 'AssignmentExpression': return this.evalAssignment(node, env);
      case 'CallExpression': return this.evalCall(node, env);
      case 'MemberExpression': return this.evalMember(node, env);
      case 'IndexExpression': return this.evalIndex(node, env);
      case 'ListExpression': return this.evalList(node, env);
      case 'MapExpression': return this.evalMap(node, env);
      case 'RecordLiteral': return this.evalRecordLiteral(node, env);
      default:
        throw new OzvyxError(`Неизвестный узел: ${node.type}`, node.line, this.file);
    }
  }

  evalBinary(node, env) {
    const left = this.evaluate(node.left, env);
    const right = this.evaluate(node.right, env);
    return this.evalBinaryOp(node.operator, left, right, node.line);
  }

  evalBinaryOp(op, left, right, line) {
    switch (op) {
      case '+':
        if (typeof left === 'string' || typeof right === 'string') {
          return this.toString(left) + this.toString(right);
        }
        return left + right;
      case '-': return left - right;
      case '*': return left * right;
      case '/':
        if (right === 0) throw new OzvyxError('Деление на ноль', line, this.file);
        return left / right;
      case '%':
        if (right === 0) throw new OzvyxError('Деление на ноль', line, this.file);
        return left % right;
      case '==': return this.isEqual(left, right);
      case '!=': return !this.isEqual(left, right);
      case '<': return left < right;
      case '>': return left > right;
      case '<=': return left <= right;
      case '>=': return left >= right;
      default: throw new OzvyxError(`Неизвестный оператор: ${op}`, line, this.file);
    }
  }

  evalLogical(node, env) {
    const left = this.evaluate(node.left, env);
    if (node.operator === '&&') {
      if (!this.isTruthy(left)) return left;
      return this.evaluate(node.right, env);
    }
    if (node.operator === '||') {
      if (this.isTruthy(left)) return left;
      return this.evaluate(node.right, env);
    }
    return null;
  }

  evalUnary(node, env) {
    const operand = this.evaluate(node.operand, env);
    if (node.operator === '!') return !this.isTruthy(operand);
    if (node.operator === '-') return -operand;
    return null;
  }

  evalAssignment(node, env) {
    const value = this.evaluate(node.value, env);
    let newValue;

    if (node.operator === '=') {
      newValue = value;
    } else {
      const current = this.evaluate(node.target, env);
      const op = node.operator[0];
      newValue = this.evalBinaryOp(op, current, value, node.line);
    }

    if (node.target.type === 'Identifier') {
      env.set(node.target.name, newValue, node.line, this.file);
    } else if (node.target.type === 'IndexExpression') {
      const obj = this.evaluate(node.target.object, env);
      const index = this.evaluate(node.target.index, env);
      if (obj.kind === 'list') {
        obj.items[index] = newValue;
      } else if (obj.kind === 'map') {
        obj.data[index] = newValue;
      } else {
        throw new OzvyxError('Индексация применима только к спискам и словарям', node.line, this.file);
      }
    } else if (node.target.type === 'MemberExpression') {
      const obj = this.evaluate(node.target.object, env);
      if (obj.kind === 'map') {
        obj.data[node.target.property] = newValue;
      } else if (obj.kind === 'record') {
        throw new OzvyxError('Поля записей неизменяемы', node.line, this.file);
      } else {
        throw new OzvyxError('Присваивание полю не поддерживается', node.line, this.file);
      }
    }

    return newValue;
  }

  evalCall(node, env) {
    let callee;
    if (node.callee.type === 'MemberExpression') {
      const obj = this.evaluate(node.callee.object, env);
      const prop = node.callee.property;
      // Module function call: map.has(d, "a"), text.upper("x"), etc.
      if (obj && obj.kind === 'map' && prop in obj.data) {
        const fn = obj.data[prop];
        if (fn && (fn.kind === 'builtin' || fn.kind === 'function')) {
          const args = node.args.map(a => this.evaluate(a, env));
          return this.callValue(fn, args, node.line);
        }
      }
      // List methods: items.push(x), items.pop(), items.remove_at(i)
      if (obj && obj.kind === 'list' && ['push', 'pop', 'remove_at'].includes(prop)) {
        return this.evalMethodCall(node, env);
      }
      // Map methods: user.has("k"), user.get("k"), user.set("k",v), user.remove("k")
      if (obj && obj.kind === 'map' && ['has', 'get', 'set', 'remove'].includes(prop)) {
        return this.evalMethodCall(node, env);
      }
      callee = this.evalMember(node.callee, env);
    } else {
      callee = this.evaluate(node.callee, env);
    }
    const args = node.args.map(a => this.evaluate(a, env));
    return this.callValue(callee, args, node.line);
  }

  evalMethodCall(node, env) {
    const obj = this.evaluate(node.callee.object, env);
    const method = node.callee.property;
    const args = node.args.map(a => this.evaluate(a, env));

    if (obj.kind === 'list') {
      switch (method) {
        case 'push': obj.items.push(args[0]); return null;
        case 'pop': return obj.items.pop();
        case 'remove_at': return obj.items.splice(args[0], 1)[0];
        default:
          throw new OzvyxError(`Неизвестный метод "${method}" списка`, node.line, this.file);
      }
    }

    if (obj.kind === 'map') {
      switch (method) {
        case 'has': return args[0] in obj.data;
        case 'get': {
          const key = args[0];
          if (key in obj.data) return obj.data[key];
          return args.length > 1 ? args[1] : null;
        }
        case 'set': obj.data[args[0]] = args[1]; return null;
        case 'remove': { delete obj.data[args[0]]; return null; }
        default:
          throw new OzvyxError(`Неизвестный метод "${method}" словаря`, node.line, this.file);
      }
    }

    throw new OzvyxError(`Вызов метода не применим к типу ${this.typeName(obj)}`, node.line, this.file);
  }

  callValue(fn, args, line = null) {
    if (fn.kind === 'builtin') {
      return fn.fn(args, this);
    }

    if (fn.kind === 'function') {
      if (args.length > fn.params.length) {
        throw new OzvyxError(
          `Функция "${fn.name}" ожидает ${fn.params.length} аргумента(ов), но получила ${args.length}`,
          line, this.file
        );
      }
      const callEnv = new Environment(fn.closure);
      for (let i = 0; i < fn.params.length; i++) {
        let val;
        if (i < args.length) {
          val = args[i];
        } else if (fn.defaults[i]) {
          val = this.evaluate(fn.defaults[i], callEnv);
        } else {
          throw new OzvyxError(
            `Функция "${fn.name}" ожидает ${fn.params.length} аргумента(ов), но получила ${args.length}`,
            line, this.file
          );
        }
        callEnv.define(fn.params[i], val);
      }
      try {
        for (const stmt of fn.body) {
          this.execute(stmt, callEnv);
        }
      } catch (e) {
        if (e instanceof ReturnSignal) return e.value;
        throw e;
      }
      return null;
    }

    if (fn.kind === 'choiceConstructor') {
      return { kind: 'choice', choiceName: fn.choiceName, variant: fn.variant, values: args };
    }

    throw new OzvyxError('Значение не является функцией', line, this.file);
  }

  evalMember(node, env) {
    const obj = this.evaluate(node.object, env);

    if (obj.kind === 'record') {
      if (node.property in obj.fields) return obj.fields[node.property];
      throw new OzvyxError(`Поле "${node.property}" не найдено в записи`, node.line, this.file);
    }

    if (obj.kind === 'map') {
      if (node.property in obj.data) return obj.data[node.property];
      throw new OzvyxError(`Ключ "${node.property}" не найден в словаре`, node.line, this.file);
    }

    if (obj.kind === 'list') {
      if (node.property === 'length') return obj.items.length;
      throw new OzvyxError(`Неизвестное свойство "${node.property}" списка`, node.line, this.file);
    }

    throw new OzvyxError(`Доступ к полю не применим к типу ${this.typeName(obj)}`, node.line, this.file);
  }

  evalIndex(node, env) {
    const obj = this.evaluate(node.object, env);
    const index = this.evaluate(node.index, env);

    if (obj.kind === 'list') {
      if (index < 0 || index >= obj.items.length) {
        throw new OzvyxError(
          `Индекс ${index} выходит за границы списка (длина: ${obj.items.length})`,
          node.line, this.file
        );
      }
      return obj.items[index];
    }

    if (obj.kind === 'map') {
      if (!(index in obj.data)) {
        throw new OzvyxError(`Ключ "${index}" не найден в словаре`, node.line, this.file);
      }
      return obj.data[index];
    }

    throw new OzvyxError('Индексация применима только к спискам и словарям', node.line, this.file);
  }

  evalList(node, env) {
    const items = node.elements.map(e => this.evaluate(e, env));
    return { kind: 'list', items };
  }

  evalMap(node, env) {
    const data = {};
    for (const pair of node.pairs) {
      const key = this.evaluate(pair.key, env);
      const value = this.evaluate(pair.value, env);
      data[key] = value;
    }
    return { kind: 'map', data };
  }

  evalRecordLiteral(node, env) {
    const recordType = env.get(node.name, node.line, this.file);
    if (!recordType || recordType.kind !== 'recordType') {
      throw new OzvyxError(`"${node.name}" не является записью`, node.line, this.file);
    }
    const fields = {};
    for (const field of node.fields) {
      fields[field.name] = this.evaluate(field.value, env);
    }
    for (const fieldDef of recordType.fields) {
      if (!(fieldDef.name in fields)) {
        throw new OzvyxError(`Поле "${fieldDef.name}" отсутствует в записи ${node.name}`, node.line, this.file);
      }
    }
    return { kind: 'record', name: node.name, fields };
  }

  isTruthy(value) {
    if (value === null) return false;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') return value.length > 0;
    if (value.kind === 'list') return value.items.length > 0;
    if (value.kind === 'map') return Object.keys(value.data).length > 0;
    if (value.kind === 'none') return false;
    return true;
  }

  typeName(value) {
    if (value === null) return 'Null';
    if (typeof value === 'number') return Number.isInteger(value) ? 'Int' : 'Float';
    if (typeof value === 'string') return 'Text';
    if (typeof value === 'boolean') return 'Bool';
    if (value.kind === 'list') return 'List';
    if (value.kind === 'map') return 'Map';
    if (value.kind === 'function' || value.kind === 'builtin') return 'Function';
    if (value.kind === 'record') return 'Record';
    if (value.kind === 'choice') return 'Choice';
    if (value.kind === 'none' || value.kind === 'some') return 'Maybe';
    if (value.kind === 'ok' || value.kind === 'fail') return 'Outcome';
    return 'Unknown';
  }

  toString(value) {
    if (value === null) return 'null';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    if (typeof value === 'boolean') return String(value);
    if (value.kind === 'list') {
    return '[' + value.items.map(i => typeof i === 'string' ? '"' + i + '"' : this.toString(i)).join(', ') + ']';
    }
    if (value.kind === 'map') {
      const pairs = Object.entries(value.data).map(([k, v]) => `"${k}": ${this.toString(v)}`);
      return '{' + pairs.join(', ') + '}';
    }
    if (value.kind === 'none') return 'none';
    if (value.kind === 'some') return `some(${this.toString(value.value)})`;
    if (value.kind === 'ok') return `ok(${this.toString(value.value)})`;
    if (value.kind === 'fail') return `fail(${this.toString(value.error)})`;
    if (value.kind === 'record') {
      const fields = Object.entries(value.fields).map(([k, v]) => `${k}: ${this.toString(v)}`).join(', ');
      return `${value.name} { ${fields} }`;
    }
    if (value.kind === 'choice') {
      if (value.values.length === 0) return value.variant;
      return `${value.variant}(${value.values.map(v => this.toString(v)).join(', ')})`;
    }
    if (value.kind === 'function') return `<function ${value.name}>`;
    if (value.kind === 'builtin') return `<builtin ${value.name}>`;
    return String(value);
  }

  isEqual(a, b) {
    if (a === b) return true;
    if (a === null || b === null) return a === b;
    if (typeof a !== typeof b) return false;
    if (a.kind && b.kind) {
      if (a.kind !== b.kind) return false;
      if (a.kind === 'list') {
        if (a.items.length !== b.items.length) return false;
        for (let i = 0; i < a.items.length; i++) {
          if (!this.isEqual(a.items[i], b.items[i])) return false;
        }
        return true;
      }
      if (a.kind === 'map') {
        const keysA = Object.keys(a.data);
        const keysB = Object.keys(b.data);
        if (keysA.length !== keysB.length) return false;
        for (const key of keysA) {
          if (!this.isEqual(a.data[key], b.data[key])) return false;
        }
        return true;
      }
      if (a.kind === 'some' && b.kind === 'some') return this.isEqual(a.value, b.value);
      if (a.kind === 'none' && b.kind === 'none') return true;
      if (a.kind === 'ok' && b.kind === 'ok') return this.isEqual(a.value, b.value);
      if (a.kind === 'fail' && b.kind === 'fail') return this.isEqual(a.error, b.error);
      if (a.kind === 'choice' && b.kind === 'choice') {
        if (a.variant !== b.variant) return false;
        if (a.values.length !== b.values.length) return false;
        for (let i = 0; i < a.values.length; i++) {
          if (!this.isEqual(a.values[i], b.values[i])) return false;
        }
        return true;
      }
      if (a.kind === 'record' && b.kind === 'record') {
        if (a.name !== b.name) return false;
        const keysA = Object.keys(a.fields);
        const keysB = Object.keys(b.fields);
        if (keysA.length !== keysB.length) return false;
        for (const key of keysA) {
          if (!this.isEqual(a.fields[key], b.fields[key])) return false;
        }
        return true;
      }
    }
    return false;
  }
}
