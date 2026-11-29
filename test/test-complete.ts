import {EditorState} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext, CompletionResult, CompletionSource} from "@codemirror/autocomplete"
import {rustLanguage, localCompletionSource, keywordCompletionSource} from "@exercism/codemirror-lang-rust"
import ist from "ist"

// The last `|` in the document marks the cursor.
function get(source: CompletionSource, doc: string, explicit = false) {
  let cur = doc.lastIndexOf("|")
  doc = doc.slice(0, cur) + doc.slice(cur + 1)
  let state = EditorState.create({doc, selection: {anchor: cur}, extensions: [rustLanguage]})
  // The editor parses in the background. Finish the parse, and apply an
  // empty transaction so that the state holds the full tree. Otherwise the
  // result will depend on how fast the machine is.
  ensureSyntaxTree(state, doc.length, 5000)
  state = state.update({}).state
  return source(new CompletionContext(state, cur, explicit)) as CompletionResult | null
}

function labels(result: CompletionResult | null) {
  return result ? result.options.map(o => o.label).sort() : []
}

function local(doc: string, explicit = false) {
  return labels(get(localCompletionSource, doc, explicit))
}

function has(list: string[], ...names: string[]) {
  for (let n of names) ist(list.indexOf(n), -1, ">")
}

function lacks(list: string[], ...names: string[]) {
  for (let n of names) ist(list.indexOf(n), -1)
}

const clock = `use std::fmt;

#[derive(Eq, PartialEq, Debug)]
pub struct Clock {
    minutes: i32,
}

impl fmt::Display for Clock {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let hours = self.minutes / 60;
        let mins = self.minutes % 60;
        write!(f, "{hours:02}:{mins:02}")
    }
}

impl Clock {
    pub fn new(hour: i32, minute: i32) -> Self {
        Clock::build(hour * 60 + minute)
    }

    fn build(minutes: i32) -> Self {
        let mut mins = minutes;
        while mins < 0 {
            mins += 1440;
        }
        Clock {
            minutes: mins % 1440,
        }
    }
}
`

function at(doc: string, after: string, insert: string) {
  let i = doc.indexOf(after) + after.length
  return doc.slice(0, i) + insert + doc.slice(i)
}

