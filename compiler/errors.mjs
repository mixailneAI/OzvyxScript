export class OzvyxError extends Error {
  constructor(message, line = null, file = null) {
    super(message);
    this.name = 'OzvyxError';
    this.line = line;
    this.file = file;
    this.callStack = [];
  }

  format() {
    let output;
    if (this.file && this.line !== null) {
      output = `Ошибка в файле "${this.file}", строка ${this.line}:\n  ${this.message}`;
    } else if (this.line !== null) {
      output = `Ошибка, строка ${this.line}:\n  ${this.message}`;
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
