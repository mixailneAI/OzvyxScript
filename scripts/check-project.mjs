import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requiredFiles = [
  'README.md', 'CHANGELOG.md', 'RELEASE-MANIFEST.md', 'BREAKING-CHANGES.md', 'LICENSE', '.nojekyll', 'index.html', '404.html', 'package.json',
  'package-lock.json', 'dist/cli.js', 'compiler/index.mjs', 'SECURITY.md',
  'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'GOVERNANCE.md', 'SUPPORT.md', 'site/assets/styles.css', 'site/assets/app.js', 'site/assets/brand.svg', 'site/assets/search-index.json',
  'requirements-site.txt', 'scripts/build-site.py', 'spec/OzvyxScript-Language-Specification-1.0.0-RU.md',
  'spec/OzvyxScript-Language-Specification-1.0.0-EN.md',
  'spec/OzvyxScript-Language-Specification-1.1.0-RU.md', 'spec/OzvyxScript-Language-Specification-1.1.0-EN.md',
  'architecture/RELEASE-DECISIONS-1.0.0.md', 'architecture/RELEASE-DECISIONS-1.0.0-EN.md',
  'architecture/RELEASE-DECISIONS-1.1.0.md', 'architecture/ADR-0013-HOST-EXTENSION-API-1.1.0.md',
  'libraries/ozvyx-game/README.md', 'libraries/ozvyx-game/API.md',
  'libraries/ozvyx-game/runtime/host.mjs', 'libraries/ozvyx-game/renderer/canvas-renderer.mjs',
  'libraries/ozvyx-game/input/input-system.mjs', 'libraries/ozvyx-game/assets/asset-manager.mjs',
  'examples/games/breakout/index.html', 'examples/games/breakout/main.js', 'examples/games/breakout/main.ozvx',
  'editors/vscode/package.json', 'editors/vscode/language-configuration.json',
  'editors/vscode/syntaxes/ozvyx.tmLanguage.json', 'editors/vscode/snippets/ozvyx.json',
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

// Every published Markdown guide has a pre-rendered sibling HTML page. The
// Markdown source remains available for direct download from the website.
const renderedMarkdownRoots = ['Russian-Docs', 'English-Docs', 'spec', 'architecture'];
for (const source of ['README.md', 'CHANGELOG.md', 'BREAKING-CHANGES.md', 'RELEASE-MANIFEST.md', 'SECURITY.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'GOVERNANCE.md', 'SUPPORT.md']) {
  if (!fs.existsSync(path.join(root, source.replace(/\.md$/, '.html')))) missing.push(`${source.replace(/\.md$/, '.html')} (rendered project document)`);
}
for (const directory of renderedMarkdownRoots) {
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      else if (entry.isFile() && entry.name.endsWith('.md') && !fs.existsSync(fullPath.slice(0, -3) + '.html')) {
        missing.push(`${path.relative(root, fullPath.slice(0, -3) + '.html')} (rendered documentation page)`);
      }
    }
  };
  walk(path.join(root, directory));
}
if (missing.length > 0) {
  console.error('Project check failed. Missing generated documentation pages:');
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
for (const directory of ['compiler', 'dist', 'scripts', 'tests', 'site/assets', 'libraries', 'examples', 'editors']) collect(path.join(root, directory));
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
if (pkg.version !== '1.1.0' || pkg.exports?.['./ozvyx-game'] !== './libraries/ozvyx-game/runtime/host.mjs') {
  console.error('The 1.1.0 candidate version or OzvyxGame package subpath export is missing.');
  process.exit(1);
}
for (const jsonFile of ['editors/vscode/package.json', 'editors/vscode/language-configuration.json', 'editors/vscode/syntaxes/ozvyx.tmLanguage.json', 'editors/vscode/snippets/ozvyx.json']) {
  try { JSON.parse(fs.readFileSync(path.join(root, jsonFile), 'utf8')); }
  catch (error) { console.error(`Invalid JSON in ${jsonFile}: ${error.message}`); process.exit(1); }
}

// Validate relative Markdown and GitHub Pages links so documentation cannot
// silently ship with links to missing local files.
const markdownFiles = [];
function collectMarkdown(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) collectMarkdown(fullPath);
    else if (entry.isFile() && entry.name.endsWith('.md')) markdownFiles.push(fullPath);
  }
}
collectMarkdown(root);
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
  checkLocalTarget(path.join(root, 'index.html'), match[1].split('#', 1)[0], 'HTML link');
}
if (brokenLinks.length > 0) {
  console.error('Project check failed. Broken local documentation links or anchors:');
  for (const link of brokenLinks) console.error(`  - ${link}`);
  process.exit(1);
}
// Verify the generated static reader too: rendered document links, raw Markdown
// download links, stylesheets, scripts, and in-page anchors must all exist.
const htmlFiles = [path.join(root, 'index.html'), path.join(root, 'examples/games/breakout/index.html')];
for (const directory of renderedMarkdownRoots) {
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(fullPath);
    }
  };
  walk(path.join(root, directory));
}
for (const file of htmlFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const ids = new Set([...content.matchAll(/\sid=["']([^"']+)["']/gi)].map(match => match[1]));
  for (const match of content.matchAll(/href=["']([^"']+)["']/gi)) {
    const href = match[1].replace(/&amp;/g, '&');
    if (/^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(href)) continue;
    const [rawPath, rawFragment] = href.split('#', 2);
    const cleanTarget = rawPath.split('?', 1)[0];
    let resolved = file;
    if (cleanTarget) {
      let decoded = cleanTarget;
      try { decoded = decodeURIComponent(cleanTarget); } catch {}
      resolved = path.resolve(path.dirname(file), decoded);
      if (!fs.existsSync(resolved)) {
        brokenLinks.push(`${path.relative(root, file)}: HTML link -> ${href}`);
        continue;
      }
    }
    if (rawFragment) {
      let fragment = rawFragment;
      try { fragment = decodeURIComponent(fragment); } catch {}
      let targetIds = ids;
      if (resolved !== file && /\.html?$/i.test(resolved) && fs.existsSync(resolved)) {
        const targetContent = fs.readFileSync(resolved, 'utf8');
        targetIds = new Set([...targetContent.matchAll(/\sid=["']([^"']+)["']/gi)].map(item => item[1]));
      }
      if (!targetIds.has(fragment)) brokenLinks.push(`${path.relative(root, file)}: HTML fragment -> ${href}`);
    }
  }
}
if (brokenLinks.length > 0) {
  console.error('Project check failed. Broken local documentation links or anchors:');
  for (const link of brokenLinks) console.error(`  - ${link}`);
  process.exit(1);
}

console.log(`Project check passed: ${sourceFiles.length} JavaScript files, ${markdownFiles.length} Markdown files, local links, and release metadata.`);
