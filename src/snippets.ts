import {Completion, snippetCompletion as snip} from "@codemirror/autocomplete"

/// A collection of Rust-related
/// [snippets](#autocomplete.snippet).
export const snippets: readonly Completion[] = [
  snip("fn ${name}(${params}) {\n\t${}\n}", {
    label: "fn",
    detail: "definition",
    type: "keyword"
  }),
  snip("fn ${name}(${params}) -> ${Type} {\n\t${}\n}", {
    label: "fn",
    detail: "definition with return type",
    type: "keyword"
  }),
  snip("pub fn ${name}(${params}) -> ${Type} {\n\t${}\n}", {
    label: "pub fn",
    detail: "public definition",
    type: "keyword"
  }),
  snip("fn ${name}(&self${params}) -> ${Type} {\n\t${}\n}", {
    label: "fn",
    detail: "method",
    type: "keyword"
  }),
  snip("struct ${Name} {\n\t${field}: ${Type},\n}", {
    label: "struct",
    detail: "definition",
    type: "keyword"
  }),
  snip("struct ${Name}(${Type});", {
    label: "struct",
    detail: "tuple struct",
    type: "keyword"
  }),
  snip("enum ${Name} {\n\t${Variant},\n}", {
    label: "enum",
    detail: "definition",
    type: "keyword"
  }),
  snip("trait ${Name} {\n\t${}\n}", {
    label: "trait",
    detail: "definition",
    type: "keyword"
  }),
  snip("impl ${Type} {\n\t${}\n}", {
    label: "impl",
    detail: "block",
    type: "keyword"
  }),
  snip("impl ${Trait} for ${Type} {\n\t${}\n}", {
    label: "impl",
    detail: "trait for type",
    type: "keyword"
  }),
  snip("let ${name} = ${value};", {
    label: "let",
    detail: "binding",
    type: "keyword"
  }),
  snip("let mut ${name} = ${value};", {
    label: "let mut",
    detail: "mutable binding",
    type: "keyword"
  }),
  snip("if ${condition} {\n\t${}\n}", {
    label: "if",
    detail: "block",
    type: "keyword"
  }),
  snip("if ${condition} {\n\t${}\n} else {\n\t${}\n}", {
    label: "if",
    detail: "/ else block",
    type: "keyword"
  }),
  snip("if let ${Some(x)} = ${value} {\n\t${}\n}", {
    label: "if let",
    detail: "pattern block",
    type: "keyword"
  }),
  snip("match ${value} {\n\t${pattern} => ${},\n}", {
    label: "match",
    detail: "expression",
    type: "keyword"
  }),
  snip("for ${item} in ${iter} {\n\t${}\n}", {
    label: "for",
    detail: "loop",
    type: "keyword"
  }),
  snip("while ${condition} {\n\t${}\n}", {
    label: "while",
    detail: "loop",
    type: "keyword"
  }),
  snip("while let ${Some(x)} = ${value} {\n\t${}\n}", {
    label: "while let",
    detail: "pattern loop",
    type: "keyword"
  }),
  snip("loop {\n\t${}\n}", {
    label: "loop",
    detail: "infinite loop",
    type: "keyword"
  }),
  snip("|${params}| ${}", {
    label: "closure",
    detail: "|params| body",
    type: "keyword"
  }),
  snip("#[derive(${Debug})]", {
    label: "derive",
    detail: "attribute",
    type: "keyword"
  }),
  snip("#[cfg(test)]\nmod tests {\n\tuse super::*;\n\n\t#[test]\n\tfn ${name}() {\n\t\t${}\n\t}\n}", {
    label: "mod tests",
    detail: "test module",
    type: "keyword"
  }),
  snip("#[test]\nfn ${name}() {\n\t${}\n}", {
    label: "test",
    detail: "test function",
    type: "keyword"
  })
]
