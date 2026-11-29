<!-- NOTE: README.md is generated from src/README.md -->

# @codemirror/lang-rust [![NPM version](https://img.shields.io/npm/v/@codemirror/lang-rust.svg)](https://www.npmjs.org/package/@codemirror/lang-rust)

[ [**WEBSITE**](https://codemirror.net/) | [**ISSUES**](https://code.haverbeke.berlin/codemirror/dev/issues) | [**FORUM**](https://discuss.codemirror.net/c/next/) | [**CHANGELOG**](https://code.haverbeke.berlin/codemirror/lang-rust/src/branch/main/CHANGELOG.md) ]

This package implements Rust language support for the
[CodeMirror](https://codemirror.net/) code editor.

The [project page](https://codemirror.net/) has more information, a
number of [examples](https://codemirror.net/examples/) and the
[documentation](https://codemirror.net/docs/).

This code is released under an
[MIT license](https://code.haverbeke.berlin/codemirror/lang-rust/tree/main/LICENSE).

We aim to be an inclusive, welcoming community. To make that explicit,
we have a [code of
conduct](http://contributor-covenant.org/version/1/1/0/) that applies
to communication around the project.

## Exercism's fork

This is Exercism's fork of
[@codemirror/lang-rust](https://github.com/codemirror/lang-rust). It is
published as `@exercism/codemirror-lang-rust`, and powers the Rust editor
on [exercism.org](https://exercism.org). Our changes live on the
`exercism` branch. The `main` branch follows upstream.

The fork adds autocompletion:

- Keywords, primitive types, prelude names (such as `Option`, `Some`
  and `Iterator`) and common `std` types (such as `HashMap`).
- The standard macros (such as `println!`, `vec!` and `assert_eq!`), as
  snippets.
- Snippets for functions, structs, enums, traits, impl blocks, `if`,
  `if let`, `match`, loops, closures and test modules.
- Names declared in the file, where they are in scope: functions,
  structs, enums, traits, constants, modules, `use` imports, macros,
  generic parameters, parameters, `let` bindings (after the `let`), and
  names bound by `for`, `match`, `if let`, `while let` and closures.
- Fields, methods and common `std` methods after a `.`.
- Enum variants and associated functions after `Type::` and `Self::`.

Completion offers nothing inside strings and comments, or where you declare a new name.

To use it, install it from npm:

```
npm install @exercism/codemirror-lang-rust
```

To build and test it from a checkout, run `npm install` and then `npm test`. The install builds the package.

## Usage

```javascript
import {EditorView, basicSetup} from "codemirror"
import {rust} from "@exercism/codemirror-lang-rust"

const view = new EditorView({
  parent: document.body,
  doc: `println!("Hello World!");`,
  extensions: [basicSetup, rust()]
})
```

## API Reference

@rust

@rustLanguage

@snippets

@localCompletionSource

@keywordCompletionSource

@builtins

@macros

@commonMethods
