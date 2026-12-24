import { OzvyxError } from './errors.mjs';

export class Parser {
  constructor(tokens, file = '<unknown>', source = null) {
    this.tokens = tokens;
    this.file = file;
    this.source = source;
    this.allowEmptyRecordLiteral = true;
    this.pos = 0;
  }

  error(msg) {
    const token = this.current();
    const error = new OzvyxError(msg, token.line, this.file, token.column ?? null, token.start ?? null, token.end ?? null);
    error.source = this.source;
    throw error;
  }

  current() { return this.tokens[this.pos]; }
  peek() { return this.current().type; }
  advance() { return this.tokens[this.pos++]; }

  expect(type) {
    if (this.peek() !== type) {
      this.error(`Ожидался ${type}, но получен ${this.peek()}`);
    }
    return this.advance();
  }

  skipNewlines() {
    while (this.peek() === 'NEWLINE') this.advance();
  }

  parse() {
    const body = [];
    this.skipNewlines();
    while (this.peek() !== 'EOF') {
      body.push(this.parseStatement());
      this.skipNewlines();
    }
    return { type: 'Program', body };
  }

  parseStatement() {
    this.skipNewlines();
    const line = this.current().line;
    let statement;

    switch (this.peek()) {
      case 'LET': case 'CONST': statement = this.parseLetDeclaration(); break;
      case 'FN': statement = this.parseFunctionDeclaration(false); break;
      case 'IF': statement = this.parseIfStatement(); break;
      case 'UNTIL': statement = this.parseUntilStatement(); break;
      case 'FOR': statement = this.parseForStatement(); break;
      case 'REPEAT': statement = this.parseRepeatStatement(); break;
      case 'BREAK': this.advance(); statement = { type: 'BreakStatement' }; break;
      case 'CONTINUE': this.advance(); statement = { type: 'ContinueStatement' }; break;
      case 'RETURN': statement = this.parseReturnStatement(); break;
      case 'IMPORT': statement = this.parseImportStatement(); break;
      case 'EXPORT': statement = this.parseExportDeclaration(); break;
      case 'RECORD': statement = this.parseRecordDeclaration(false); break;
      case 'CHOICE': statement = this.parseChoiceDeclaration(false); break;
      case 'SWITCH': statement = this.parseSwitchStatement(); break;
      case 'LBRACE': statement = this.parseBlock(); break;
      default: statement = this.parseExpressionStatement(); break;
    }

    if (statement && statement.line == null) statement.line = line;
    return statement;
  }

  parseLetDeclaration() {
    const isConst = this.peek() === 'CONST';
    this.advance();
    const name = this.expect('IDENT').value;
    this.expect('ASSIGN');
    const value = this.parseExpression();
    return { type: 'LetDeclaration', name, value, isConst };
  }

  parseFunctionDeclaration(exported) {
    this.expect('FN');
    const name = this.expect('IDENT').value;
    this.expect('LPAREN');
    const params = [];
    const defaults = [];
    this.skipNewlines();
    if (this.peek() !== 'RPAREN') {
      const p = this.parseParam();
      params.push(p.param);
      defaults.push(p.def);
      while (this.peek() === 'COMMA') {
        this.advance();
        this.skipNewlines();
        const p2 = this.parseParam();
        params.push(p2.param);
        defaults.push(p2.def);
      }
    }
    this.skipNewlines();
    this.expect('RPAREN');
    const uniqueParams = new Set();
    for (const param of params) {
      if (uniqueParams.has(param)) this.error(`Параметр "${param}" объявлен несколько раз`);
      uniqueParams.add(param);
    }
    const body = this.parseBlock();
    return { type: 'FunctionDeclaration', name, params, defaults, body: body.body, exported };
  }

  parseParam() {
    const param = this.expect('IDENT').value;
    let def = null;
    if (this.peek() === 'ASSIGN') {
      this.advance();
      def = this.parseExpression();
    }
    return { param, def };
  }

