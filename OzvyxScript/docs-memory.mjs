#!/usr/bin/env node

import {
  readFileSync,
  appendFileSync,
  existsSync,
  writeFileSync,
  readdirSync,
  statSync
} from 'node:fs';

import { join, normalize } from 'node:path';
import { createHash } from 'node:crypto';

const memoryFile = '.docs-full-memory.md';
const stateFile = '.docs-full-memory.state.json';
const defaultDirs = ['Russian-Docs', 'English-Docs'];

const args = process.argv.slice(2);
const flags = args.filter(x => x.startsWith('--'));
const inputs = args.filter(x => !x.startsWith('--'));
const force = flags.includes('--force');

function normalizePath(p) {
  return normalize(p).replaceAll('\\', '/');
}

function sha256(text) {
  return createHash('sha256').update(text).digest('hex');
}

function loadState() {
  if (!existsSync(stateFile)) {
    return {};
  }

  try {
    return JSON.parse(readFileSync(stateFile, 'utf8'));
  } catch {
    return {};
  }
}

function saveState(state) {
  writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n', 'utf8');
}

function collectMarkdown(dir, out = []) {
  if (!existsSync(dir)) {
    return out;
  }

  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);

    if (st.isDirectory()) {
      collectMarkdown(full, out);
    } else if (entry.endsWith('.md')) {
      out.push(normalizePath(full));
    }
  }

  return out;
}

function expandInput(input) {
  const p = normalizePath(input);

  if (!existsSync(p)) {
    console.error(`File or directory not found: ${p}`);
    process.exit(1);
  }

  const st = statSync(p);

  if (st.isDirectory()) {
    return collectMarkdown(p);
  }

  return [p];
}

function appendDoc(file, state) {
  const content = readFileSync(file, 'utf8');
  const hash = sha256(content);

  if (!force && state[file] === hash) {
    console.log(`skip unchanged: ${file}`);
    return false;
  }

  const time = new Date().toISOString();

  const header =
    `\n===== BEGIN FILE: ${file} | TIME: ${time} | SHA256: ${hash} =====\n`;

  const footer =
    `\n===== END FILE: ${file} =====\n`;

  appendFileSync(memoryFile, header + content.trimEnd() + footer, 'utf8');

  state[file] = hash;
  console.log(`appended: ${file}`);
  return true;
}

const state = loadState();

let files = [];

if (inputs.length > 0) {
  for (const input of inputs) {
    files.push(...expandInput(input));
  }
} else {
  for (const dir of defaultDirs) {
    files.push(...collectMarkdown(dir));
  }
}

if (files.length === 0) {
  console.error('No markdown files found.');
  process.exit(1);
}

let changed = 0;

for (const file of files) {
  if (appendDoc(file, state)) {
    changed++;
  }
}

if (changed > 0 || !existsSync(stateFile)) {
  saveState(state);
}

console.log(`Done. Appended ${changed} file(s) to ${memoryFile}.`);
