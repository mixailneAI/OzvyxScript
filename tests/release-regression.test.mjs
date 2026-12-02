import assert from 'node:assert/strict';
import { Lexer } from '../compiler/lexer.mjs';
import { Parser } from '../compiler/parser.mjs';
import { Interpreter } from '../compiler/interpreter.mjs';
import { OzvyxError } from '../compiler/errors.mjs';
import { check, run } from '../compiler/index.mjs';

function execute(source, file = '<release-regression>') {
  const lexer = new Lexer(source, file);
  const parser = new Parser(lexer.tokenize(), file);
  const interpreter = new Interpreter({ file });
  return { result: interpreter.run(parser.parse()), interpreter };
}

let assertions = 0;
function equal(actual, expected, message) {
  assert.equal(actual, expected, message);
  assertions++;
}
function ok(value, message) {
  assert.ok(value, message);
  assertions++;
}
function throws(fn, predicate, message) {
  assert.throws(fn, predicate, message);
  assertions++;
}

// Declarations are unique within one lexical environment, while child scopes may shadow parents.
throws(
  () => execute('let value = 1\nlet value = 2'),
  error => error instanceof OzvyxError && error.message.includes('уже объявлено в этой области видимости'),
  'duplicate let must fail'
);
throws(
  () => execute('const value = 1\nlet value = 2'),
  error => error instanceof OzvyxError && error.message.includes('уже объявлено в этой области видимости'),
  'const cannot be redeclared with let'
);
throws(
  () => execute('fn work() {}\nfn work() {}'),
  error => error instanceof OzvyxError && error.message.includes('уже объявлено в этой области видимости'),
  'function names cannot be redeclared in the same scope'
);
throws(
  () => execute('record Item {}\nrecord Item {}'),
  error => error instanceof OzvyxError && error.message.includes('уже объявлено в этой области видимости'),
  'Record type names cannot be redeclared in the same scope'
);
throws(
  () => execute('choice State { Ready }\nchoice State { Done }'),
  error => error instanceof OzvyxError && error.message.includes('уже объявлено в этой области видимости'),
  'Choice type names cannot be redeclared in the same scope'
);
{
  const { result, interpreter } = execute('let value = 1\nif true { let value = 2 }\nvalue');
  equal(result, 1, 'child-scope shadowing must not overwrite the outer binding');
  equal(interpreter.getVariable('value'), 1, 'outer binding remains intact');
}
// A rejected redeclaration must not evaluate its initializer.
{
  const source = 'let counter = 0\nlet value = 1\nlet value = (counter += 1)';
  const interpreter = new Interpreter({ file: 'duplicate-side-effect.ozvx' });
  const ast = new Parser(new Lexer(source, 'duplicate-side-effect.ozvx').tokenize(), 'duplicate-side-effect.ozvx').parse();
  throws(
    () => interpreter.run(ast),
    error => error instanceof OzvyxError && error.message.includes('уже объявлено'),
    'duplicate declaration fails before evaluating its initializer'
  );
  equal(interpreter.getVariable('counter'), 0, 'duplicate initializer has no side effects');
}

// Choice namespaces remain unambiguous; legacy bare names keep working when unique.
{
  const source = `
choice First { Shared(Int), Empty }
choice Second { Shared(Text), Empty }
let first = First.Shared(42)
let second = Second.Shared("hello")
let firstValue = 0
let secondValue = ""
switch first {
  on First.Shared(value) { firstValue = value }
  else { firstValue = -1 }
}
switch second {
  on Second.Shared(value) { secondValue = value }
  else { secondValue = "wrong" }
}
firstValue == 42 && secondValue == "hello" && First.Empty == First.Empty && Second.Empty == Second.Empty
`;
  const { result } = execute(source);
  equal(result, true, 'qualified Choice constructors and patterns work with duplicate variant names');
}
{
  const { result } = execute('choice Status { Ready, Failed(Int) }\nlet state = Failed(5)\nswitch state { on Failed(code) { code } else { 0 } }');
  equal(result, 5, 'unique legacy unqualified Choice constructor and pattern remain compatible');
}
throws(
  () => execute('choice Pair { Pair(Int, Int) }\nPair(1)'),
  error => error instanceof OzvyxError && error.message.includes('ожидает 2 аргумента'),
  'Choice type name can also be a legacy constructor name when the matching payload variant exists'
);
{
  const { result } = execute(`
let Shared = 123
choice First { Shared(Int) }
let value = First.Shared(7)
let matched = false
switch value {
  on Shared(item) { matched = true }
  else { matched = false }
}
matched
`);
  equal(result, false, 'an unqualified Choice pattern must not match when its alias is shadowed by a non-Choice binding');
}
{
  const { result } = execute(`
choice First { Shared(Int) }
choice Second { Other(Int) }
let value = Second.Other(9)
let matched = false
switch value {
  on Shared(item) { matched = true }
  else { matched = false }
}
matched
`);
  equal(result, false, 'an unqualified Choice pattern must not match a variant from a different Choice type');
}

