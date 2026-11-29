import {EditorState} from "@codemirror/state"
import {foldable, getIndentation, ensureSyntaxTree} from "@codemirror/language"
import {rustLanguage} from "@exercism/codemirror-lang-rust"
import ist from "ist"
import {readdirSync, readFileSync} from "fs"
import {join, dirname} from "path"
import {fileURLToPath} from "url"

// The files in cases/ are example solutions from the Exercism Rust track
// (https://github.com/exercism/rust, MIT licence).
const caseDir = join(dirname(fileURLToPath(import.meta.url)), "cases")

function state(doc: string) {
  let s = EditorState.create({doc, extensions: [rustLanguage]})
  // The editor parses in the background. Finish the parse, and apply an
  // empty transaction so that the state holds the full tree.
  ensureSyntaxTree(s, doc.length, 5000)
  return s.update({}).state
}

describe("rust language", () => {
  for (let file of readdirSync(caseDir).filter(f => f.endsWith(".rs"))) {
    it(`parses ${file} with no errors`, () => {
      let doc = readFileSync(join(caseDir, file), "utf8")
      let bad = -1
      rustLanguage.parser.parse(doc).iterate({enter: n => { if (bad < 0 && n.type.isError) bad = n.from }})
      ist(bad, -1)
    })
  }

  it("folds blocks", () => {
    let s = state("fn main() {\n    let x = 1;\n}\n")
    let range = foldable(s, 0, 11)
    ist(range && s.sliceDoc(range.from, range.to), "\n    let x = 1;\n")
  })

  it("folds block comments", () => {
    let s = state("/* one\n   two */\nfn f() {}")
    let range = foldable(s, 0, 6)
    ist(range && s.sliceDoc(range.from, range.to), " one\n   two ")
  })

  it("indents inside blocks", () => {
    let s = state("fn main() {\n\n}")
    ist(getIndentation(s, 12), 2)
  })

  it("indents match arms", () => {
    let s = state("fn f(x: u8) {\n    match x {\n\n    }\n}")
    ist(getIndentation(s, 28), 6)
  })
})
