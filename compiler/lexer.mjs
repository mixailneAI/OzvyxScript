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
    this.column = 1;
    this.tokens = [];
  }

  error(msg, location = null) {
    const loc = location || { line: this.line, column: this.column, start: this.pos, end: this.pos };
    const error = new OzvyxError(msg, loc.line, this.file, loc.column, loc.start, loc.end);
    error.source = this.source;
    throw error;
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
    if (ch === '\n') {
      this.line++;
      this.column = 1;
    } else {
      this.column++;
    }
    return ch;
  }

  addToken(type, value, location = null) {
    const loc = location || { line: this.line, column: Math.max(1, this.column - 1), start: Math.max(0, this.pos - 1) };
    this.tokens.push({
      type,
      value,
      line: loc.line,
      column: loc.column,
      start: loc.start,
      end: this.pos
    });
  }

  isDigit(ch) { return ch >= '0' && ch <= '9'; }
  isIdentStart(ch) {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
  }
  isIdentPart(ch) { return this.isIdentStart(ch) || this.isDigit(ch); }

  tokenize() {
    while (this.pos < this.source.length) {
      const tokenStart = { line: this.line, column: this.column, start: this.pos };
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
        this.addToken('NEWLINE', '\n', tokenStart);
        continue;
      }

      if (ch === ';') {
        this.advance();
        this.addToken('NEWLINE', ';', tokenStart);
        continue;
      }

      if (this.isDigit(ch)) { this.readNumber(tokenStart); continue; }
      if (ch === '"') { this.readString(tokenStart); continue; }
      if (this.isIdentStart(ch)) { this.readIdentifier(tokenStart); continue; }

      this.readOperator(tokenStart);
    }

    this.addToken('EOF', null, { line: this.line, column: this.column, start: this.pos });
    return this.tokens;
  }

  readNumber(location) {
    const start = this.pos;
    while (this.isDigit(this.peek())) this.advance();
    if (this.peek() === '.' && this.isDigit(this.peekAt(1))) {
      this.advance();
      while (this.isDigit(this.peek())) this.advance();
      this.addToken('FLOAT', parseFloat(this.source.slice(start, this.pos)), location);
    } else {
      this.addToken('INT', parseInt(this.source.slice(start, this.pos), 10), location);
    }
  }

  readString(location) {
    this.advance();
    let result = '';
    while (this.peek() !== '"') {
      if (this.pos >= this.source.length) this.error('Незакрытая строка', location);
      if (this.peek() === '\\') {
        const escapeLocation = { line: this.line, column: this.column, start: this.pos };
        this.advance();
        if (this.pos >= this.source.length) {
          this.error('Незавершённая escape-последовательность', escapeLocation);
        }
        const esc = this.advance();
        switch (esc) {
          case 'n': result += '\n'; break;
          case 't': result += '\t'; break;
          case '"': result += '"'; break;
          case '\\': result += '\\'; break;
          default: this.error(`Неизвестная escape-последовательность: \\${esc}`, escapeLocation);
        }
      } else {
        result += this.advance();
      }
    }
    this.advance();
    this.addToken('STRING', result, location);
  }

  readIdentifier(location) {
    const start = this.pos;
    while (this.isIdentPart(this.peek())) this.advance();
    const word = this.source.slice(start, this.pos);
    if (KEYWORDS.has(word)) {
      this.addToken(word.toUpperCase(), word, location);
    } else {
      this.addToken('IDENT', word, location);
    }
  }

  readOperator(location) {
    const ch = this.advance();
    const next = this.peek();

    if (ch === '=' && next === '=') { this.advance(); this.addToken('EQ', '==', location); return; }
    if (ch === '!' && next === '=') { this.advance(); this.addToken('NEQ', '!=', location); return; }
    if (ch === '<' && next === '=') { this.advance(); this.addToken('LTE', '<=', location); return; }
    if (ch === '>' && next === '=') { this.advance(); this.addToken('GTE', '>=', location); return; }
    if (ch === '&' && next === '&') { this.advance(); this.addToken('AND', '&&', location); return; }
    if (ch === '|' && next === '|') { this.advance(); this.addToken('OR', '||', location); return; }
    if (ch === '+' && next === '=') { this.advance(); this.addToken('PLUS_EQ', '+=', location); return; }
    if (ch === '-' && next === '=') { this.advance(); this.addToken('MINUS_EQ', '-=', location); return; }
    if (ch === '*' && next === '=') { this.advance(); this.addToken('STAR_EQ', '*=', location); return; }
    if (ch === '/' && next === '=') { this.advance(); this.addToken('SLASH_EQ', '/=', location); return; }
    if (ch === '%' && next === '=') { this.advance(); this.addToken('PERCENT_EQ', '%=', location); return; }

    switch (ch) {
      case '+': this.addToken('PLUS', '+', location); break;
      case '-': this.addToken('MINUS', '-', location); break;
      case '*': this.addToken('STAR', '*', location); break;
      case '/': this.addToken('SLASH', '/', location); break;
      case '%': this.addToken('PERCENT', '%', location); break;
      case '=': this.addToken('ASSIGN', '=', location); break;
      case '<': this.addToken('LT', '<', location); break;
      case '>': this.addToken('GT', '>', location); break;
      case '!': this.addToken('NOT', '!', location); break;
      case '(': this.addToken('LPAREN', '(', location); break;
      case ')': this.addToken('RPAREN', ')', location); break;
      case '{': this.addToken('LBRACE', '{', location); break;
      case '}': this.addToken('RBRACE', '}', location); break;
      case '[': this.addToken('LBRACKET', '[', location); break;
      case ']': this.addToken('RBRACKET', ']', location); break;
      case ',': this.addToken('COMMA', ',', location); break;
      case ':': this.addToken('COLON', ':', location); break;
      case '.': this.addToken('DOT', '.', location); break;
      default: this.error(`Неожиданный символ: ${ch}`, location);
    }
  }
}
