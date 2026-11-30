import {NodeWeakMap, SyntaxNode} from "@lezer/common"
import {syntaxTree} from "@codemirror/language"
import {Completion, CompletionContext, CompletionResult, CompletionSource,
        snippetCompletion as snip} from "@codemirror/autocomplete"
import {Text} from "@codemirror/state"
import {snippets} from "./snippets"
import {completeWords} from "./complete-words"
import {onlyAtCursor} from "./typed-word"

const kw = (type: string, detail?: string) => (label: string): Completion =>
  detail ? {label, type, detail} : {label, type}

const keywordNames = "as async await break const continue crate dyn else enum extern false fn for if " +
  "impl in let loop match mod move mut pub ref return self Self static struct super trait true type " +
  "unsafe use where while"

/// Rust's keywords, primitive types and the names a program can use
/// without importing them (the prelude), plus some common types from
/// `std`.
export const builtins: readonly Completion[] = [
  ...keywordNames.split(" ").map(kw("keyword")),
  ...("i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str").split(" ").map(kw("type")),
  ...("String Vec Option Result Box").split(" ").map(kw("type", "prelude")),
  ...("Some None Ok Err").split(" ").map(kw("enum", "prelude")),
  ...("Clone Copy Debug Default Drop Eq PartialEq Ord PartialOrd Hash Iterator IntoIterator " +
      "DoubleEndedIterator ExactSizeIterator Extend FromIterator From Into TryFrom TryInto AsRef AsMut " +
      "ToString ToOwned Fn FnMut FnOnce Sized Send Sync").split(" ").map(kw("interface", "prelude")),
  ...("HashMap HashSet BTreeMap BTreeSet VecDeque BinaryHeap").split(" ").map(kw("type", "std::collections")),
  ...("Rc RefCell Cell Arc Mutex Ordering Display Formatter").split(" ").map(kw("type", "std")),
  ...("std core alloc").split(" ").map(kw("namespace"))
]

const macro = (template: string, label: string) => snip(template, {label, type: "function", detail: "macro"})

/// Completions for the macros in the standard library that programs
/// use most.
export const macros: readonly Completion[] = [
  macro("println!(\"${}\")", "println!"),
  macro("print!(\"${}\")", "print!"),
  macro("eprintln!(\"${}\")", "eprintln!"),
  macro("eprint!(\"${}\")", "eprint!"),
  macro("format!(\"${}\")", "format!"),
  macro("write!(${f}, \"${}\")", "write!"),
  macro("writeln!(${f}, \"${}\")", "writeln!"),
  macro("vec![${}]", "vec!"),
  macro("panic!(\"${}\")", "panic!"),
  macro("assert!(${})", "assert!"),
  macro("assert_eq!(${left}, ${right})", "assert_eq!"),
  macro("assert_ne!(${left}, ${right})", "assert_ne!"),
  macro("debug_assert!(${})", "debug_assert!"),
  macro("matches!(${value}, ${pattern})", "matches!"),
  macro("dbg!(${})", "dbg!"),
  macro("todo!()", "todo!"),
  macro("unimplemented!()", "unimplemented!"),
  macro("unreachable!()", "unreachable!")
]

/// Methods from the standard library that are common enough to offer
/// after a `.`, whatever the type of the value before it.
export const commonMethods: readonly Completion[] = (
  "abs all any as_bytes as_ref as_str binary_search bytes chain char_indices chars chunks clone cloned " +
  "cmp collect contains contains_key copied count dedup ends_with entry enumerate eq expect extend " +
  "filter filter_map find first flat_map flatten fold for_each get get_mut insert into_iter is_alphabetic " +
  "is_ascii_digit is_digit is_empty is_err is_none is_numeric is_ok is_some is_whitespace iter iter_mut " +
  "join keys last len lines map map_err max max_by_key min min_by_key next nth ok ok_or or_insert parse " +
  "peekable pop position pow product push push_str remove replace rev skip sort sort_by sort_by_key " +
  "sort_unstable split split_whitespace starts_with step_by sum take take_while to_ascii_lowercase " +
  "to_ascii_uppercase to_digit to_lowercase to_owned to_string to_uppercase to_vec trim unwrap unwrap_or " +
  "unwrap_or_default unwrap_or_else values windows zip"
).split(" ").map(kw("method", "std"))

// A declared name, offered while the cursor is between `from` and `to`.
type Def = {label: string, type: string, from: number, to: number}

// Names declared in a file that are reached through a value or a type:
// fields and methods after `.`, and variants and associated items after
// `Type::`.
type Members = {fields: Completion[], methods: Completion[], paths: {[type: string]: Completion[]}}

