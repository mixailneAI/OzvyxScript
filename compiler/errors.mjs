export class OzvyxError extends Error {
  constructor(message, line = null, file = null) {
    super(message);
    this.name = 'OzvyxError';
    this.line = line;
    this.file = file;
  }

  format() {
    if (this.file && this.line !== null) {
      return `Ошибка в файле "${this.file}", строка ${this.line}:\n  ${this.message}`;
    }
    if (this.line !== null) {
      return `Ошибка, строка ${this.line}:\n  ${this.message}`;
    }
    return `Ошибка: ${this.message}`;
  }
}

export class BreakSignal {}
export class ContinueSignal {}
export class ReturnSignal {
  constructor(value) {
    this.value = value;
  }
}
