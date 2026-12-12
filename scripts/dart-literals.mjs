/**
 * A tiny parser for the subset of Dart used by the app's const content files:
 * constructor calls with positional/named args, lists, maps-free literals,
 * strings (adjacent literals are joined), ints/doubles, booleans, and dotted
 * identifiers (enums like `FocusArea.skin`, `Icons.spa_rounded`, `Color(0x…)`).
 * Read-only: used by export-habits.mjs to turn Dart constants into JSON.
 */

export function tokenize(text) {
  const out = [];
  let i = 0;
  const push = (t) => out.push(t);
  while (i < text.length) {
    const c = text[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '/' && text[i + 1] === '*') { i = text.indexOf('*/', i + 2) + 2; continue; }
    if (c === "'" || c === '"') {
      const q = c;
      let v = '';
      i++;
      while (text[i] !== q) {
        if (i >= text.length) throw new Error('Unterminated string');
        if (text[i] === '\\') {
          const n = text[i + 1];
          v += n === 'n' ? '\n' : n === 't' ? '\t' : n;
          i += 2;
          continue;
        }
        // `$x` interpolation is kept verbatim; content strings must not use it (checked by the exporter).
        v += text[i++];
      }
      i++;
      const prev = out[out.length - 1];
      if (prev && prev.t === 'str') prev.v += v;
      else push({ t: 'str', v });
      continue;
    }
    const num = /^(0x[0-9a-fA-F]+|\d+(\.\d+)?)/.exec(text.slice(i, i + 20));
    if (num) { push({ t: 'num', v: Number(num[1]) }); i += num[1].length; continue; }
    const id = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*/.exec(text.slice(i, i + 200));
    if (id) { push({ t: 'id', v: id[0] }); i += id[0].length; continue; }
    if (c === '=' && text[i + 1] === '>') { push({ t: '=>' }); i += 2; continue; }
    push({ t: c });
    i++;
  }
  return out;
}

export class Parser {
  constructor(tokens) { this.k = tokens; this.p = 0; }
  peek(o = 0) { return this.k[this.p + o]; }
  next() { return this.k[this.p++]; }
  expect(t) {
    const tok = this.next();
    if (!tok || tok.t !== t) throw new Error(`Expected ${t}, got ${JSON.stringify(tok)} at ${this.p}`);
    return tok;
  }
  /** Skip `<Type>` generic arguments before a list literal. */
  skipGenerics() {
    if (this.peek()?.t !== '<') return;
    let depth = 0;
    do {
      const tok = this.next();
      if (tok.t === '<') depth++;
      if (tok.t === '>') depth--;
    } while (depth > 0);
  }
  expr() {
    let tok = this.peek();
    if (tok.t === 'id' && tok.v === 'const') { this.next(); tok = this.peek(); }
    this.skipGenerics();
    tok = this.peek();
    if (tok.t === 'str' || tok.t === 'num') { this.next(); return tok.v; }
    if (tok.t === '-' && this.peek(1)?.t === 'num') { this.next(); return -this.next().v; }
    if (tok.t === '[') return this.list();
    if (tok.t === 'id') {
      this.next();
      if (tok.v === 'true') return true;
      if (tok.v === 'false') return false;
      if (tok.v === 'null') return null;
      if (this.peek()?.t === '(') return this.call(tok.v);
      return { ref: tok.v };
    }
    throw new Error(`Unexpected token ${JSON.stringify(tok)} at ${this.p}`);
  }
  list() {
    this.expect('[');
    const items = [];
    while (this.peek().t !== ']') {
      items.push(this.expr());
      if (this.peek().t === ',') this.next();
    }
    this.expect(']');
    return items;
  }
  call(type) {
    this.expect('(');
    const args = [];
    const named = {};
    while (this.peek().t !== ')') {
      if (this.peek().t === 'id' && this.peek(1)?.t === ':') {
        const name = this.next().v;
        this.next();
        named[name] = this.expr();
      } else args.push(this.expr());
      if (this.peek().t === ',') this.next();
    }
    this.expect(')');
    return { type, args, named };
  }
}

/** Find `static const NAME = <expr>;` / `const [List<T>] NAME = <expr>;` declarations. */
export function constDeclarations(text) {
  const tokens = tokenize(text);
  const decls = {};
  for (let i = 0; i < tokens.length - 2; i++) {
    if (tokens[i].t !== 'id' || tokens[i].v !== 'const') continue;
    // const [Type[<..>]] NAME =
    let j = i + 1;
    if (tokens[j]?.t === 'id' && tokens[j + 1]?.t === '<') {
      j++;
      let depth = 0;
      do {
        if (tokens[j].t === '<') depth++;
        if (tokens[j].t === '>') depth--;
        j++;
      } while (depth > 0);
    } else if (tokens[j]?.t === 'id' && tokens[j + 1]?.t === 'id') j++;
    if (tokens[j]?.t === 'id' && tokens[j + 1]?.t === '=' ) {
      const p = new Parser(tokens);
      p.p = j + 2;
      try {
        decls[tokens[j].v] = p.expr();
        i = p.p;
      } catch {
        // not a literal we care about
      }
    }
  }
  return decls;
}
