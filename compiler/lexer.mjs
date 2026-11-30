import { OzvyxError } from './errors.mjs';

const KEYWORDS = new Set([
  'let','const','fn','if','else','switch','on','until','for','in',
  'repeat','break','continue','return','import','export','from',
  'record','choice','true','false','null','some','none','ok','fail'
]);

export class Lexer {
  constructor(source, file = '<unknown>') {
    this.source = source;
    this.file = file;
    this.pos = 0;
    this.line = 1;
    this.tokens = [];
  }

  error(msg) {
    throw new OzvyxError(msg, this.line, this.file);
  }

  peek() {
    return this.pos < this.source.length ? this.source[this.pos] : '\0';
  }

  peekAt(offset) {
    const i = this.pos + offset;
    return i < this.source.length ? this.source[i] : '\0';
  }

  advance() {
    const ch = this.source[this.pos++];
    if (ch === '\n') this.line++;
    return ch;
  }

  addToken(type, value, line = this.line) {
    this.tokens.push({ type, value, line });
  }

  isDigit(ch) { return ch >= '0' && ch <= '9'; }
  isIdentStart(ch) {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
  }
  isIdentPart(ch) { return this.isIdentStart(ch) || this.isDigit(ch); }

  tokenize() {
    while (this.pos < this.source.length) {
      const ch = this.peek();

      if (ch === ' ' || ch === '\t' || ch === '\r') {
        this.advance();
        continue;
      }

      if (ch === '#') {
        while (this.pos < this.source.length && this.peek() !== '\n') this.advance();
        continue;
      }

      if (ch === '\n') {
        const line = this.line;
        this.advance();
        this.addToken('NEWLINE', '\n', line);
        continue;
      }

      if (ch === ';') {
        this.advance();
        this.addToken('NEWLINE', ';');
        continue;
      }

      if (this.isDigit(ch)) { this.readNumber(); continue; }
      if (ch === '"') { this.readString(); continue; }
      if (this.isIdentStart(ch)) { this.readIdentifier(); continue; }

      this.readOperator();
    }

    this.addToken('EOF', null);
    return this.tokens;
  }

  readNumber() {
    const start = this.pos;
    while (this.isDigit(this.peek())) this.advance();
    if (this.peek() === '.' && this.isDigit(this.peekAt(1))) {
      this.advance();
      while (this.isDigit(this.peek())) this.advance();
      this.addToken('FLOAT', parseFloat(this.source.slice(start, this.pos)));
    } else {
      this.addToken('INT', parseInt(this.source.slice(start, this.pos), 10));
    }
  }

  readString() {
    const startLine = this.line;
    this.advance();
    let result = '';
    while (this.peek() !== '"') {
      if (this.pos >= this.source.length) this.error('Незакрытая строка');
      if (this.peek() === '\\') {
        this.advance();
        const esc = this.advance();
        switch (esc) {
          case 'n': result += '\n'; break;
          case 't': result += '\t'; break;
          case '"': result += '"'; break;
          case '\\': result += '\\'; break;
          default: result += esc;
        }
      } else {
        result += this.advance();
      }
    }
    this.advance();
    this.addToken('STRING', result, startLine);
  }

  readIdentifier() {
    const start = this.pos;
    while (this.isIdentPart(this.peek())) this.advance();
    const word = this.source.slice(start, this.pos);
    if (KEYWORDS.has(word)) {
      this.addToken(word.toUpperCase(), word);
    } else {
      this.addToken('IDENT', word);
    }
  }

  readOperator() {
    const ch = this.advance();
    const next = this.peek();

    if (ch === '=' && next === '=') { this.advance(); this.addToken('EQ', '=='); return; }
    if (ch === '!' && next === '=') { this.advance(); this.addToken('NEQ', '!='); return; }
    if (ch === '<' && next === '=') { this.advance(); this.addToken('LTE', '<='); return; }
    if (ch === '>' && next === '=') { this.advance(); this.addToken('GTE', '>='); return; }
    if (ch === '&' && next === '&') { this.advance(); this.addToken('AND', '&&'); return; }
    if (ch === '|' && next === '|') { this.advance(); this.addToken('OR', '||'); return; }
    if (ch === '+' && next === '=') { this.advance(); this.addToken('PLUS_EQ', '+='); return; }
    if (ch === '-' && next === '=') { this.advance(); this.addToken('MINUS_EQ', '-='); return; }
    if (ch === '*' && next === '=') { this.advance(); this.addToken('STAR_EQ', '*='); return; }
    if (ch === '/' && next === '=') { this.advance(); this.addToken('SLASH_EQ', '/='); return; }
    if (ch === '%' && next === '=') { this.advance(); this.addToken('PERCENT_EQ', '%='); return; }

    switch (ch) {
      case '+': this.addToken('PLUS', '+'); break;
      case '-': this.addToken('MINUS', '-'); break;
      case '*': this.addToken('STAR', '*'); break;
      case '/': this.addToken('SLASH', '/'); break;
      case '%': this.addToken('PERCENT', '%'); break;
      case '=': this.addToken('ASSIGN', '='); break;
      case '<': this.addToken('LT', '<'); break;
      case '>': this.addToken('GT', '>'); break;
      case '!': this.addToken('NOT', '!'); break;
      case '(': this.addToken('LPAREN', '('); break;
      case ')': this.addToken('RPAREN', ')'); break;
      case '{': this.addToken('LBRACE', '{'); break;
      case '}': this.addToken('RBRACE', '}'); break;
      case '[': this.addToken('LBRACKET', '['); break;
      case ']': this.addToken('RBRACKET', ']'); break;
      case ',': this.addToken('COMMA', ','); break;
      case ':': this.addToken('COLON', ':'); break;
      case '.': this.addToken('DOT', '.'); break;
      default: this.error(`Неожиданный символ: ${ch}`);
    }
  }
}
