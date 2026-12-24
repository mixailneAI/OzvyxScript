export class OzvyxError extends Error {
  constructor(message, line = null, file = null, column = null, start = null, end = null) {
    super(message);
    this.name = 'OzvyxError';
    this.line = line;
    this.file = file;
    this.column = column;
    this.start = start;
    this.end = end;
    this.callStack = [];
    this.source = null;
  }

  format() {
    let output;
    const position = this.line === null
      ? ''
      : `, строка ${this.line}${this.column === null ? '' : `, столбец ${this.column}`}`;
    if (this.file && this.line !== null) {
      output = `Ошибка в файле "${this.file}"${position}:\n  ${this.message}`;
    } else if (this.line !== null) {
      output = `Ошибка${position}:\n  ${this.message}`;
    } else {
      output = `Ошибка: ${this.message}`;
    }

    if (this.source !== null && this.line !== null) {
      const lines = String(this.source).split(/\r\n|\n|\r/);
      const sourceLine = lines[this.line - 1];
      if (sourceLine !== undefined) {
        const column = Math.max(1, this.column ?? 1);
        const available = Math.max(1, sourceLine.length - column + 1);
        const span = this.start !== null && this.end !== null && this.end > this.start
          ? Math.min(available, this.end - this.start)
          : 1;
        const gutter = String(this.line).length;
        output += `\n${String(this.line).padStart(gutter)} | ${sourceLine}`;
        output += `\n${' '.repeat(gutter)} | ${' '.repeat(Math.max(0, column - 1))}${'^'.repeat(span)}`;
      }
    }
    if (this.callStack.length > 0) {
      output += `\nСтек вызовов:\n${this.callStack.map(name => `  в ${name}`).join('\n')}`;
    }
    return output;
  }
}

export class BreakSignal {
  constructor(line = null) {
    this.line = line;
  }
}
export class ContinueSignal {
  constructor(line = null) {
    this.line = line;
  }
}
export class ReturnSignal {
  constructor(value, line = null) {
    this.value = value;
    this.line = line;
  }
}
