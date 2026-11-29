# OzvyxScript Overview

OzvyxScript is a scripting language designed for practical use in automation, prototyping, data processing, and building small executable scenarios. Its core idea is to allow programmers to quickly express tasks in code without overloading the program text with service constructs and complex rules. The language should read as a sequence of clear actions while maintaining strict internal logic and predictable behavior.

## Introduction

Scripting languages are needed when results must be obtained without excessive preparation. OzvyxScript occupies the niche of a compact working tool: it is suitable for scenarios that run frequently, change quickly, and must remain understandable after a break. Such a language is useful in terminals, server tasks, educational projects, development automation, and integration environments where it is important to describe behavior with simple means.

Documentation is built as a reference base. It describes the purpose of the language, its principles, basic constructs, execution model, and development direction. The Russian and English parts of the repository are maintained in parallel to make the project convenient for both local work and public presentation on GitHub Pages.

## Purpose

OzvyxScript is used where expressiveness without heaviness is needed. Main areas of use:

- automation of file and text operations;
- data preparation for further processing;
- algorithm prototyping and idea testing;
- writing small command-line utilities;
- describing working scenarios around the repository;
- embedding scripts into applications through external APIs.

## Language Philosophy

OzvyxScript is based on several principles. The first principle is clarity. Code should show the author's intention, not hide it behind complex syntax. The second principle is moderation. The language should not require unnecessary structure from the author when a task can be solved with a few lines. The third principle is reproducibility. A script should have the same meaning when re-read, and errors should be tied to a specific location and cause.

Special attention is paid to the balance between flexibility and discipline. The language provides enough freedom for quick experiments but maintains rules that prevent code from turning into an unreadable set of commands. This makes OzvyxScript suitable not only for one-time scripts but also for scenarios that live longer than the original concept.

## Practical Character

OzvyxScript was created as a working tool, not an academic demonstration. Therefore, priority is given to things needed in daily practice: fast startup, small code volume, clear error messages, and the ability to gradually increase program complexity. Where a simple function suffices, a class should not be required. Where a short block is enough, a complex type system should not be imposed.

This approach lowers the entry barrier and allows focus on the task. The programmer first describes behavior, then clarifies details, and only then, if necessary, extracts repeating logic into modules and reusable blocks. This is the natural path of script development from a short command to a stable solution.

## Language Philosophy

OzvyxScript is built on several principles. The first principle is clarity. Code should reveal the author's intent, not hide it behind complex syntax. The second principle is moderation. The language should not demand unnecessary structure when a task can be solved in a few lines. The third principle is reproducibility. A script should carry the same meaning on re-reading, and errors should be tied to a specific location and cause.

Special attention is given to the balance between flexibility and discipline. The language provides enough freedom for quick experiments while preserving rules that prevent code from turning into an unreadable set of commands. This makes OzvyxScript suitable not only for throwaway scripts but also for scenarios that outlive their original purpose.

## Practical Character

OzvyxScript was created as a working tool, not an academic demonstration. Therefore, priority is given to things needed in daily practice: fast startup, small code volume, clear error messages, and the ability to gradually increase program complexity. Where a simple function suffices, a class should not be required. Where a short block is enough, a complex type system should not be imposed.

This approach lowers the entry barrier and allows the programmer to focus on the task. The programmer first describes behavior, then clarifies details, and only later, if necessary, extracts repeating logic into modules and reusable blocks. This is the natural path of script evolution from a short command to a stable solution.

## Basic Execution Model

A program in OzvyxScript is a sequence of expressions and declarations. The interpreter reads the source text, parses the constructs, builds an internal representation, and executes commands top to bottom. This execution style is familiar for scripting languages and suits fast scenarios where the shortest path from text to result matters more than lengthy startup preparation.

An important part of the execution model is the environment. The environment stores variables, functions, and available scopes. When a program calls a function or enters a block, new scope layers are created, isolating local names from the outer context. This allows writing functions without fear of accidentally overwriting global values.

## Executable Scenario

A typical OzvyxScript scenario consists of three parts: data preparation, core logic, and result output. This structure makes the code understandable even without additional explanation. At the beginning, the script receives initial values, then performs transformations, and finally shows the result or saves it to external storage.

The simplest script may look like this:

```ozvx
let message = "Ozvyx"
print("Hello, " + message)
```

Even in this short fragment, the basic idea of the language is visible: declare a value, bind it to a name, and use that name in a useful action. As the script grows, variables, functions, conditions, and collections appear in place of simple lines, but the style remains the same — code should keep a direct meaning.

## Lexical Structure

Source text in OzvyxScript consists of identifiers, literals, operators, delimiters, and keywords. The language lexicon is designed so that constructs are easy to read and do not require rare symbols for basic operations. Variable and function names should be meaningful, and syntactic elements should visually separate one construct from another.

## Identifiers

Identifiers are used for names of variables, functions, modules, and other entities. A name must start with a letter or underscore and may contain letters, digits, and underscores. This format is familiar to most developers and works well with automated code processing tools.

It is recommended to choose names that describe the purpose of the object. The name `count` is better than the faceless `c`, `userName` is better than the abbreviation `un`, and `formatDate` is better than the abstract `doIt`. The clearer the names, the less effort is required to understand the script. This is especially important in documentation and examples, where the reader quickly forms a first impression of the language.

## Data Types

The type system in OzvyxScript relies on basic value categories: numbers, strings, booleans, lists, dictionaries, and special absence values. This set covers most scripting tasks and provides convenient work with text, numbers, collections, and computation results.

