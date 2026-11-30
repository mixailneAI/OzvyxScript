import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requiredFiles = [
  'README.md', 'LICENSE', '.nojekyll', 'index.html', 'package.json',
  'package-lock.json', 'dist/cli.js', 'compiler/index.mjs'
];
const documentSlugs = [
  'overview', 'installation', 'quickstart', 'practices', 'language', 'cli',
  'syntax-reference', 'standard-library', 'errors', 'architecture',
  'extending', 'faq', 'changelog', 'migration'
];
const missing = requiredFiles.filter(file => !fs.existsSync(path.join(root, file)));
for (const directory of ['Russian-Docs', 'English-Docs']) {
  for (let index = 0; index < documentSlugs.length; index++) {
    const file = `${String(index + 1).padStart(2, '0')}-${documentSlugs[index]}.md`;
    if (!fs.existsSync(path.join(root, directory, file))) missing.push(`${directory}/${file}`);
  }
}
if (missing.length > 0) {
  console.error('Project check failed. Missing required files:');
  for (const file of missing) console.error(`  - ${file}`);
  process.exit(1);
}

const sourceFiles = [];
function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) collect(fullPath);
    else if (/\.(?:mjs|js)$/.test(entry.name)) sourceFiles.push(fullPath);
  }
}
for (const directory of ['compiler', 'dist', 'scripts', 'tests']) collect(path.join(root, directory));
for (const file of sourceFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { cwd: root, encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(`Syntax check failed: ${path.relative(root, file)}`);
    if (result.stderr) process.stderr.write(result.stderr);
    process.exit(1);
  }
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
if (pkg.version !== lock.version || pkg.version !== lock.packages?.['']?.version) {
  console.error('package.json and package-lock.json versions do not match.');
  process.exit(1);
}
if (pkg.bin?.ozvyx !== './dist/cli.js') {
  console.error('The ozvyx executable must point to ./dist/cli.js.');
  process.exit(1);
}
if (pkg.name !== 'ozvyxscript' || pkg.type !== 'module' || !pkg.description || pkg.engines?.node !== '>=20') {
  console.error('Package identity, ESM mode, description, or Node.js engine metadata is invalid.');
  process.exit(1);
}

// Validate relative Markdown and GitHub Pages links so documentation cannot
// silently ship with links to missing local files.
const markdownFiles = [
  path.join(root, 'README.md'),
  ...['Russian-Docs', 'English-Docs'].flatMap(directory =>
    fs.readdirSync(path.join(root, directory))
      .filter(file => file.endsWith('.md'))
      .map(file => path.join(root, directory, file))
  )
];
const brokenLinks = [];
const anchorsByFile = new Map();
function githubHeadingSlug(heading) {
  return heading.trim().toLowerCase()
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[^\p{L}\p{N}_\- ]/gu, '')
    .replace(/ /g, '-');
}
for (const file of markdownFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const anchors = new Set();
  const duplicateCounts = new Map();
  let inCodeFence = false;
  for (const line of content.split(/\r?\n/)) {
    if (line.trim().startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;
    const heading = line.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (!heading) continue;
    const baseSlug = githubHeadingSlug(heading[1]);
    const duplicateIndex = duplicateCounts.get(baseSlug) || 0;
    duplicateCounts.set(baseSlug, duplicateIndex + 1);
    anchors.add(duplicateIndex === 0 ? baseSlug : `${baseSlug}-${duplicateIndex}`);
  }
  anchorsByFile.set(path.resolve(file), anchors);
}
function checkLocalTarget(sourceFile, target, sourceKind) {
  if (!target || /^(?:https?:|mailto:|data:|javascript:)/i.test(target)) return;
  const [rawPath, rawFragment] = target.split('#', 2);
  const cleanTarget = rawPath.split('?', 1)[0];
  let resolved = path.resolve(sourceFile);
  if (cleanTarget) {
    let decodedTarget = cleanTarget;
    try { decodedTarget = decodeURIComponent(cleanTarget); } catch {}
    resolved = path.resolve(path.dirname(sourceFile), decodedTarget);
    if (!fs.existsSync(resolved)) {
      brokenLinks.push(`${path.relative(root, sourceFile)}: ${sourceKind} -> ${target}`);
      return;
    }
  }
  if (rawFragment) {
    let fragment = rawFragment;
    try { fragment = decodeURIComponent(fragment); } catch {}
    if (!anchorsByFile.get(resolved)?.has(fragment)) {
      brokenLinks.push(`${path.relative(root, sourceFile)}: ${sourceKind} fragment -> ${target}`);
    }
  }
}
for (const file of markdownFiles) {
  const content = fs.readFileSync(file, 'utf8');
  for (const match of content.matchAll(/!?(?:\[[^\]]*\])\(([^)]+)\)/g)) {
    const target = match[1].trim().split(/\s+/, 1)[0].replace(/^<|>$/g, '');
    checkLocalTarget(file, target, 'Markdown link');
  }
}
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const match of html.matchAll(/href=["']([^"']+)["']/gi)) {
  checkLocalTarget(path.join(root, 'index.html'), match[1], 'HTML link');
}
if (brokenLinks.length > 0) {
  console.error('Project check failed. Broken local documentation links or anchors:');
  for (const link of brokenLinks) console.error(`  - ${link}`);
  process.exit(1);
}
console.log(`Project check passed: ${sourceFiles.length} JavaScript files, ${markdownFiles.length} Markdown files, local links, and release metadata.`);
