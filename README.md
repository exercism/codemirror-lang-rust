<!-- NOTE: README.md is generated from src/README.md -->

# @codemirror/lang-rust [![NPM version](https://img.shields.io/npm/v/@codemirror/lang-rust.svg)](https://www.npmjs.org/package/@codemirror/lang-rust)

## Exercism's fork

This is Exercism's fork of [@codemirror/lang-rust](https://code.haverbeke.berlin/codemirror/lang-rust).
Exercism uses it in the Rust editor on [exercism.org](https://exercism.org).
It is published on npm as `@exercism/codemirror-lang-rust`.
Our changes are on the `exercism` branch, and the `main` branch follows upstream.
Below this section, the README is upstream's.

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

### Install

```
npm install @exercism/codemirror-lang-rust
```

### Building and testing

To build and test it from a checkout, run `npm install` (which also builds the package), then `npm test`.

### Contributing

Contributions to this fork follow the Exercism [Code of Conduct](https://exercism.org/docs/using/legal/code-of-conduct).
Please read about how to [contribute to Exercism](https://exercism.org/docs/building).

---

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

<dl>
<dt id="user-content-rust">
  <code><strong><a href="#user-content-rust">rust</a></strong>() → <a href="https://codemirror.net/docs/ref#language.LanguageSupport">LanguageSupport</a></code></dt>

<dd><p>Rust language support. Includes snippet, keyword and local name completion.</p>
</dd>
<dt id="user-content-rustlanguage">
  <code><strong><a href="#user-content-rustlanguage">rustLanguage</a></strong>: <a href="https://codemirror.net/docs/ref#language.LRLanguage">LRLanguage</a></code></dt>

<dd><p>A syntax provider based on the <a href="https://code.haverbeke.berlin/lezer/rust">Lezer Rust
parser</a>, extended with
highlighting and indentation information.</p>
</dd>
<dt id="user-content-snippets">
  <code><strong><a href="#user-content-snippets">snippets</a></strong>: readonly <a href="https://codemirror.net/docs/ref#autocomplete.Completion">Completion</a>[]</code></dt>

<dd><p>A collection of Rust-related snippets.</p>
</dd>
<dt id="user-content-localcompletionsource">
  <code><strong><a href="#user-content-localcompletionsource">localCompletionSource</a></strong>: <a href="https://codemirror.net/docs/ref#autocomplete.CompletionSource">CompletionSource</a></code></dt>

<dd><p>Completion source that looks up names declared in Rust code. It offers names in scope at the cursor, fields and methods after <code>.</code>, and variants and associated functions after <code>Type::</code>.</p>
</dd>
<dt id="user-content-keywordcompletionsource">
  <code><strong><a href="#user-content-keywordcompletionsource">keywordCompletionSource</a></strong>: <a href="https://codemirror.net/docs/ref#autocomplete.CompletionSource">CompletionSource</a></code></dt>

<dd><p>Completion source for Rust's keywords, built-in and prelude names, standard macros and snippets. It stays quiet inside strings and comments, after <code>.</code> and in <code>::</code> paths.</p>
</dd>
<dt id="user-content-builtins">
  <code><strong><a href="#user-content-builtins">builtins</a></strong>, <strong><a href="#user-content-builtins">macros</a></strong>, <strong><a href="#user-content-builtins">commonMethods</a></strong>: readonly <a href="https://codemirror.net/docs/ref#autocomplete.Completion">Completion</a>[]</code></dt>

<dd><p>The fixed lists behind the completion sources.</p>
</dd>
</dl>
