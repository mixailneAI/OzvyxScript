import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { run } from '../compiler/index.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const casesDir = path.join(projectRoot, 'tests', 'cases');

if (!fs.existsSync(casesDir)) {
  console.error('Папка tests/cases не найдена');
  process.exit(1);
}

const files = fs.readdirSync(casesDir)
  .filter(f => f.endsWith('.ozvx'))
  .sort();

let passed = 0;
let failed = 0;
let skipped = 0;
const failures = [];

for (const file of files) {
  const base = path.join(casesDir, file);
  const expectedPath = base.replace(/\.ozvx$/, '.expected');
  const errorPath = base.replace(/\.ozvx$/, '.error');

  const hasExpected = fs.existsSync(expectedPath);
  const hasError = fs.existsSync(errorPath);

  const testName = file.replace(/\.ozvx$/, '');

  if (!hasExpected && !hasError) {
    console.log(`SKIP  ${testName} (нет .expected или .error)`);
    skipped++;
    continue;
  }

  const source = fs.readFileSync(base, 'utf-8');

  const originalLog = console.log;
  let captured = '';
  console.log = (...args) => {
    captured += args.join(' ') + '\n';
  };

  let error = null;
  try {
    run(source, { file, basePath: casesDir });
  } catch (e) {
    error = e;
  } finally {
    console.log = originalLog;
  }

  if (hasExpected) {
    const expected = fs.readFileSync(expectedPath, 'utf-8');
    if (error) {
      console.log(`FAIL  ${testName} (неожиданная ошибка)`);
      console.log(`  ошибка: ${error.message}`);
      failures.push(testName);
      failed++;
    } else if (captured === expected) {
      console.log(`PASS  ${testName}`);
      passed++;
    } else {
      console.log(`FAIL  ${testName} (вывод не совпал)`);
      console.log(`  ожидалось:\n${expected}`);
      console.log(`  получено:\n${captured}`);
      failures.push(testName);
      failed++;
    }
  } else if (hasError) {
    const expectedMsg = fs.readFileSync(errorPath, 'utf-8').trim();
    if (error && error.message === expectedMsg) {
      console.log(`PASS  ${testName} (ошибка)`);
      passed++;
    } else if (error) {
      console.log(`FAIL  ${testName} (неверная ошибка)`);
      console.log(`  ожидалось: ${expectedMsg}`);
      console.log(`  получено:  ${error.message}`);
      failures.push(testName);
      failed++;
    } else {
      console.log(`FAIL  ${testName} (ошибка не брошена)`);
      console.log(`  ожидалась ошибка: ${expectedMsg}`);
      console.log(`  вывод:\n${captured}`);
      failures.push(testName);
      failed++;
    }
  }
}

console.log('');
console.log(`Итог: ${passed} passed, ${failed} failed, ${skipped} skipped, ${files.length} total`);

if (failed > 0) {
  console.log('Проваленные тесты:');
  for (const f of failures) {
    console.log(`  - ${f}`);
  }
  process.exit(1);
}

process.exit(0);