  parseIfStatement() {
    this.expect('IF');
    const condition = this.parseExpression({ allowEmptyRecordLiteral: false });
    const consequent = this.parseBlock();
    let alternate = null;
    const saved = this.pos;
    this.skipNewlines();
    if (this.peek() === 'ELSE') {
      this.advance();
      this.skipNewlines();
      if (this.peek() === 'IF') {
        alternate = this.parseIfStatement();
      } else {
        alternate = this.parseBlock();
      }
    } else {
      this.pos = saved;
    }
    return { type: 'IfStatement', condition, consequent, alternate };
  }

  parseUntilStatement() {
    this.expect('UNTIL');
    const condition = this.parseExpression({ allowEmptyRecordLiteral: false });
    const body = this.parseBlock();
    return { type: 'UntilStatement', condition, body };
  }

  parseForStatement() {
    this.expect('FOR');
    const variable = this.expect('IDENT').value;
    this.expect('IN');
    const iterable = this.parseExpression();
    const body = this.parseBlock();
    return { type: 'ForStatement', variable, iterable, body };
  }

  parseRepeatStatement() {
    this.expect('REPEAT');
    let count = null;
    if (this.peek() !== 'LBRACE') {
      count = this.parseExpression();
    }
    const body = this.parseBlock();
    return { type: 'RepeatStatement', count, body };
  }

  parseReturnStatement() {
    this.expect('RETURN');
    let value = null;
    if (this.peek() !== 'NEWLINE' && this.peek() !== 'RBRACE' && this.peek() !== 'EOF') {
      value = this.parseExpression();
    }
    return { type: 'ReturnStatement', value };
  }

  parseImportStatement() {
    this.expect('IMPORT');
    if (this.peek() === 'LBRACE') {
      this.advance();
      const names = [];
      this.skipNewlines();
      names.push(this.expect('IDENT').value);
      while (this.peek() === 'COMMA') {
        this.advance();
        this.skipNewlines();
        names.push(this.expect('IDENT').value);
      }
      this.skipNewlines();
      this.expect('RBRACE');
      this.expect('FROM');
      const pathToken = this.expect('STRING');
      return { type: 'ImportStatement', names, path: pathToken.value, moduleName: null };
    } else {
      const name = this.expect('IDENT').value;
      return { type: 'ImportStatement', names: null, path: null, moduleName: name };
    }
  }

  parseExportDeclaration() {
    this.expect('EXPORT');
    if (this.peek() === 'LBRACE') {
      this.advance();
      const names = [];
      this.skipNewlines();
      names.push(this.expect('IDENT').value);
      while (this.peek() === 'COMMA') {
        this.advance();
        this.skipNewlines();
        names.push(this.expect('IDENT').value);
      }
      this.skipNewlines();
      this.expect('RBRACE');
      this.expect('FROM');
      const pathToken = this.expect('STRING');
      return { type: 'ReExportStatement', names, path: pathToken.value };
    }
    let decl;
    switch (this.peek()) {
      case 'FN': decl = this.parseFunctionDeclaration(true); break;
      case 'LET': case 'CONST': decl = this.parseLetDeclaration(); break;
      case 'RECORD': decl = this.parseRecordDeclaration(true); break;
      case 'CHOICE': decl = this.parseChoiceDeclaration(true); break;
      default: this.error('Ожидалось объявление после export');
    }
    decl.exported = true;
    return { type: 'ExportDeclaration', declaration: decl };
  }

  parseRecordDeclaration(exported) {
    this.expect('RECORD');
    const name = this.expect('IDENT').value;
    this.expect('LBRACE');
    this.skipNewlines();
    const fields = [];
    const fieldNames = new Set();
    while (this.peek() !== 'RBRACE') {
      const fieldName = this.expect('IDENT').value;
      if (fieldNames.has(fieldName)) this.error(`Поле "${fieldName}" объявлено несколько раз`);
      fieldNames.add(fieldName);
      this.expect('COLON');
      const fieldType = this.expect('IDENT').value;
      fields.push({ name: fieldName, type: fieldType });
      this.skipNewlines();
      if (this.peek() === 'COMMA') {
        this.advance();
        this.skipNewlines();
      }
    }
    this.expect('RBRACE');
    return { type: 'RecordDeclaration', name, fields, exported };
  }

