# CLI and Command Line

[Russian version](../Russian-Docs/06-cli.md) · [Project README](../README.md)

## Contents

- [Running the CLI](#running-the-cli)
- [Version and help](#version-and-help)
- [Running a script](#running-a-script)
- [Checking syntax](#checking-syntax)
- [Error handling](#error-handling)
- [Global installation](#global-installation)
- [Paths and working directories](#paths-and-working-directories)
- [Standard streams](#standard-streams)
- [Batch execution](#batch-execution)
- [Development commands](#development-commands)
- [Editor integration](#editor-integration)
- [Troubleshooting](#troubleshooting)
- [Complete example](#complete-example)

## Running the CLI

The command-line entry point is `dist/cli.js`. From a repository checkout, run it with Node.js:

```bash
node dist/cli.js --help
```

After `npm link`, the same entry point can be invoked as `ozvyx` from any directory.

## Version and help

Print the version declared in `package.json`:

```bash
node dist/cli.js --version
```

Show the supported commands:

```bash
node dist/cli.js --help
```

The CLI also supports the short forms `-v` and `-h`.

## Running a script

Use `run` followed by exactly one file path:

```bash
node dist/cli.js run examples/hello.ozvx
```

The CLI reads the file as UTF-8 and executes it. The script's base directory is used to resolve its relative imports.

A small script might look like this:

```ozvx
let message = "CLI test"
print(message)
```

## Checking syntax

Use `check` to tokenize and parse the file without executing its statements:

```bash
node dist/cli.js check examples/hello.ozvx
```

If the syntax is valid, the CLI prints `Синтаксис корректен`. If parsing fails, it prints the formatted error and exits with a non-zero status.

## Error handling

When the script runs successfully, the CLI exits with status code `0`. A file read error, syntax error, or runtime error produces a non-zero exit code. OzvyxScript errors are formatted with a file and line when available; unexpected host errors are printed as CLI errors rather than silently ignored.

You can redirect standard output and standard error separately:

```bash
node dist/cli.js run examples/hello.ozvx > output.txt
node dist/cli.js run examples/hello.ozvx 2> errors.txt
```

## Global installation

From a local checkout, link the package into the global npm command directory:

```bash
npm link
```

Then use:

```bash
ozvyx --version
ozvyx run examples/hello.ozvx
ozvyx check examples/hello.ozvx
```

Find the executable and npm's global prefix with:

```bash
which ozvyx
npm prefix -g
```

The directory containing global npm binaries must be present in `PATH`.

## Paths and working directories

A script path is resolved relative to the shell's current working directory. Its imports are resolved relative to the script file's directory. These two rules are intentionally different:

```bash
cd ~/work
node ~/OzvyxScript/dist/cli.js run ./scripts/report.ozvx
```

If `report.ozvx` imports `./helpers.ozvx`, the import is looked up beside `report.ozvx`, not beside the shell's current directory.

## Standard streams

The CLI uses the process standard streams. `print` writes to standard output, `input` reads from standard input, and errors are written to standard error.

```bash
node dist/cli.js run script.ozvx > output.txt 2> errors.txt
```

Shell pipelines and redirection can be used to connect OzvyxScript to other command-line tools. Input behavior depends on what the script reads through the `input` built-in.

## Batch execution

The shell can run several script files in sequence:

```bash
for file in examples/*.ozvx; do
  node dist/cli.js run "$file" || break
done
```

To find scripts recursively:

```bash
find examples -name '*.ozvx' -exec node dist/cli.js check {} \;
```

Use `check` first when the goal is to validate syntax rather than execute every script. Use `run` only when execution and any associated I/O are intended.

## Development commands

From the repository root:

```bash
npm run check
npm run build
npm run test:cases
npm run test:interpreter
npm run test:examples
npm test
```

`build` runs project checks; there is no transpilation or file-generation stage. `npm test` executes all checks and test suites. There are no `--debug` or `--log` CLI flags, and the CLI does not expose extra script arguments in v1.0.

## Editor integration

An editor task can run the currently open `.ozvx` file. For Visual Studio Code, a simple `.vscode/tasks.json` can be:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Run OzvyxScript",
      "type": "shell",
      "command": "node dist/cli.js run ${file}",
      "problemMatcher": []
    },
    {
      "label": "Check OzvyxScript",
      "type": "shell",
      "command": "node dist/cli.js check ${file}",
      "problemMatcher": []
    }
  ]
}
```

Ensure the editor opens the repository root as the workspace so the relative CLI path is correct.

## Troubleshooting

### The CLI command is not found

If `ozvyx` is unavailable after `npm link`, check `npm prefix -g`, `which ozvyx`, and `PATH`. You can always bypass the global link with `node /path/to/OzvyxScript/dist/cli.js ...`.

### The file cannot be found

Check the current working directory and the file name:

```bash
pwd
ls -la
```

Use a path relative to the current directory or an absolute path.

### The script fails during import

Imports are resolved relative to the importing file. Check the relative path and ensure the target module exists and exports the requested names. The interpreter detects circular imports.

### The script reports a syntax error

Run `check` and open the reported file at the indicated line:

```bash
node dist/cli.js check path/to/script.ozvx
```

Compare the construct with the [Syntax Reference](07-syntax-reference.md).

### The script reports a runtime error

Read the error message and source location. If a function call stack is shown, use it to trace the nested call path. See the [Error Guide](09-errors.md).

## Complete example

Create `demo.ozvx`:

```ozvx
let project = "OzvyxScript"
let version = 1

fn describe(name, currentVersion) {
  return name + " v" + currentVersion
}

print(describe(project, version))
```

Check and run it:

```bash
node dist/cli.js check demo.ozvx
node dist/cli.js run demo.ozvx
```

This is the usual CLI workflow: create a source file, validate its syntax, execute it, and inspect the result.

## Related documentation

[Installation](02-installation.md) · [Errors and diagnostics](09-errors.md) · [Changelog](13-changelog.md)

## Script arguments in 1.1.0

Pass program arguments after `--`. The separator is consumed by the CLI and the remaining values are strings:

```bash
ozvyx run app.ozvx -- input.json output.json
```

```ozvx
import env
print(env.args)
let input_file = env.arg(0, "input.json")
let output_file = env.arg(1, "output.json")
```

`env.args` is a List. `env.arg(index, default = null)` requires a non-negative integer index and returns the selected string or the optional fallback. `check` does not accept script arguments. Existing `run` and `check` calls without `--` remain compatible.
