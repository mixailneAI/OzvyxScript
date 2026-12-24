import { Lexer } from './lexer.mjs';
import { Parser } from './parser.mjs';
import { Interpreter } from './interpreter.mjs';
import { OzvyxError } from './errors.mjs';

export function run(source, options = {}) {
  const file = options.file || '<unknown>';
  const lexer = new Lexer(source, file);
  const tokens = lexer.tokenize();
  const parser = new Parser(tokens, file, source);
  const ast = parser.parse();
  const interpreter = new Interpreter(options);
  try {
    return interpreter.run(ast);
  } catch (error) {
    if (error instanceof OzvyxError && error.source === null && (error.file === null || error.file === file)) {
      error.source = source;
    }
    throw error;
  }
}

export function check(source, options = {}) {
  const file = options.file || '<unknown>';
  const lexer = new Lexer(source, file);
  const tokens = lexer.tokenize();
  const parser = new Parser(tokens, file, source);
  parser.parse();
  return true;
}

export { Lexer, Parser, Interpreter };
export { hostBuiltin } from './callables.mjs';