const ScopeNodes = new Set([
  "SourceFile", "Block", "DeclarationList",
  "FunctionItem", "ClosureExpression", "ImplItem", "TraitItem",
  "ForExpression", "MatchArm", "IfExpression", "WhileExpression"
])

const ItemTypes: {[name: string]: [string, string]} = {
  FunctionItem: ["BoundIdentifier", "function"],
  StructItem: ["TypeIdentifier", "class"],
  UnionItem: ["TypeIdentifier", "class"],
  EnumItem: ["TypeIdentifier", "enum"],
  TraitItem: ["TypeIdentifier", "interface"],
  TypeItem: ["TypeIdentifier", "type"],
  ConstItem: ["BoundIdentifier", "constant"],
  StaticItem: ["BoundIdentifier", "variable"],
  ModItem: ["BoundIdentifier", "namespace"],
  ExternCrateDeclaration: ["BoundIdentifier", "namespace"]
}

function name(doc: Text, node: SyntaxNode | null) {
  return node ? doc.sliceString(node.from, node.to) : ""
}

const isValueName = (name: string) => /^[a-z_]/.test(name)

// Collect the names bound by a pattern. Names that start with a capital
// letter, such as `None` in `match x { None => ... }`, refer to existing
// constants or variants, so they are skipped.
function patternNames(doc: Text, pattern: SyntaxNode, add: (name: string) => void) {
  if (pattern.name == "BoundIdentifier") {
    let label = name(doc, pattern)
    if (isValueName(label)) add(label)
  } else if (pattern.name != "MacroPattern" && pattern.name != "ScopedIdentifier") {
    for (let ch = pattern.firstChild; ch; ch = ch.nextSibling) patternNames(doc, ch, add)
  }
}

function isPattern(node: SyntaxNode) {
  return node.type.is("Pattern")
}

function typeParams(doc: Text, node: SyntaxNode, defs: Def[]) {
  let list = node.getChild("TypeParamList")
  if (!list) return
  for (let ch = list.firstChild; ch; ch = ch.nextSibling) {
    let id = ch.name == "TypeIdentifier" ? ch
      : ch.name == "ConstParameter" ? ch.getChild("BoundIdentifier")
      : ch.getChild("TypeIdentifier")
    if (id) defs.push({label: name(doc, id), type: ch.name == "ConstParameter" ? "constant" : "type",
                       from: node.from, to: node.to})
  }
}

function paramNames(doc: Text, list: SyntaxNode | null, scope: SyntaxNode, defs: Def[]) {
  if (!list) return
  for (let param of list.getChildren("Parameter")) {
    for (let ch = param.firstChild; ch; ch = ch.nextSibling) if (isPattern(ch)) {
      patternNames(doc, ch, label => defs.push({label, type: "variable", from: scope.from, to: scope.to}))
      break
    }
  }
}

// Names bound by `if let` and `while let`, which are visible in the
// first block only.
function letCondNames(doc: Text, node: SyntaxNode, defs: Def[]) {
  let block = node.getChild("Block")
  if (!block) return
  let lets: SyntaxNode[] = node.getChildren("LetDeclaration")
  let chain = node.getChild("LetChain")
  if (chain) lets = lets.concat(chain.getChildren("LetDeclaration"))
  for (let decl of lets) {
    for (let ch = decl.firstChild; ch; ch = ch.nextSibling) if (isPattern(ch)) {
      patternNames(doc, ch, label => defs.push({label, type: "variable", from: block!.from, to: block!.to}))
      break
    }
  }
}

function itemNames(doc: Text, scope: SyntaxNode, defs: Def[]) {
  for (let ch = scope.firstChild; ch; ch = ch.nextSibling) {
    let item = ItemTypes[ch.name]
    if (item) {
      let id = ch.getChild(item[0])
      if (id) defs.push({label: name(doc, id), type: item[1], from: scope.from, to: scope.to})
    } else if (ch.name == "MacroDefinition") {
      let id = ch.getChild("Identifier")
      if (id) defs.push({label: name(doc, id) + "!", type: "function", from: scope.from, to: scope.to})
    } else if (ch.name == "UseDeclaration") {
      let cur = ch.cursor()
      while (cur.next() && cur.from < ch.to) if (cur.name == "BoundIdentifier") {
        let label = doc.sliceString(cur.from, cur.to)
        defs.push({label, type: isValueName(label) ? "namespace" : "type", from: scope.from, to: scope.to})
      }
    } else if (ch.name == "LetDeclaration") {
      let decl = ch
      for (let p = decl.firstChild; p; p = p.nextSibling) if (isPattern(p)) {
        patternNames(doc, p, label => defs.push({label, type: "variable", from: decl.to, to: scope.to}))
        break
      }
    }
  }
}

