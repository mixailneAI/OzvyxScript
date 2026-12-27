import fs from './fs-stub.mjs';
import path from './path-stub.mjs';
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
    if (this.vars.has(name)) {
      throw new OzvyxError(`Имя "${name}" уже объявлено в этой области видимости`);
    }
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
    this.moduleLoading = new Set();
    this.hostModules = new Map();
    this.args = Array.isArray(options.args) ? options.args.map(value => String(value)) : [];
    this.maxCallDepth = options.maxCallDepth ?? 256;
    if (!Number.isInteger(this.maxCallDepth) || this.maxCallDepth < 1 || this.maxCallDepth > 512) {
      throw new TypeError('maxCallDepth must be an integer from 1 to 512');
    }
    this.maxRangeItems = options.maxRangeItems ?? 1_000_000;
    if (!(this.maxRangeItems === Infinity || (Number.isSafeInteger(this.maxRangeItems) && this.maxRangeItems >= 0))) {
      throw new TypeError('maxRangeItems must be a non-negative safe integer or Infinity');
    }
    this.callStack = [];
    createBuiltins(this);
  }

  /** Define a value supplied by the embedding JavaScript application. */
  setVariable(name, value, isConst = false) {
    if (typeof name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
      throw new TypeError('Variable names must be valid OzvyxScript identifiers');
    }
    if (value === undefined) {
      throw new TypeError('Use null instead of undefined in OzvyxScript globals');
    }
    this.globalEnv.define(name, value, isConst);
    return this;
  }

  /** Read a value from the global OzvyxScript environment. */
  getVariable(name) {
    return this.globalEnv.get(name, null, this.file);
  }

  /** Register a host-provided standard-style module for `import name`. */
  registerModule(name, moduleValue) {
    if (typeof name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
      throw new TypeError('Module names must be valid OzvyxScript identifiers');
    }
    if (getStdlibModule(name, this) !== null) {
      throw new TypeError(`Cannot replace standard-library module: ${name}`);
    }
    if (!moduleValue || moduleValue.kind !== 'map' || !moduleValue.data || typeof moduleValue.data !== 'object') {
      throw new TypeError('Host modules must use the OzvyxScript map representation');
    }
    if (this.hostModules.has(name)) {
      throw new TypeError(`Host module already registered: ${name}`);
    }
    this.hostModules.set(name, moduleValue);
    return this;
  }

  run(program) {
    // Accept source text as a convenience for embedders while keeping the AST
    // entry point used internally and by advanced integrations.
    const sourceText = typeof program === 'string' ? program : null;
    if (sourceText !== null) {
      const lexer = new Lexer(sourceText, this.file);
      const parser = new Parser(lexer.tokenize(), this.file, sourceText);
      program = parser.parse();
    }
    if (!program || program.type !== 'Program' || !Array.isArray(program.body)) {
      throw new TypeError('Interpreter.run expects OzvyxScript source text or a Program AST');
    }

    let result = null;
    try {
      for (const stmt of program.body) {
        result = this.execute(stmt, this.globalEnv);
      }
    } catch (error) {
      let languageError = error;
      if (error instanceof ReturnSignal) {
        languageError = new OzvyxError('Оператор return можно использовать только внутри функции', error.line, this.file);
      } else if (error instanceof BreakSignal) {
        languageError = new OzvyxError('Оператор break можно использовать только внутри цикла или switch', error.line, this.file);
      } else if (error instanceof ContinueSignal) {
        languageError = new OzvyxError('Оператор continue можно использовать только внутри цикла', error.line, this.file);
      }
      if (sourceText !== null && languageError instanceof OzvyxError && languageError.source === null &&
          (languageError.file === null || languageError.file === this.file)) {
        languageError.source = sourceText;
      }
      throw languageError;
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
      case 'BreakStatement': throw new BreakSignal(node.line);
      case 'ContinueStatement': throw new ContinueSignal(node.line);
      case 'ReturnStatement': {
        const value = node.value ? this.evaluate(node.value, env) : null;
        throw new ReturnSignal(value, node.line);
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
    if (env.vars.has(node.name)) {
      throw new OzvyxError(`Имя "${node.name}" уже объявлено в этой области видимости`, node.line, this.file);
    }
    const value = this.evaluate(node.value, env);
    env.define(node.name, value, node.isConst);
    return value;
  }

  execFunction(node, env) {
    if (env.vars.has(node.name)) {
      throw new OzvyxError(`Имя "${node.name}" уже объявлено в этой области видимости`, node.line, this.file);
    }
    const fn = {
      kind: 'function',
      name: node.name,
      params: node.params,
      defaults: node.defaults,
      body: node.body,
      closure: env,
      file: this.file,
      basePath: this.basePath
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
        } catch (error) {
          if (error instanceof BreakSignal) break;
          if (error instanceof ContinueSignal) continue;
          throw error;
        }
      }
    } else {
      const count = this.evaluate(node.count, env);
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
        throw new OzvyxError('Количество повторений должно быть неотрицательным целым числом', node.line, this.file);
      }
      for (let index = 0; index < count; index++) {
        try {
          this.execute(node.body, env);
        } catch (error) {
          if (error instanceof BreakSignal) break;
          if (error instanceof ContinueSignal) continue;
          throw error;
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
      if (this.hostModules.has(node.moduleName)) {
        env.define(node.moduleName, this.hostModules.get(node.moduleName));
        return;
      }
      const filePath = node.moduleName + '.ozvx';
      const fullPath = path.resolve(this.basePath, filePath);
      if (fs.existsSync(fullPath)) {
        const moduleExports = this.loadModule(fullPath, filePath);
        const modData = Object.create(null);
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
    const cacheKey = path.resolve(fullPath);
    if (this.moduleCache.has(cacheKey)) {
      return this.moduleCache.get(cacheKey);
    }
    if (this.moduleLoading.has(cacheKey)) {
      throw new OzvyxError(`Обнаружен циклический импорт модуля "${displayPath}"`, null, this.file);
    }

    const source = fs.readFileSync(cacheKey, 'utf-8');
    const lexer = new Lexer(source, displayPath);
    const tokens = lexer.tokenize();
    const parser = new Parser(tokens, displayPath, source);
    const ast = parser.parse();

    const moduleEnv = new Environment(this.globalEnv);
    const savedExports = this.exports;
    const savedBasePath = this.basePath;
    const savedFile = this.file;

    this.moduleLoading.add(cacheKey);
    this.exports = new Map();
    this.basePath = path.dirname(cacheKey);
    this.file = displayPath;

    try {
      try {
        for (const stmt of ast.body) {
          this.execute(stmt, moduleEnv);
        }
      } catch (error) {
        let languageError = error;
        if (error instanceof ReturnSignal) {
          languageError = new OzvyxError('Оператор return можно использовать только внутри функции', error.line, displayPath);
        } else if (error instanceof BreakSignal) {
          languageError = new OzvyxError('Оператор break можно использовать только внутри цикла или switch', error.line, displayPath);
        } else if (error instanceof ContinueSignal) {
          languageError = new OzvyxError('Оператор continue можно использовать только внутри цикла', error.line, displayPath);
        }
        if (languageError instanceof OzvyxError && languageError.source === null) languageError.source = source;
        throw languageError;
      }
      const moduleExports = this.exports;
      this.moduleCache.set(cacheKey, moduleExports);
      return moduleExports;
    } finally {
      // Restore interpreter context even when parsing or module execution fails.
      this.exports = savedExports;
      this.basePath = savedBasePath;
      this.file = savedFile;
      this.moduleLoading.delete(cacheKey);
    }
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
    if (env.vars.has(node.name)) {
      throw new OzvyxError(`Имя "${node.name}" уже объявлено в этой области видимости`, node.line, this.file);
    }
    const recordType = { kind: 'recordType', name: node.name, fields: node.fields };
    env.define(node.name, recordType);
    if (node.exported) {
      this.exports.set(node.name, recordType);
    }
  }

  execChoice(node, env) {
    if (env.vars.has(node.name)) {
      throw new OzvyxError(`Имя "${node.name}" уже объявлено в этой области видимости`, node.line, this.file);
    }
    const choiceType = {
      kind: 'choiceType',
      name: node.name,
      variants: node.variants,
      members: Object.create(null)
    };
    env.define(node.name, choiceType);
    if (node.exported) this.exports.set(node.name, choiceType);

    for (const variant of node.variants) {
      let member;
      if (variant.types.length === 0) {
        member = {
          kind: 'choice',
          choiceName: node.name,
          variant: variant.name,
          values: []
        };
      } else {
        member = {
          kind: 'choiceConstructor',
          choiceName: node.name,
          variant: variant.name,
          arity: variant.types.length,
          types: variant.types
        };
      }
      choiceType.members[variant.name] = member;

      // Preserve the original unqualified syntax when the name is unambiguous.
      // A collision never overwrites an existing binding; use Choice.Variant instead.
      if (!env.has(variant.name)) {
        env.define(variant.name, member);
        if (node.exported) this.exports.set(variant.name, member);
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
        if (value && value.kind === 'choice') {
          const alias = env.has(pattern.name) ? env.get(pattern.name) : null;
          const expectedChoice = alias?.kind === 'choice'
            ? alias.choiceName
            : alias?.kind === 'choiceConstructor' ? alias.choiceName : null;
          const choiceMatches = expectedChoice !== null && value.variant === pattern.name &&
            value.values.length === 0 && expectedChoice === value.choiceName;
          return choiceMatches ? {} : null;
        }
        return { [pattern.name]: value };
      }
      case 'ConstructorPattern': {
        if (pattern.name === 'some') {
          if (pattern.bindings.length === 1 && value && value.kind === 'some') {
            return { [pattern.bindings[0]]: value.value };
          }
          return null;
        }
        if (pattern.name === 'ok') {
          if (pattern.bindings.length === 1 && value && value.kind === 'ok') {
            return { [pattern.bindings[0]]: value.value };
          }
          return null;
        }
        if (pattern.name === 'fail') {
          if (pattern.bindings.length === 1 && value && value.kind === 'fail') {
            return { [pattern.bindings[0]]: value.error };
          }
          return null;
        }
        const alias = env.has(pattern.name) ? env.get(pattern.name) : null;
        const expectedChoice = alias?.kind === 'choiceConstructor' || alias?.kind === 'choice' ? alias.choiceName : null;
        if (
          expectedChoice !== null && value && value.kind === 'choice' &&
          value.variant === pattern.name && value.values.length === pattern.bindings.length &&
          expectedChoice === value.choiceName
        ) {
          const bindings = Object.create(null);
          for (let i = 0; i < pattern.bindings.length; i++) {
            bindings[pattern.bindings[i]] = value.values[i];
          }
          return bindings;
        }
        return null;
      }
      case 'QualifiedIdentifierPattern': {
        return value && value.kind === 'choice' && value.choiceName === pattern.choiceName &&
          value.variant === pattern.name && value.values.length === 0 ? {} : null;
      }
      case 'QualifiedConstructorPattern': {
        if (!value || value.kind !== 'choice' || value.choiceName !== pattern.choiceName ||
            value.variant !== pattern.name || value.values.length !== pattern.bindings.length) return null;
        const bindings = Object.create(null);
        for (let i = 0; i < pattern.bindings.length; i++) {
          bindings[pattern.bindings[i]] = value.values[i];
        }
        return bindings;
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
    const bothNumbers = typeof left === 'number' && typeof right === 'number';
    const bothStrings = typeof left === 'string' && typeof right === 'string';

    switch (op) {
      case '+':
        if (bothNumbers) return left + right;
        if (
          (typeof left === 'string' || typeof right === 'string') &&
          ['string', 'number'].includes(typeof left) &&
          ['string', 'number'].includes(typeof right)
        ) {
          return this.toString(left) + this.toString(right);
        }
        throw new OzvyxError(
          `Оператор + применим к двум числам или к строке и числу; получены ${this.typeName(left)} и ${this.typeName(right)}`,
          line, this.file
        );
      case '-':
      case '*':
      case '/':
      case '%':
        if (!bothNumbers) {
          throw new OzvyxError(
            `Оператор ${op} требует числовые операнды; получены ${this.typeName(left)} и ${this.typeName(right)}`,
            line, this.file
          );
        }
        if ((op === '/' || op === '%') && right === 0) {
          throw new OzvyxError('Деление на ноль', line, this.file);
        }
        if (op === '-') return left - right;
        if (op === '*') return left * right;
        if (op === '/') return left / right;
        return left % right;
      case '==': return this.isEqual(left, right);
      case '!=': return !this.isEqual(left, right);
      case '<':
      case '>':
      case '<=':
      case '>=':
        if (!bothNumbers && !bothStrings) {
          throw new OzvyxError(
            `Оператор ${op} требует два числа или две строки; получены ${this.typeName(left)} и ${this.typeName(right)}`,
            line, this.file
          );
        }
        if (op === '<') return left < right;
        if (op === '>') return left > right;
        if (op === '<=') return left <= right;
        return left >= right;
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
    if (node.operator === '-') {
      if (typeof operand !== 'number') {
        throw new OzvyxError(`Унарный оператор - требует число; получен ${this.typeName(operand)}`, node.line, this.file);
      }
      return -operand;
    }
    return null;
  }

  evalAssignment(node, env) {
    const target = node.target;
    if (!['Identifier', 'IndexExpression', 'MemberExpression'].includes(target.type)) {
      throw new OzvyxError(
        'Слева от оператора присваивания должна находиться переменная, индекс или поле словаря',
        node.line, this.file
      );
    }

    // Resolve an l-value once. Its object/index expressions may have side effects.
    let reference;
    let currentValue;
    if (target.type === 'Identifier') {
      reference = { type: 'identifier', name: target.name };
      if (node.operator !== '=') currentValue = env.get(target.name, target.line ?? node.line, this.file);
    } else if (target.type === 'IndexExpression') {
      const object = this.evaluate(target.object, env);
      const index = this.evaluate(target.index, env);
      if (object && object.kind === 'list') {
        if (!Number.isInteger(index) || index < 0 || index >= object.items.length) {
          throw new OzvyxError(
            `Индекс ${index} выходит за границы списка (длина: ${object.items.length})`,
            node.line, this.file
          );
        }
        reference = { type: 'list-index', object, index };
        if (node.operator !== '=') currentValue = object.items[index];
      } else if (object && object.kind === 'map') {
        reference = { type: 'map-index', object, index };
        if (node.operator !== '=') {
          if (!Object.hasOwn(object.data, index)) {
            throw new OzvyxError(`Ключ "${index}" не найден в словаре`, node.line, this.file);
          }
          currentValue = object.data[index];
        }
      } else {
        throw new OzvyxError('Индексация применима только к спискам и словарям', node.line, this.file);
      }
    } else {
      const object = this.evaluate(target.object, env);
      if (object && object.kind === 'map') {
        reference = { type: 'map-member', object, property: target.property };
        if (node.operator !== '=') {
          if (!Object.hasOwn(object.data, target.property)) {
            throw new OzvyxError(`Ключ "${target.property}" не найден в словаре`, node.line, this.file);
          }
          currentValue = object.data[target.property];
        }
      } else if (object && object.kind === 'record') {
        throw new OzvyxError('Поля записей неизменяемы', node.line, this.file);
      } else {
        throw new OzvyxError('Присваивание полю поддерживается только для словарей', node.line, this.file);
      }
    }

    const rightValue = this.evaluate(node.value, env);
    const newValue = node.operator === '='
      ? rightValue
      : this.evalBinaryOp(node.operator[0], currentValue, rightValue, node.line);

    switch (reference.type) {
      case 'identifier':
        env.set(reference.name, newValue, node.line, this.file);
        break;
      case 'list-index':
        reference.object.items[reference.index] = newValue;
        break;
      case 'map-index':
        reference.object.data[reference.index] = newValue;
        break;
      case 'map-member':
        reference.object.data[reference.property] = newValue;
        break;
      default:
        throw new OzvyxError('Недопустимая цель присваивания', node.line, this.file);
    }

    return newValue;
  }

  evalCall(node, env) {
    let callee;

    if (node.callee.type === 'MemberExpression') {
      // Evaluate the receiver exactly once. Re-evaluating it while resolving the
      // member could duplicate side effects in expressions such as makeMap().fn().
      const obj = this.evaluate(node.callee.object, env);
      const prop = node.callee.property;

      // Module function call: map.has(d, "a"), text.upper("x"), etc.
      if (obj && obj.kind === 'map' && Object.hasOwn(obj.data, prop)) {
        const member = obj.data[prop];
        if (this.isCallable(member)) {
          this.validateCallArity(member, node.args.length, node.line);
          const args = node.args.map(argument => this.evaluate(argument, env));
          return this.callValue(member, args, node.line);
        }
      }

      // List methods: items.push(x), items.pop(), items.remove_at(i).
      if (obj && obj.kind === 'list' && ['push', 'pop', 'remove_at'].includes(prop)) {
        return this.evalMethodCall(node, env, obj);
      }

      // Map methods: user.has("k"), user.get("k"), user.set("k", v), user.remove("k").
      if (obj && obj.kind === 'map' && ['has', 'get', 'set', 'remove'].includes(prop)) {
        return this.evalMethodCall(node, env, obj);
      }

      callee = this.readMember(obj, prop, node.callee);
    } else {
      callee = this.evaluate(node.callee, env);
    }

    // Reject non-callable values and invalid arity before evaluating arguments.
    // This prevents side effects in argument expressions for an invalid call.
    if (!this.isCallable(callee)) {
      throw new OzvyxError('Значение не является функцией', node.line, this.file);
    }
    this.validateCallArity(callee, node.args.length, node.line);
    const args = node.args.map(argument => this.evaluate(argument, env));
    return this.callValue(callee, args, node.line);
  }

  isCallable(value) {
    return Boolean(value && (
      value.kind === 'builtin' ||
      value.kind === 'function' ||
      value.kind === 'choiceConstructor' ||
      (value.kind === 'choiceType' && value.members?.[value.name]?.kind === 'choiceConstructor')
    ));
  }

  getFunctionArity(fn) {
    const params = Array.isArray(fn.params) ? fn.params : [];
    const defaults = Array.isArray(fn.defaults) ? fn.defaults : [];
    let min = 0;

    // Positional arguments bind from left to right. Therefore, a required
    // parameter after an optional one still requires every preceding slot.
    for (let index = 0; index < params.length; index++) {
      if (defaults[index] == null) min = index + 1;
    }

    return { min, max: params.length };
  }

  formatExpectedArity(min, max) {
    if (min === max) return `${max} аргумента(ов)`;
    if (max === Infinity) return `не менее ${min} аргумента(ов)`;
    return `от ${min} до ${max} аргументов`;
  }

  validateCallArity(fn, actual, line = null) {
    if (fn.kind === 'choiceType') {
      return this.validateCallArity(fn.members[fn.name], actual, line);
    }
    if (fn.kind === 'function') {
      const { min, max } = this.getFunctionArity(fn);
      if (actual < min || actual > max) {
        throw new OzvyxError(
          `Функция "${fn.name}" ожидает ${this.formatExpectedArity(min, max)}, но получила ${actual}`,
          line, this.file
        );
      }
    } else if (fn.kind === 'builtin') {
      const min = Number.isInteger(fn.minArgs) ? fn.minArgs : 0;
      const max = typeof fn.maxArgs === 'number' ? fn.maxArgs : Infinity;
      if (actual < min || actual > max) {
        throw new OzvyxError(
          `Встроенная функция "${fn.name}" ожидает ${this.formatExpectedArity(min, max)}, но получила ${actual}`,
          line, this.file
        );
      }
    } else if (fn.kind === 'choiceConstructor' && actual !== fn.arity) {
      throw new OzvyxError(
        `Конструктор варианта "${fn.variant}" ожидает ${fn.arity} аргумента(ов), но получил ${actual}`,
        line, this.file
      );
    }
  }

  evalMethodCall(node, env, receiver = null) {
    const obj = receiver ?? this.evaluate(node.callee.object, env);
    const method = node.callee.property;
    this.validateMethodArity(obj, method, node.args.length, node.line);
    const args = node.args.map(argument => this.evaluate(argument, env));

    if (obj.kind === 'list') {
      switch (method) {
        case 'push': obj.items.push(args[0]); return null;
        case 'pop': return obj.items.length > 0 ? obj.items.pop() : null;
        case 'remove_at': {
          const index = args[0];
          if (!Number.isInteger(index) || index < 0 || index >= obj.items.length) {
            throw new OzvyxError(`Индекс ${index} выходит за границы списка (длина: ${obj.items.length})`, node.line, this.file);
          }
          return obj.items.splice(index, 1)[0];
        }
        default:
          throw new OzvyxError(`Неизвестный метод "${method}" списка`, node.line, this.file);
      }
    }

    if (obj.kind === 'map') {
      switch (method) {
        case 'has': return Object.hasOwn(obj.data, args[0]);
        case 'get': {
          const key = args[0];
          if (Object.hasOwn(obj.data, key)) return obj.data[key];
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

  validateMethodArity(receiver, method, actual, line = null) {
    const specs = receiver.kind === 'list'
      ? { push: [1, 1], pop: [0, 0], remove_at: [1, 1] }
      : { has: [1, 1], get: [1, 2], set: [2, 2], remove: [1, 1] };
    const spec = specs[method];
    if (!spec) return;
    const [min, max] = spec;
    if (actual < min || actual > max) {
      throw new OzvyxError(
        `Метод "${method}" ожидает ${this.formatExpectedArity(min, max)}, но получил ${actual}`,
        line, this.file
      );
    }
  }

  callValue(fn, args, line = null) {
    if (!this.isCallable(fn)) {
      throw new OzvyxError('Значение не является функцией', line, this.file);
    }
    this.validateCallArity(fn, args.length, line);
    if (this.callStack.length >= this.maxCallDepth) {
      const error = new OzvyxError(`Превышена максимальная глубина вызовов (${this.maxCallDepth})`, line, this.file);
      this.attachCallStack(error, line);
      throw error;
    }
    if (fn.kind === 'choiceType') {
      return this.callValue(fn.members[fn.name], args, line);
    }

    if (fn.kind === 'builtin') {
      this.callStack.push(fn.name);
      try {
        return fn.fn(args, this);
      } catch (error) {
        const languageError = error instanceof OzvyxError
          ? error
          : new OzvyxError(`Ошибка встроенной функции "${fn.name}": ${error.message}`, line, this.file);
        if (languageError !== error) languageError.cause = error;
        this.attachCallStack(languageError, line);
        throw languageError;
      } finally {
        this.callStack.pop();
      }
    }

    if (fn.kind === 'function') {
      this.callStack.push(fn.name);
      const callerFile = this.file;
      const callerBasePath = this.basePath;
      this.file = fn.file || callerFile;
      this.basePath = fn.basePath || callerBasePath;
      try {
        const callEnv = new Environment(fn.closure);
        for (let i = 0; i < fn.params.length; i++) {
          let val;
          if (i < args.length) {
            val = args[i];
          } else if (fn.defaults && fn.defaults[i] != null) {
            val = this.evaluate(fn.defaults[i], callEnv);
          } else {
            // Arity has already been validated. Keep this guard for malformed ASTs.
            const { min, max } = this.getFunctionArity(fn);
            throw new OzvyxError(
              `Функция "${fn.name}" ожидает ${this.formatExpectedArity(min, max)}, но получила ${args.length}`,
              line, this.file
            );
          }
          callEnv.define(fn.params[i], val);
        }

        try {
          for (const stmt of fn.body) {
            this.execute(stmt, callEnv);
          }
        } catch (error) {
          if (error instanceof ReturnSignal) return error.value;
          throw error;
        }
        return null;
      } catch (error) {
        this.attachCallStack(error, line);
        throw error;
      } finally {
        this.file = callerFile;
        this.basePath = callerBasePath;
        this.callStack.pop();
      }
    }

    if (fn.kind === 'choiceConstructor') {
      for (let index = 0; index < fn.types.length; index++) {
        if (!this.matchesDeclaredType(args[index], fn.types[index])) {
          throw new OzvyxError(
            `Аргумент ${index + 1} конструктора "${fn.variant}" должен иметь тип ${fn.types[index]}, получен ${this.typeName(args[index])}`,
            line, this.file
          );
        }
      }
      return { kind: 'choice', choiceName: fn.choiceName, variant: fn.variant, values: args };
    }

    throw new OzvyxError('Значение не является функцией', line, this.file);
  }

  attachCallStack(error, line = null) {
    if (!(error instanceof OzvyxError)) return;
    if (error.file == null) error.file = this.file;
    if (error.line == null && line != null) error.line = line;
    if (error.callStack.length === 0) error.callStack = [...this.callStack];
  }

  evalMember(node, env) {
    const obj = this.evaluate(node.object, env);
    return this.readMember(obj, node.property, node);
  }

  readMember(obj, property, node) {
    if (obj && obj.kind === 'choiceType') {
      if (Object.hasOwn(obj.members, property)) return obj.members[property];
      throw new OzvyxError(`Вариант "${property}" не найден в Choice ${obj.name}`, node.line, this.file);
    }

    if (obj && obj.kind === 'record') {
      if (Object.hasOwn(obj.fields, property)) return obj.fields[property];
      throw new OzvyxError(`Поле "${property}" не найдено в записи`, node.line, this.file);
    }

    if (obj && obj.kind === 'map') {
      if (Object.hasOwn(obj.data, property)) return obj.data[property];
      throw new OzvyxError(`Ключ "${property}" не найден в словаре`, node.line, this.file);
    }

    if (obj && obj.kind === 'list') {
      if (property === 'length') return obj.items.length;
      throw new OzvyxError(`Неизвестное свойство "${property}" списка`, node.line, this.file);
    }

    throw new OzvyxError(`Доступ к полю не применим к типу ${this.typeName(obj)}`, node.line, this.file);
  }

  evalIndex(node, env) {
    const obj = this.evaluate(node.object, env);
    const index = this.evaluate(node.index, env);

    if (obj && obj.kind === 'list') {
      if (!Number.isInteger(index) || index < 0 || index >= obj.items.length) {
        throw new OzvyxError(
          `Индекс ${index} выходит за границы списка (длина: ${obj.items.length})`,
          node.line, this.file
        );
      }
      return obj.items[index];
    }

    if (obj && obj.kind === 'map') {
      if (!Object.hasOwn(obj.data, index)) {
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
    const data = Object.create(null);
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

    const declaredFields = new Set(recordType.fields.map(field => field.name));
    const fields = Object.create(null);
    for (const field of node.fields) {
      if (!declaredFields.has(field.name)) {
        throw new OzvyxError(`Неизвестное поле "${field.name}" в записи ${node.name}`, node.line, this.file);
      }
      if (Object.hasOwn(fields, field.name)) {
        throw new OzvyxError(`Поле "${field.name}" повторяется в записи ${node.name}`, node.line, this.file);
      }
      const value = this.evaluate(field.value, env);
      const fieldType = recordType.fields.find(definition => definition.name === field.name).type;
      if (!this.matchesDeclaredType(value, fieldType)) {
        throw new OzvyxError(
          `Поле "${field.name}" записи ${node.name} должно иметь тип ${fieldType}, получен ${this.typeName(value)}`,
          node.line, this.file
        );
      }
      fields[field.name] = value;
    }
    for (const fieldDef of recordType.fields) {
      if (!Object.hasOwn(fields, fieldDef.name)) {
        throw new OzvyxError(`Поле "${fieldDef.name}" отсутствует в записи ${node.name}`, node.line, this.file);
      }
    }
    return { kind: 'record', name: node.name, fields };
  }

  matchesDeclaredType(value, expectedType) {
    switch (expectedType) {
      case 'Int': return typeof value === 'number' && Number.isInteger(value);
      case 'Float': return typeof value === 'number';
      case 'Text': return typeof value === 'string';
      case 'Bool': return typeof value === 'boolean';
      case 'Null': return value === null;
      case 'List': return Boolean(value && value.kind === 'list');
      case 'Map': return Boolean(value && value.kind === 'map');
      case 'Function': return this.isCallable(value);
      case 'Record': return Boolean(value && value.kind === 'record');
      case 'Choice': return Boolean(value && value.kind === 'choice');
      case 'Maybe': return Boolean(value && (value.kind === 'some' || value.kind === 'none'));
      case 'Outcome': return Boolean(value && (value.kind === 'ok' || value.kind === 'fail'));
      default:
        if (value && value.kind === 'record') return value.name === expectedType;
        if (value && value.kind === 'choice') return value.choiceName === expectedType;
        return false;
    }
  }

  isTruthy(value) {
    if (value === null || value === undefined) return false;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') return value.length > 0;
    if (value.kind === 'list') return value.items.length > 0;
    if (value.kind === 'map') return Object.keys(value.data).length > 0;
    if (value.kind === 'none') return false;
    return true;
  }

  typeName(value) {
    if (value === null || value === undefined) return 'Null';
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
        if (a.choiceName !== b.choiceName || a.variant !== b.variant) return false;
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