Numbers are used for arithmetic, indexes, counters, and measurements. Strings are used for text, messages, file names, and data obtained from external sources. Booleans are needed for conditions and checks. Lists are convenient for ordered sequences, and dictionaries — for key-value pairs when fast access by name is needed.

## Working with Values

Every value in a program has a meaning determined by its context of use. The same number can be a counter, an index, an identifier, or a computation result. Therefore, in the language, not only the magnitude itself matters but also the place where it appears. The same applies to strings: a string can be a message text, a path, a dictionary key, or part of a template.

This approach allows writing compact code without excessive formalization. At the same time, the script author retains responsibility for correct data interpretation. The language provides convenient mechanisms for storing and passing values, but the logic of using those values is described explicitly in the program.

## Variables and Scopes

Variables allow saving computation results and using them later. A variable declaration binds a name to a value. After that, the name can be used in expressions, function arguments, and conditions. This mechanism makes code reusable and eliminates repeated computation of the same values.

Scopes define where a name is available for reading and modification. The global scope is visible throughout the script; local scopes are created by functions and blocks. This allows splitting a program into independent parts. Good practice is to keep variables as close as possible to the place of their use and not make values global if they are needed only inside one function.

## Functions

Functions are the primary way to structure logic. A function accepts arguments, executes a body, and returns a result. It allows naming a repeating action and calling it in different places of the program. This reduces duplication, simplifies bug fixing, and makes script behavior more predictable.

Example of a function:

```ozvx
fn greet(name) {
  return "Hello, " + name
}

print(greet("Ozvyx"))
```

A function is useful when it has one clear responsibility. If a function does too many things, it should be split into several smaller ones. This style helps read code and quickly find the place where a specific decision is made.

## Control Flow Constructs

Control flow constructs allow changing the execution order of a program. Conditions choose a behavior branch based on data. Loops repeat actions over sequence elements or until a desired result is reached. Returning from a function completes the current call and passes the result outward.

Conditions should be simple to read. If a check becomes too long, it is better to extract it into a variable or a function with a meaningful name. Then the main program logic remains as short statements, and the details of the check are hidden behind a meaningful name. This is especially important in scripts where checking data presence, value format, and environment state is frequent.

## Collections

Lists and dictionaries provide the ability to work with sets of values. A list stores elements in a defined order and allows access by index. A dictionary stores key-value pairs and is convenient where access is needed by name rather than by numeric position. Together, these structures cover a significant part of data processing tasks.

Collections work well with functions. A function can accept a list, transform its elements, filter values, and return a new result. This style makes code compact and expressive. At the same time, it is important to maintain predictability: it is better to modify data explicitly than to hide modifications deep inside side-effect calls.

## Integration with JavaScript and TypeScript

OzvyxScript is designed to interact with the JavaScript and TypeScript ecosystem. This means it can be used as a scripting layer inside applications, launched from a Node.js environment, and connected to build tools. This approach allows applying the language where JavaScript infrastructure already exists.

Integration is useful in several scenarios. The first scenario is embedding executable scripts into an application. The second is automating builds and service tasks. The third is using the language as an intermediate layer between a user's description of an action and the actual execution of the operation in the application. In all cases, it is important to maintain clean boundaries between the script and external code.

## Security

A scripting language executed inside an application must consider security questions. A program should not gain access to data and operations it does not need. Access separation, control of built-in functions, and careful work with external resources are mandatory parts of designing an execution environment.

Security is also related to predictability. Code should execute the same way with the same input data, and potentially dangerous actions should be explicitly expressed. This reduces the risk of accidental modification of important data and simplifies incident investigation if something goes wrong during execution.

## Performance

For a scripting language, performance consists of several factors: startup speed, efficiency of basic operations, the cost of parsing source text, and memory management convenience. In most practical scenarios, fast startup and low latency to obtaining a result matter more than peak speed of long computations.

Therefore, optimization in OzvyxScript should target short scenarios, frequent calls, and simple operations. If a script works with large data, its structure should be transparent: unnecessary object copying, hidden loops, and tangled calls increase execution time and complicate diagnostics. Simple code often turns out faster than complex code with non-obvious overhead.

## Tools and Environment

A language does not exist by itself but within an environment. The environment includes the interpreter, command line, files, environment variables, and launch tools. The more smoothly these parts work, the more pleasant it is to use the language in everyday tasks. Therefore, unified naming rules, stable repository structure, and predictable command behavior are of great importance.

In the context of GitHub Pages, the documentation environment also matters. The site should open without a Jekyll build, correctly serve Russian and English sections, and be suitable for quick updates. For this, an `index.html` file is used at the repository root, and a `.nojekyll` service file disables unnecessary processing by Pages.

## Documentation

Documentation is part of the language. It should be written so that the reader can quickly understand the project purpose, install the environment, and move to their first programs. Good documentation does not overload with details at the start but provides enough information for a confident beginning.

Russian documentation is in the `Russian-Docs` folder, English — in the `English-Docs` folder. Each document has a clear topic: overview, installation, quickstart, and further sections. This allows the reader to choose the desired level of immersion and not read the entire volume sequentially if only a specific answer is needed.

## Terminology

For consistency, the following terms are used:

- script — a program in OzvyxScript;
- interpreter — the component that parses and executes code;
- expression — a construct that returns a value;
- declaration — a construct that introduces a name or entity;
- function — a named block of logic with the ability to be called;
- module — a logically connected part of a program or library;
- environment — the execution context, including variables and available functions;
- scope — the part of a program where a name is available for use;
- value — data stored in a variable or returned by an expression;
- collection — a structure that stores multiple values in one object.

This terminology is applied in all project documents and should be preserved when translating to English. A unified dictionary reduces the risk of misunderstanding and makes the documentation professional and consistent.
