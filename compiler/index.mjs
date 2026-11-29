import { Lexer } from './lexer.mjs';
import { Parser } from './parser.mjs';
import { Interpreter } from './interpreter.mjs';

export function run(source, options = {}) {
  const file = options.file || '<unknown>';
  const lexer = new Lexer(source, file);
  const tokens = lexer.tokenize();
  const parser = new Parser(tokens, file);
  const ast = parser.parse();
  const interpreter = new Interpreter(options);
  return interpreter.run(ast);
}

export function check(source, options = {}) {
  const file = options.file || '<unknown>';
  const lexer = new Lexer(source, file);
  const tokens = lexer.tokenize();
  const parser = new Parser(tokens, file);
  parser.parse();
  return true;
}

export { Lexer, Parser, Interpreter };