// String escapes are explicit and invalid or truncated escapes fail predictably.
{
  const { result } = execute('"line\\nquote: \\""');
  equal(result, 'line\nquote: "', 'documented string escapes remain supported');
}
throws(
  () => new Lexer('"bad\\q"', 'bad-escape.ozvx').tokenize(),
  error => error instanceof OzvyxError && error.message.includes('Неизвестная escape-последовательность'),
  'unknown escapes are rejected instead of silently losing the backslash'
);
throws(
  () => new Lexer('"unfinished\\', 'unfinished-escape.ozvx').tokenize(),
  error => error instanceof OzvyxError && error.message.includes('Незавершённая escape-последовательность'),
  'trailing escape is diagnosed'
);
{
  const tokens = new Lexer('"first\nsecond"').tokenize();
  equal(tokens[0].value, 'first\nsecond', 'physical LF inside a quoted string is currently accepted and updates source position');
  equal(tokens[1].line, 2, 'EOF after a multiline string uses the updated line number');
}

// String length and reverse operate on Unicode code points, not UTF-16 halves.
{
  const { result } = execute('import text\nlen("A😀B") == 3 && text.reverse("A😀B") == "B😀A"');
  equal(result, true, 'Unicode code-point length and reverse preserve supplementary characters');
}

// Token offsets are zero-based UTF-16 offsets; columns are one-based UTF-16 code-unit columns.
{
  const tokens = new Lexer('let  x = 12\n').tokenize();
  equal(tokens[0].column, 1, 'first token column');
  equal(tokens[0].start, 0, 'first token start offset');
  equal(tokens[0].end, 3, 'first token end offset is exclusive');
  equal(tokens[1].column, 6, 'identifier column');
  equal(tokens[1].start, 5, 'identifier start offset');
  equal(tokens[2].column, 8, 'assignment column');
  equal(tokens[3].column, 10, 'integer column');
  equal(tokens[3].end, 11, 'integer end offset');
  const unicodeTokens = new Lexer('"😀" x').tokenize();
  equal(unicodeTokens[1].column, 6, 'columns count UTF-16 code units, including supplementary characters');
  equal(unicodeTokens[1].start, 5, 'offsets count UTF-16 code units after supplementary characters');
  equal(tokens[4].line, 1, 'newline token is attributed to the line it terminates');
  equal(tokens[5].line, 2, 'EOF is attributed to the following line');
}
{
  let caught;
  try {
    new Parser(new Lexer('let x = 1\n)', 'parse-column.ozvx').tokenize(), 'parse-column.ozvx').parse();
  } catch (error) {
    caught = error;
  }
  ok(caught instanceof OzvyxError, 'parser reports invalid syntax');
  equal(caught.line, 2, 'parser syntax error line');
  equal(caught.column, 1, 'parser syntax error column');
  equal(caught.start, 10, 'parser syntax error source offset');
  ok(caught.format().includes('строка 2, столбец 1'), 'formatted syntax error includes line and column');
}

// Records have shallow immutability: fields cannot be reassigned, nested collections remain mutable.
{
  const { result } = execute('record Basket { items: List }\nlet basket = Basket { items: [1] }\nbasket.items[0] = 9\nbasket.items[0]');
  equal(result, 9, 'nested collection can be mutated');
}
throws(
  () => execute('record User { age: Int }\nlet user = User { age: 10 }\nuser.age = 11'),
  error => error instanceof OzvyxError && error.message === 'Поля записей неизменяемы',
  'record fields remain immutable'
);

// check() remains a lexical/syntactic check, not a semantic name-resolution pass.
{
  const source = 'print(missingName)';
  const tokens = new Lexer(source).tokenize();
  const ast = new Parser(tokens).parse();
  ok(ast.type === 'Program', 'syntactically valid unresolved names still parse');
  equal(check(source), true, 'public check() accepts syntax without resolving identifiers');
  equal(run('let answer = 40 + 2\nanswer'), 42, 'public run() still executes source and returns the final statement value');
}

console.log(`PASS  release regression tests (${assertions} assertions)`);