const scopeCache = new NodeWeakMap<readonly Def[]>()

function getScope(doc: Text, node: SyntaxNode): readonly Def[] {
  let cached = scopeCache.get(node)
  if (cached) return cached
  let defs: Def[] = []
  switch (node.name) {
    case "SourceFile": case "Block":
      itemNames(doc, node, defs)
      break
    case "DeclarationList":
      // The items in an impl or trait body are reached through `Self::`
      // or `.`, so only a module body adds names to the scope.
      if (node.parent?.name == "ModItem") itemNames(doc, node, defs)
      break
    case "FunctionItem":
      typeParams(doc, node, defs)
      paramNames(doc, node.getChild("ParamList"), node, defs)
      break
    case "ClosureExpression":
      paramNames(doc, node.getChild("ParamList"), node, defs)
      break
    case "ImplItem": case "TraitItem":
      typeParams(doc, node, defs)
      break
    case "ForExpression": {
      let block = node.getChild("Block")
      for (let ch = node.firstChild; ch && block; ch = ch.nextSibling) if (isPattern(ch)) {
        patternNames(doc, ch, label => defs.push({label, type: "variable", from: block!.from, to: block!.to}))
        break
      }
      break
    }
    case "MatchArm":
      for (let ch = node.firstChild; ch; ch = ch.nextSibling) if (isPattern(ch)) {
        patternNames(doc, ch, label => defs.push({label, type: "variable", from: node.from, to: node.to}))
        break
      }
      break
    case "IfExpression": case "WhileExpression":
      letCondNames(doc, node, defs)
      break
  }
  scopeCache.set(node, defs)
  return defs
}

// The name of the type an impl block is for: `Clock` in both
// `impl Clock` and `impl fmt::Display for Clock`.
function implTarget(doc: Text, impl: SyntaxNode) {
  let body = impl.getChild("DeclarationList")
  for (let ch = body?.prevSibling; ch; ch = ch.prevSibling) {
    if (ch.name == "WhereClause") continue
    let id = ch.name == "TypeIdentifier" ? ch : ch.getChild("TypeIdentifier")
    if (!id && ch.name == "ScopedTypeIdentifier") id = ch.lastChild
    return id ? name(doc, id) : ""
  }
  return ""
}

const memberCache = new NodeWeakMap<Members>()

function getMembers(doc: Text, top: SyntaxNode): Members {
  let cached = memberCache.get(top)
  if (cached) return cached
  let fields: Completion[] = [], methods: Completion[] = [], paths: {[type: string]: Completion[]} = Object.create(null)
  let addPath = (type: string, option: Completion) => (paths[type] || (paths[type] = [])).push(option)
  let cur = top.cursor()
  while (cur.next()) {
    if (cur.name == "FieldDeclaration") {
      let id = cur.node.getChild("FieldIdentifier")
      if (id) fields.push({label: name(doc, id), type: "property"})
    } else if (cur.name == "EnumItem") {
      let enumName = name(doc, cur.node.getChild("TypeIdentifier"))
      let list = cur.node.getChild("EnumVariantList")
      if (list) for (let v of list.getChildren("EnumVariant"))
        addPath(enumName, {label: name(doc, v.getChild("Identifier")), type: "enum"})
    } else if (cur.name == "ImplItem" || cur.name == "TraitItem") {
      let owner = cur.name == "ImplItem" ? implTarget(doc, cur.node) : name(doc, cur.node.getChild("TypeIdentifier"))
      let body = cur.node.getChild("DeclarationList")
      if (body) for (let ch = body.firstChild; ch; ch = ch.nextSibling) {
        if (ch.name == "FunctionItem") {
          let label = name(doc, ch.getChild("BoundIdentifier"))
          let isMethod = !!ch.getChild("ParamList")?.getChild("SelfParameter")
          if (isMethod) methods.push({label, type: "method"})
          addPath(owner, {label, type: isMethod ? "method" : "function"})
        } else if (ch.name == "ConstItem") {
          addPath(owner, {label: name(doc, ch.getChild("BoundIdentifier")), type: "constant"})
        }
      }
    }
  }
  let result = {fields, methods, paths}
  memberCache.set(top, result)
  return result
}

function dedupe(options: Completion[]) {
  let seen = new Set<string>()
  return options.filter(o => !seen.has(o.label) && !!seen.add(o.label))
}

