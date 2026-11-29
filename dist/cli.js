#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { run, check } from '../compiler/index.mjs';

const args = process.argv.slice(2);
const command = args[0];

if (command === '--version') {
  console.log('0.2.0');
  process.exit(0);
}

if (command === '--help') {
  console.log(`OzvyxScript CLI

Использование:
  ozvyx run <file>     Выполнить скрипт
  ozvyx check <file>   Проверить синтаксис
  ozvyx --version      Показать версию
  ozvyx --help         Показать справку
`);
  process.exit(0);
}

if (command === 'run') {
  const file = args[1];
  if (!file) {
    console.error('Ошибка: не указан файл');
    process.exit(1);
  }
  try {
    const source = fs.readFileSync(file, 'utf-8');
    const basePath = path.dirname(path.resolve(file));
    run(source, { file: path.basename(file), basePath });
  } catch (e) {
    if (e.format) {
      console.error(e.format());
    } else {
      console.error(e.message);
    }
    process.exit(1);
  }
  process.exit(0);
}

if (command === 'check') {
  const file = args[1];
  if (!file) {
    console.error('Ошибка: не указан файл');
    process.exit(1);
  }
  try {
    const source = fs.readFileSync(file, 'utf-8');
    check(source, { file: path.basename(file) });
    console.log('Синтаксис корректен');
  } catch (e) {
    if (e.format) {
      console.error(e.format());
    } else {
      console.error(e.message);
    }
    process.exit(1);
  }
  process.exit(0);
}

console.error(`Неизвестная команда: ${command}`);
console.error('Используйте --help для справки');
process.exit(1);
