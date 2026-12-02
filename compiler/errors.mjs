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
