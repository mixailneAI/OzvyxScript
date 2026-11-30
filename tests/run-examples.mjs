import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from '../compiler/index.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examplesDir = path.join(projectRoot, 'examples');
const files = fs.readdirSync(examplesDir)
  .filter(file => file.endsWith('.ozvx'))
  .sort();

let passed = 0;
const failures = [];

for (const file of files) {
  const fullPath = path.join(examplesDir, file);
  const source = fs.readFileSync(fullPath, 'utf8');
  const originalLog = console.log;
  let captured = '';
  console.log = (...args) => {
    captured += `${args.join(' ')}\n`;
  };

  try {
    run(source, { file, basePath: examplesDir });
    passed++;
    originalLog(`PASS  ${file}`);
  } catch (error) {
    failures.push({ file, error });
    originalLog(`FAIL  ${file}`);
    originalLog(`  ${error?.format ? error.format() : error.message}`);
  } finally {
    console.log = originalLog;
  }
}

console.log('');
console.log(`Examples: ${passed} passed, ${failures.length} failed, ${files.length} total`);
if (failures.length > 0) process.exit(1);
