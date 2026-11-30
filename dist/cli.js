#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, check } from '../compiler/index.mjs';

const packagePath = fileURLToPath(new URL('../package.json', import.meta.url));
const { version } = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
const [command, ...args] = process.argv.slice(2);

function printHelp() {
  console.log(`OzvyxScript CLI v${version}

Использование:
  ozvyx run <file>     Выполнить скрипт
  ozvyx check <file>   Проверить синтаксис без выполнения
  ozvyx --version      Показать версию
  ozvyx --help         Показать справку

Команды run и check принимают ровно один путь к файлу.
Передача аргументов непосредственно в скрипт пока не поддерживается.
`);
}

function fail(message, exitCode = 1) {
  console.error(message);
  process.exit(exitCode);
}

if (!command || command === '--help' || command === '-h') {
  printHelp();
  process.exit(0);
}

if (command === '--version' || command === '-v') {
  console.log(version);
  process.exit(0);
}

if (command !== 'run' && command !== 'check') {
  fail(`Неизвестная команда: ${command}\nИспользуйте --help для справки`);
}

if (args.length !== 1 || args[0].startsWith('-')) {
  fail(`Команда ${command} ожидает ровно один путь к файлу.\nИспользуйте --help для справки`);
}

const filePath = path.resolve(process.cwd(), args[0]);
const fileName = path.basename(filePath);

try {
  const source = fs.readFileSync(filePath, 'utf8');
  const options = {
    file: fileName,
    basePath: path.dirname(filePath)
  };

  if (command === 'run') {
    run(source, options);
  } else {
    check(source, options);
    console.log('Синтаксис корректен');
  }
} catch (error) {
  if (typeof error?.format === 'function') {
    console.error(error.format());
  } else {
    console.error(`Ошибка: ${error.message}`);
  }
  process.exitCode = 1;
}