  parseChoiceDeclaration(exported) {
    this.expect('CHOICE');
    const name = this.expect('IDENT').value;
    this.expect('LBRACE');
    this.skipNewlines();
    const variants = [];
    const variantNames = new Set();
    while (this.peek() !== 'RBRACE') {
      const variantName = this.expect('IDENT').value;
      if (variantNames.has(variantName)) this.error(`Вариант "${variantName}" объявлен несколько раз`);
      variantNames.add(variantName);
      const types = [];
      if (this.peek() === 'LPAREN') {
        this.advance();
        this.skipNewlines();
        if (this.peek() !== 'RPAREN') {
          types.push(this.expect('IDENT').value);
          while (this.peek() === 'COMMA') {
            this.advance();
            this.skipNewlines();
            types.push(this.expect('IDENT').value);
          }
        }
        this.skipNewlines();
        this.expect('RPAREN');
      }
      variants.push({ name: variantName, types });
      this.skipNewlines();
      if (this.peek() === 'COMMA') {
        this.advance();
        this.skipNewlines();
      }
    }
    this.expect('RBRACE');
    return { type: 'ChoiceDeclaration', name, variants, exported };
  }

  parseSwitchStatement() {
    this.expect('SWITCH');
    const value = this.parseExpression({ allowEmptyRecordLiteral: false });
    this.expect('LBRACE');
    this.skipNewlines();
    const cases = [];
    let alternate = null;
    while (this.peek() !== 'RBRACE') {
      if (this.peek() === 'ON') {
        this.advance();
        const pattern = this.parsePattern();
        const body = this.parseBlock();
        cases.push({ pattern, body });
      } else if (this.peek() === 'ELSE') {
        if (alternate) this.error('В switch допускается только одна ветвь else');
        this.advance();
        alternate = this.parseBlock();
      } else {
        this.error('Ожидался on или else в switch');
      }
      this.skipNewlines();
    }
    this.expect('RBRACE');
    return { type: 'SwitchStatement', value, cases, alternate };
  }

  parsePattern() {
    const t = this.current();
    switch (t.type) {
      case 'STRING': case 'INT': case 'FLOAT': case 'TRUE': case 'FALSE': case 'NULL':
        this.advance();
        return { type: 'LiteralPattern', value: t.value, tokenType: t.type };
      case 'NONE':
        this.advance();
        return { type: 'NonePattern' };
      case 'SOME': case 'OK': case 'FAIL': {
        const name = this.advance().value;
        if (this.peek() === 'LPAREN') {
          this.advance();
          const bindings = [];
          this.skipNewlines();
          if (this.peek() !== 'RPAREN') {
            bindings.push(this.expect('IDENT').value);
            while (this.peek() === 'COMMA') {
              this.advance();
              this.skipNewlines();
              bindings.push(this.expect('IDENT').value);
            }
          }
          this.skipNewlines();
          this.expect('RPAREN');
          return { type: 'ConstructorPattern', name, bindings };
        }
        return { type: 'IdentifierPattern', name };
      }
      case 'IDENT': {
        const name = this.advance().value;
        let choiceName = null;
        let variantName = name;
        if (this.peek() === 'DOT') {
          this.advance();
          choiceName = name;
          variantName = this.expect('IDENT').value;
        }
        if (this.peek() === 'LPAREN') {
          this.advance();
          const bindings = [];
          this.skipNewlines();
          if (this.peek() !== 'RPAREN') {
            bindings.push(this.expect('IDENT').value);
            while (this.peek() === 'COMMA') {
              this.advance();
              this.skipNewlines();
              bindings.push(this.expect('IDENT').value);
            }
          }
          this.skipNewlines();
          this.expect('RPAREN');
          return choiceName
            ? { type: 'QualifiedConstructorPattern', choiceName, name: variantName, bindings }
            : { type: 'ConstructorPattern', name: variantName, bindings };
        }
        return choiceName
          ? { type: 'QualifiedIdentifierPattern', choiceName, name: variantName }
          : { type: 'IdentifierPattern', name };
      }
      default:
        this.error('Неверный паттерн в switch');
    }
  }