describe("local completion", () => {
  it("completes top-level items everywhere", () => {
    let l = local("fn helper() {}\nstruct Point { x: i32 }\nenum Shape { Circle }\ntrait Area {}\n" +
                  "const LIMIT: u32 = 3;\nfn main() { h| }")
    has(l, "helper", "Point", "Shape", "Area", "LIMIT", "main")
  })

  it("completes items declared later in the file", () => {
    has(local("fn main() { he| }\nfn helper() {}"), "helper")
  })

  it("completes parameters inside their function only", () => {
    has(local("fn add(left: u64, right: u64) -> u64 { l| }"), "left", "right")
    lacks(local("fn add(left: u64) -> u64 { left }\nfn other() { l| }"), "left")
  })

  it("completes names from destructured parameters", () => {
    has(local("fn f((a, b): (i32, i32), Point { x, .. }: Point) { a| }"), "a", "b", "x")
  })

  it("completes let bindings after they are declared", () => {
    let l = local(at(clock, "let hours = self.minutes / 60;\n", "        h|\n"))
    has(l, "hours", "f")
    lacks(l, "mins", "minute")
  })

  it("does not complete a let binding from another function", () => {
    lacks(local(at(clock, "Clock::build(hour * 60 + minute)", "; m|")), "mins", "hours")
    has(local(at(clock, "Clock::build(hour * 60 + minute)", "; m|")), "minute")
  })

  it("completes names bound in for loops inside the loop body", () => {
    let doc = "fn f(s: &str) {\n    for (i, ch) in s.chars().enumerate() { c| }\n    x\n}"
    has(local(doc), "i", "ch", "s")
    lacks(local(doc.replace(" c| }", " }").replace("    x", "    c|")), "ch")
  })

  it("completes names bound in match arms", () => {
    let l = local("fn f(o: Option<u8>) -> u8 { match o { Some(n) => n|, None => 0 } }")
    has(l, "n", "o")
    lacks(l, "None", "Some")
  })

  it("completes names bound by if let in its block only", () => {
    let doc = "fn f(o: Option<u8>) { if let Some(v) = o { v| } else { } }"
    has(local(doc), "v")
    lacks(local(doc.replace("{ v| } else { }", "{ } else { v| }")), "v")
  })

  it("completes closure parameters", () => {
    has(local("fn f() { let g = |acc, mut x: i32| a|; }"), "acc", "x")
  })

  it("completes generic type parameters", () => {
    has(local("fn largest<T: PartialOrd>(list: &[T]) -> &T { let x: T| }"), "T")
  })

  it("completes names imported with use", () => {
    has(local("use std::collections::{HashMap, HashSet};\nfn f() { H| }"), "HashMap", "HashSet")
  })

  it("completes macros defined in the file", () => {
    has(local("macro_rules! square { ($x:expr) => { $x * $x }; }\nfn f() { sq| }"), "square!")
  })

  it("completes inside macro arguments", () => {
    has(local("fn f(count: u32) { println!(\"{}\", c|); }"), "count")
  })

  it("does not complete inside strings or comments", () => {
    ist(get(localCompletionSource, "fn f(name: &str) { let s = \"n|\"; }"), null)
    ist(get(localCompletionSource, "fn f(name: &str) { // n|\n}"), null)
    ist(get(localCompletionSource, "fn f(name: &str) { /* n| */ }"), null)
  })

  it("does not complete a name that is being declared", () => {
    ist(get(localCompletionSource, "fn f(name: &str) { let n| = 1; }"), null)
    ist(get(localCompletionSource, "fn na|() {}"), null)
    ist(get(localCompletionSource, "struct Po| {}"), null)
  })

  it("completes fields and methods after a dot", () => {
    let l = local(at(clock, "Clock::build(hour * 60 + minute)", "; self.|"))
    has(l, "minutes", "fmt", "iter", "len")
    lacks(l, "new", "build", "hour")
  })

  it("completes enum variants after the enum's name", () => {
    let l = local("enum Direction { North, East(u8), South { x: i8 } }\nfn f() { Direction::| }")
    ist(l.join(" "), "East North South")
  })

  it("completes associated functions after the type's name and after Self", () => {
    has(local(at(clock, "Clock::build(hour * 60 + minute)", "; Clock::|")), "new", "build")
    has(local(at(clock, "Clock::build(hour * 60 + minute)", "; Self::b|")), "build", "new")
  })

  it("offers nothing after an unknown path", () => {
    ist(get(localCompletionSource, "fn f() { std::| }"), null)
  })

  it("only completes without a word when explicit", () => {
    ist(get(localCompletionSource, "fn f(a: u8) { | }"), null)
    has(local("fn f(a: u8) { | }", true), "a", "f")
  })
})

describe("keyword completion", () => {
  function kw(doc: string, explicit = false) {
    return labels(get(keywordCompletionSource, doc, explicit))
  }

  it("completes keywords, types, prelude names and macros", () => {
    has(kw("fn f() { p| }"), "pub", "match", "i32", "String", "Option", "Some", "Iterator", "println!", "vec!",
        "HashMap")
  })

  it("includes snippets", () => {
    has(kw("fn f() { f| }"), "fn", "for", "if let", "match", "struct", "impl", "mod tests")
  })

  it("does not complete inside strings or comments", () => {
    ist(get(keywordCompletionSource, "fn f() { let s = \"m|\"; }"), null)
    ist(get(keywordCompletionSource, "// m|"), null)
  })

  it("does not complete after a dot or a path", () => {
    ist(get(keywordCompletionSource, "fn f(v: Vec<u8>) { v.l| }"), null)
    ist(get(keywordCompletionSource, "fn f() { std::m| }"), null)
  })
})