// Nodes where completion would only get in the way: inside literals and
// comments, and where the user is typing a new name.
const dontComplete = [
  "String", "RawString", "Char", "LineComment", "BlockComment", "Integer", "Float", "Lifetime",
  "BoundIdentifier", "FieldIdentifier"
]

const DefinitionParents = new Set(["StructItem", "UnionItem", "EnumItem", "TraitItem", "TypeItem",
                                   "AssociatedType", "TypeParamList", "EnumVariant", "MacroDefinition"])

const PatternParents = new Set(["MatchArm", "TuplePattern", "OrPattern", "SlicePattern"])

function inDontComplete(doc: Text, node: SyntaxNode) {
  if (dontComplete.indexOf(node.name) > -1) {
    // A field after `.` is a FieldIdentifier too, and is completed with members.
    if (node.name == "FieldIdentifier" && node.parent?.name == "FieldExpression") return false
    // A capitalised name in a pattern, such as `None` in a match arm,
    // refers to an existing constant or variant.
    if (node.name == "BoundIdentifier" && !isValueName(name(doc, node)) && node.parent &&
        PatternParents.has(node.parent.name)) return false
    return true
  }
  if ((node.name == "TypeIdentifier" || node.name == "Identifier") && node.parent &&
      DefinitionParents.has(node.parent.name)) return true
  for (let p: SyntaxNode | null = node; p; p = p.parent)
    if (p.name == "LineComment" || p.name == "BlockComment" || p.name == "String" || p.name == "RawString")
      return true
  return false
}

const Identifier = /^[\w\xa1-￿]*$/

// Describe what comes before the word being typed: a `.` (member access),
// a `Name::` path, or nothing.
function prefixOf(context: CompletionContext, wordFrom: number) {
  let before = context.state.sliceDoc(Math.max(0, wordFrom - 100), wordFrom)
  if (/(^|[^.])\.\s*$/.test(before)) return {kind: "member" as const, path: ""}
  let path = /(\w+)\s*::\s*$/.exec(before)
  if (path) return {kind: "path" as const, path: path[1]}
  if (/::\s*$/.test(before)) return {kind: "path" as const, path: ""}
  return null
}

/// Completion source that looks up names declared in Rust code. It
/// offers names in scope at the cursor, fields and methods after `.`,
/// and variants and associated functions after `Type::`.
export const localCompletionSource: CompletionSource = (context): CompletionResult | null => {
  let tree = syntaxTree(context.state)
  let inner = tree.resolveInner(context.pos, -1)
  if (inDontComplete(context.state.doc, inner)) return null
  let word = context.matchBefore(/[\w\xa1-￿]+/)
  let from = word ? word.from : context.pos
  let prefix = prefixOf(context, from)
  if (!word && !prefix && !context.explicit) return null
  let doc = context.state.doc

  if (prefix?.kind == "member") {
    let {fields, methods} = getMembers(doc, tree.topNode)
    return {from, options: dedupe(fields.concat(methods, commonMethods)), validFor: Identifier}
  }
  if (prefix?.kind == "path") {
    let type = prefix.path
    if (type == "Self") {
      for (let p: SyntaxNode | null = inner; p; p = p.parent)
        if (p.name == "ImplItem") { type = implTarget(doc, p); break }
        else if (p.name == "TraitItem") { type = name(doc, p.getChild("TypeIdentifier")); break }
    }
    let options = getMembers(doc, tree.topNode).paths[type]
    return options ? {from, options: dedupe(options), validFor: Identifier} : null
  }

  let options: Completion[] = []
  for (let pos: SyntaxNode | null = inner; pos; pos = pos.parent) {
    if (!ScopeNodes.has(pos.name)) continue
    for (let def of getScope(doc, pos))
      if (def.from <= context.pos && def.to >= context.pos)
        options.push({label: def.label, type: def.type})
  }
  options = options.filter(o => !onlyAtCursor(context, o.label))
  return {from, options: dedupe(options), validFor: Identifier}
}

const fromList = completeWords((snippets as Completion[]).concat(builtins, macros))

/// Completion source for Rust's keywords, built-in and prelude names,
/// standard macros and snippets. It stays quiet inside strings and
/// comments, after `.` and in `::` paths.
export const keywordCompletionSource: CompletionSource = context => {
  let inner = syntaxTree(context.state).resolveInner(context.pos, -1)
  if (inDontComplete(context.state.doc, inner)) return null
  let word = context.matchBefore(/[\w\xa1-￿!]+/)
  if (prefixOf(context, word ? word.from : context.pos)) return null
  return fromList(context)
}