  parseBlock() {
    this.expect('LBRACE');
    this.skipNewlines();
    const body = [];
    while (this.peek() !== 'RBRACE') {
      body.push(this.parseStatement());
      this.skipNewlines();
    }
    this.expect('RBRACE');
    return { type: 'BlockStatement', body };
  }

  parseExpressionStatement() {
    const expr = this.parseExpression();
    return { type: 'ExpressionStatement', expression: expr };
  }

  parseExpression(options = null) {
    const previousEmptyRecordPolicy = this.allowEmptyRecordLiteral;
    if (options && Object.hasOwn(options, 'allowEmptyRecordLiteral')) {
      this.allowEmptyRecordLiteral = options.allowEmptyRecordLiteral;
    }
    try {
      const line = this.current().line;
      const expression = this.parseAssignment();
      if (expression && expression.line == null) expression.line = line;
      return expression;
    } finally {
      this.allowEmptyRecordLiteral = previousEmptyRecordPolicy;
    }
  }

  parseAssignment() {
    const left = this.parseOr();
    const assignTokens = ['ASSIGN','PLUS_EQ','MINUS_EQ','STAR_EQ','SLASH_EQ','PERCENT_EQ'];
    if (assignTokens.includes(this.peek())) {
      const op = this.advance();
      const value = this.parseAssignment();
      return { type: 'AssignmentExpression', operator: op.value, target: left, value };
    }
    return left;
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.peek() === 'OR') {
      this.advance();
      const right = this.parseAnd();
      left = { type: 'LogicalExpression', operator: '||', left, right };
    }
    return left;
  }

  parseAnd() {
    let left = this.parseEquality();
    while (this.peek() === 'AND') {
      this.advance();
      const right = this.parseEquality();
      left = { type: 'LogicalExpression', operator: '&&', left, right };
    }
    return left;
  }

  parseEquality() {
    let left = this.parseComparison();
    while (this.peek() === 'EQ' || this.peek() === 'NEQ') {
      const op = this.advance();
      const right = this.parseComparison();
      left = { type: 'BinaryExpression', operator: op.value, left, right };
    }
    return left;
  }

  parseComparison() {
    let left = this.parseAddition();
    while (['LT','GT','LTE','GTE'].includes(this.peek())) {
      const op = this.advance();
      const right = this.parseAddition();
      left = { type: 'BinaryExpression', operator: op.value, left, right };
    }
    return left;
  }

  parseAddition() {
    let left = this.parseMultiplication();
    while (this.peek() === 'PLUS' || this.peek() === 'MINUS') {
      const op = this.advance();
      const right = this.parseMultiplication();
      left = { type: 'BinaryExpression', operator: op.value, left, right };
    }
    return left;
  }

  parseMultiplication() {
    let left = this.parseUnary();
    while (['STAR','SLASH','PERCENT'].includes(this.peek())) {
      const op = this.advance();
      const right = this.parseUnary();
      left = { type: 'BinaryExpression', operator: op.value, left, right };
    }
    return left;
  }

  parseUnary() {
    if (this.peek() === 'NOT') {
      this.advance();
      const operand = this.parseUnary();
      return { type: 'UnaryExpression', operator: '!', operand };
    }
    if (this.peek() === 'MINUS') {
      this.advance();
      const operand = this.parseUnary();
      return { type: 'UnaryExpression', operator: '-', operand };
    }
    return this.parsePostfix();
  }

  parsePostfix() {
    let expr = this.parsePrimary();

    while (true) {
      if (this.peek() === 'LPAREN') {
        this.advance();
        const args = [];
        this.skipNewlines();
        if (this.peek() !== 'RPAREN') {
          args.push(this.parseExpression());
          while (this.peek() === 'COMMA') {
            this.advance();
            this.skipNewlines();
            args.push(this.parseExpression());
          }
        }
        this.skipNewlines();
        this.expect('RPAREN');
        expr = { type: 'CallExpression', callee: expr, args };
      } else if (this.peek() === 'LBRACKET') {
        this.advance();
        const index = this.parseExpression();
        this.expect('RBRACKET');
        expr = { type: 'IndexExpression', object: expr, index };
      } else if (this.peek() === 'DOT') {
        this.advance();
        const prop = this.expect('IDENT').value;
        expr = { type: 'MemberExpression', object: expr, property: prop };
      } else if (this.peek() === 'LBRACE' && expr.type === 'Identifier') {
        const saved = this.pos;
        this.advance();
        this.skipNewlines();
        if (this.peek() === 'RBRACE' && this.allowEmptyRecordLiteral) {
          this.advance();
          expr = { type: 'RecordLiteral', name: expr.name, fields: [] };
          continue;
        }
        if (this.peek() === 'IDENT' && this.pos + 1 < this.tokens.length && this.tokens[this.pos + 1].type === 'COLON') {
          const fields = [];
          const fieldName = this.expect('IDENT').value;
          this.expect('COLON');
          const fieldValue = this.parseExpression();
          fields.push({ name: fieldName, value: fieldValue });
          while (this.peek() === 'COMMA') {
            this.advance();
            this.skipNewlines();
            if (this.peek() === 'RBRACE') break;
            const fn = this.expect('IDENT').value;
            this.expect('COLON');
            const fv = this.parseExpression();
            fields.push({ name: fn, value: fv });
          }
          this.skipNewlines();
          this.expect('RBRACE');
          expr = { type: 'RecordLiteral', name: expr.name, fields };
          continue;
        }
        this.pos = saved;
        break;
      } else {
        break;
      }
    }

    return expr;
  }

  parsePrimary() {
    const t = this.current();

    switch (t.type) {
      case 'INT': case 'FLOAT': case 'STRING':
        this.advance();
        return { type: 'Literal', value: t.value };
      case 'TRUE':
        this.advance();
        return { type: 'Literal', value: true };
      case 'FALSE':
        this.advance();
        return { type: 'Literal', value: false };
      case 'NULL':
        this.advance();
        return { type: 'Literal', value: null };
      case 'NONE':
        this.advance();
        return { type: 'NoneLiteral' };
      case 'SOME':
        this.advance();
        return { type: 'Identifier', name: 'some' };
      case 'OK':
        this.advance();
        return { type: 'Identifier', name: 'ok' };
      case 'FAIL':
        this.advance();
        return { type: 'Identifier', name: 'fail' };
      case 'IDENT':
        this.advance();
        return { type: 'Identifier', name: t.value };
      case 'LPAREN': {
        this.advance();
        const expr = this.parseExpression({ allowEmptyRecordLiteral: true });
        this.expect('RPAREN');
        return expr;
      }
      case 'LBRACKET':
        return this.parseListExpression();
      case 'LBRACE':
        return this.parseMapExpression();
      default:
        this.error(`Неожиданный токен: ${t.type}`);
    }
  }

  parseListExpression() {
    this.expect('LBRACKET');
    const elements = [];
    this.skipNewlines();
    if (this.peek() !== 'RBRACKET') {
      elements.push(this.parseExpression());
      while (this.peek() === 'COMMA') {
        this.advance();
        this.skipNewlines();
        if (this.peek() === 'RBRACKET') break;
        elements.push(this.parseExpression());
      }
    }
    this.skipNewlines();
    this.expect('RBRACKET');
    return { type: 'ListExpression', elements };
  }

  parseMapExpression() {
    this.expect('LBRACE');
    const pairs = [];
    this.skipNewlines();
    if (this.peek() !== 'RBRACE') {
      pairs.push(this.parseMapEntry());
      while (this.peek() === 'COMMA') {
        this.advance();
        this.skipNewlines();
        if (this.peek() === 'RBRACE') break;
        pairs.push(this.parseMapEntry());
      }
    }
    this.skipNewlines();
    this.expect('RBRACE');
    return { type: 'MapExpression', pairs };
  }

  parseMapEntry() {
    const key = this.parseExpression();
    this.expect('COLON');
    const value = this.parseExpression();
    return { key, value };
  }
}
