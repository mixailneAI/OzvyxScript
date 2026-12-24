# Installation and Setup

[Russian version](../Russian-Docs/02-installation.md) · [Project README](../README.md)

## Contents

- [Purpose](#purpose)
- [Requirements](#requirements)
- [Recommended tools](#recommended-tools)
- [Preparing Termux](#preparing-termux)
- [Choosing a workspace](#choosing-a-workspace)
- [Cloning the repository](#cloning-the-repository)
- [Installing dependencies](#installing-dependencies)
- [Project checks and build](#project-checks-and-build)
- [Running the CLI](#running-the-cli)
- [Development and tests](#development-and-tests)
- [Global CLI command](#global-cli-command)
- [Editor setup](#editor-setup)
- [Troubleshooting](#troubleshooting)
- [Installation checklist](#installation-checklist)

## Purpose

This guide prepares a development environment for OzvyxScript, from checking the operating system and installing Node.js to running the CLI and test suites. Each section can also be used independently when diagnosing a particular setup issue.

## Requirements

The required tools are:

- **Node.js 20 or newer** — the runtime used by the interpreter and project scripts;
- **npm** — included with Node.js and used to run project commands;
- **Git** — required when cloning the repository or contributing changes;
- a terminal capable of running Node.js commands.

OzvyxScript has no third-party runtime dependencies. npm is still useful for consistent project commands and package metadata.

Verify the tools:

```bash
git --version
node --version
npm --version
```

The Node.js version must be at least 20. If it is older, update Node.js before proceeding.

## Recommended tools

The following command-line utilities are optional but useful:

- `ripgrep` (`rg`) for fast source searches;
- `bat` for syntax-highlighted file viewing;
- `curl` for network diagnostics;
- `jq` for inspecting JSON;
- `tree` for viewing the directory structure.

They do not affect interpreter behavior and are not required to run scripts.

## Preparing Termux

Termux on Android can provide a Node.js development environment. Keep the repository in Termux's private home directory rather than shared storage, where filesystem permissions and executable-file behavior may be restricted.

### Update packages

```bash
pkg update
pkg upgrade
```

### Install the required tools

```bash
pkg install git nodejs
```

Optional utilities can be installed at the same time:

```bash
pkg install curl ripgrep
```

### Verify the installation

```bash
git --version
node --version
npm --version
```

If the installed Node.js version is older than 20, update the Termux repositories. You can select a repository mirror with:

```bash
termux-change-repo
pkg update
pkg upgrade
pkg install nodejs
```

Package availability depends on the Termux distribution and repository state.

## Choosing a workspace

In Termux, the home directory is the recommended default:

```bash
cd ~
```

Avoid placing a development repository directly under `/sdcard` or another shared-storage mount when possible. Such locations may have restricted permissions, incomplete symbolic-link support, slower I/O, or behavior that differs from a normal Linux filesystem.

For a new local repository that is not being cloned:

```bash
mkdir OzvyxScript
cd OzvyxScript
git init -b main
```

## Cloning the repository

Clone the public repository and enter its directory:

```bash
git clone https://github.com/mixailneAI/OzvyxScript.git
cd OzvyxScript
```

Check the top-level layout:

```bash
ls -la
```

A working checkout contains `.git/`, `compiler/`, `dist/`, `examples/`, `tests/`, `Russian-Docs/`, `English-Docs/`, `README.md`, `LICENSE`, `.nojekyll`, `index.html`, and `package.json`.

Check the working tree and branches with:

```bash
git status
git branch -a
```

To create a local branch that tracks a remote branch:

```bash
git fetch
git checkout -b local-branch origin/remote-branch
```

Replace the example branch names with names that exist in the repository.

## Installing dependencies

From the repository root, run:

```bash
npm install
```

The project currently has no third-party runtime dependencies. `npm install` verifies the package metadata and lock file and prepares the local npm installation state. Keep `package-lock.json` committed so collaborators use the same package metadata.

If npm reports a corrupted cache or interrupted installation, try:

```bash
npm cache verify
npm install
```

Do not delete `package-lock.json` as a routine troubleshooting step. If the lock file is genuinely inconsistent, regenerate it deliberately and review the resulting diff.

For network errors, verify the connection and npm registry access:

```bash
curl -I https://registry.npmjs.org
npm config get registry
```

A corporate proxy or network policy may require a configured proxy. Do not change DNS or registry settings without understanding the network environment.

## Project checks and build

Run the project check:

```bash
npm run check
```

The check verifies JavaScript syntax, required release files, documentation chapter presence, package metadata, and the relationship between `package.json` and `package-lock.json`.

There is no transpilation or bundling step. The interpreter source is standard JavaScript modules, and `dist/cli.js` is the CLI entry point maintained in the repository. For compatibility with the documented workflow, `npm run build` is an alias for the project check:

```bash
npm run build
```

It does not generate a new `dist/` directory. If a check fails, read the reported file and fix the underlying source or metadata rather than deleting build output.

## Running the CLI

The CLI can be run directly without a global installation.

### Show the version

```bash
node dist/cli.js --version
```

The command prints the version from `package.json`.

### Show help

```bash
node dist/cli.js --help
```

### Run a script

Create `hello.ozvx`:

```ozvx
let message = "Hello from OzvyxScript"
print(message)
```

Run it:

```bash
node dist/cli.js run hello.ozvx
```

A relative path is resolved from the current working directory. Imports within the script are resolved relative to the script's directory.

### Check syntax without execution

```bash
node dist/cli.js check hello.ozvx
```

The `check` command tokenizes and parses the file but does not execute its statements.

## Development and tests

Run the full verification suite:

```bash
npm test
```

The individual commands are:

```bash
npm run test:cases       # language-level expected-output/error fixtures
npm run test:interpreter # runtime regression tests
npm run test:examples    # execute every example
```

`npm test` runs the JavaScript syntax and metadata checks first, then all three test suites. The test scripts locate the repository relative to their own files, so they do not depend on the current working directory.

There are currently no `dev`, `lint`, or `format` npm scripts. Use the editor's JavaScript tooling or `node --check` when working on an isolated file; use `npm run check` and `npm test` before committing.

## Global CLI command

To link the checkout's `ozvyx` executable into npm's global command directory, run:

```bash
npm link
```

Then verify it:

```bash
ozvyx --version
ozvyx --help
```

Find the installed executable with:

```bash
which ozvyx
npm prefix -g
```

If the global npm binary directory is not in `PATH`, add the correct `bin` directory to your shell configuration. For example, a custom prefix can be set with:

```bash
npm config set prefix "$HOME/.npm-global"
export PATH="$HOME/.npm-global/bin:$PATH"
```

Add the `export` line to `~/.bashrc` or `~/.profile` to make it persistent, then restart the shell.

## Editor setup

### Visual Studio Code

Recommended project settings:

```json
{
  "editor.tabSize": 2,
  "editor.insertSpaces": true,
  "files.trimTrailingWhitespace": true,
  "files.insertFinalNewline": true,
  "files.encoding": "utf8"
}
```

Use a syntax-highlighting extension for `.ozvx` files if one is available. The repository does not currently provide a language-server or formatter extension.

### Neovim and Vim

Useful settings include line numbers, two-space indentation, UTF-8 encoding, and Markdown syntax highlighting. `ripgrep` is useful for searching the documentation and interpreter source.

### IntelliJ IDEA and WebStorm

You can associate `.ozvx` with a text-file type and configure two-space indentation. Use Markdown support for editing the documentation. Do not enable JavaScript inspections that assume OzvyxScript source files are JavaScript.

## Troubleshooting

### `node` or `git` is not found

Install the missing package and reopen the terminal if necessary:

```bash
pkg install git nodejs
```

On other operating systems, use the official installer or package manager for that platform.

### Node.js is too old

Check the version:

```bash
node --version
```

Install Node.js 20 or newer, then repeat the project checks.

### `npm install` fails

Check the registry and network first:

```bash
npm config get registry
curl -I https://registry.npmjs.org
```

Then verify the npm cache and retry. Since the project has no third-party runtime packages, a persistent dependency-resolution error may indicate a local npm configuration issue or a damaged lock file.

### `npm run check` fails

The output identifies a JavaScript file, required release file, or package metadata mismatch. Fix the exact reported item. The project check does not compile or rewrite files.

### The CLI cannot find a script

Confirm the current directory and file path:

```bash
pwd
ls -l path/to/script.ozvx
node dist/cli.js run path/to/script.ozvx
```

The script path is relative to the current working directory, while imports are resolved relative to the script file.

### Permission errors in Termux

Avoid running npm as root. If you previously ran npm with elevated privileges and created root-owned cache files, restore ownership only for the affected directories. Keep the project inside Termux's home directory.

### The CLI command is not found after `npm link`

Check `npm prefix -g` and `which ozvyx`. Ensure the global npm `bin` directory is included in `PATH`, then restart the terminal.

### Git reports a missing or incorrect remote

Inspect the configured remotes:

```bash
git remote -v
```

Add or correct `origin` as needed:

```bash
git remote add origin https://github.com/mixailneAI/OzvyxScript.git
# or, if origin already exists:
git remote set-url origin https://github.com/mixailneAI/OzvyxScript.git
```

### A Git update produces conflicts

Use `git status` to identify conflicted files. Resolve each conflict in the editor, stage the chosen result, and continue the merge or rebase using the command Git reports.

## Installation checklist

Before writing or publishing scripts, verify the environment:

```bash
git --version
node --version
npm --version
pwd
ls -la
git status
git remote -v
npm run check
npm test
node dist/cli.js --version
node dist/cli.js --help
node dist/cli.js check examples/hello.ozvx
node dist/cli.js run examples/hello.ozvx
```

The repository should be clean unless you intentionally have local changes, Node.js should be 20 or newer, all checks should pass, and the example should print its greeting.

Continue with the [Quickstart](03-quickstart.md), or consult the [CLI Guide](06-cli.md) and [Error Guide](09-errors.md) when needed.

## Related documentation

[Quickstart](03-quickstart.md) · [CLI](06-cli.md) · [Migration](14-migration.md)

## Optional browser game host (1.1.0)

The core interpreter remains Node.js-based. To run the OzvyxGame demo, serve the repository root over HTTP rather than opening the page directly from `file://`:

```bash
python -m http.server 8000
```

Then visit `http://127.0.0.1:8000/examples/games/breakout/`. The demo uses browser ES modules and fetches `main.ozvx`; it is not launched by `ozvyx run`.
