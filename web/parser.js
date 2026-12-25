// A small recursive-descent parser for calculator expressions. No eval.
(function (global) {
  const FUN = {
    sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, sinh: 1, cosh: 1, tanh: 1,
    sqrt: 1, cbrt: 1, ln: 1, log: 1, abs: 1, exp: 1, round: 1, floor: 1, ceil: 1
  };
  function tokenize(s) {
    const t = []; let i = 0;
    s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt');
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) {
        const m = s.slice(i).match(/^(\d*\.?\d+|\d+\.)(e[+-]?\d+)?/i);
        if (!m) throw Error('Bad number');
        t.push({ k: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue;
      }
      if (/[a-z]/i.test(c)) { const m = s.slice(i).match(/^[a-z]+/i)[0]; t.push({ k: 'id', v: m.toLowerCase() }); i += m.length; continue; }
      if ('+-*/^()!%,'.includes(c)) { t.push({ k: c }); i++; continue; }
      throw Error(`Unexpected "${c}"`);
    }
    return t;
  }
  function fact(n) {
    if (n < 0 || !Number.isInteger(n)) throw Error('Factorial needs a whole number ≥ 0');
    if (n > 170) return Infinity;
    let r = 1; for (let i = 2; i <= n; i++) r *= i; return r;
  }
  function evaluate(src, opts = {}) {
    const deg = opts.deg !== false, vars = opts.vars || {};
    const toR = x => deg ? x * Math.PI / 180 : x, fromR = x => deg ? x * 180 / Math.PI : x;
    const t = tokenize(src); let p = 0;
    const peek = () => t[p], eat = k => { if (t[p] && t[p].k === k) return t[p++]; throw Error(k === ')' ? 'Missing )' : 'Syntax error'); };
    // expr := term (('+'|'-') term)*
    function expr() { let v = term(); while (peek() && (peek().k === '+' || peek().k === '-')) { const o = t[p++].k; const r = term(); v = o === '+' ? v + r : v - r; } return v; }
    // term := unary (('*'|'/'|implicit) unary)*
    function term() {
      let v = unary();
      for (;;) {
        const n = peek(); if (!n) break;
        if (n.k === '*' || n.k === '/') { p++; const r = unary(); if (n.k === '/' && r === 0) throw Error("Can't divide by zero"); v = n.k === '*' ? v * r : v / r; }
        else if (n.k === 'n' || n.k === 'id' || n.k === '(') v *= unary(); // implicit multiplication: 2pi, 3(4)
        else break;
      }
      return v;
    }
    function unary() { if (peek() && peek().k === '-') { p++; return -unary(); } if (peek() && peek().k === '+') { p++; return unary(); } return power(); }
    // power := postfix ('^' unary)?   (right-associative)
    function power() { const b = postfix(); if (peek() && peek().k === '^') { p++; return Math.pow(b, unary()); } return b; }
    function postfix() { let v = primary(); while (peek() && (peek().k === '!' || peek().k === '%')) { v = t[p++].k === '!' ? fact(v) : v / 100; } return v; }
    function primary() {
      const n = peek(); if (!n) throw Error('Incomplete expression');
      if (n.k === 'n') { p++; return n.v; }
      if (n.k === '(') { p++; const v = expr(); eat(')'); return v; }
      if (n.k === 'id') {
        p++;
        if (n.v === 'pi') return Math.PI; if (n.v === 'e') return Math.E;
        if (n.v in vars) return vars[n.v];
        if (FUN[n.v]) {
          let a;
          if (peek() && peek().k === '(') { p++; a = expr(); eat(')'); } else a = postfix();
          switch (n.v) {
            case 'sin': return clean(Math.sin(toR(a))); case 'cos': return clean(Math.cos(toR(a)));
            case 'tan': { const c = Math.cos(toR(a)); if (Math.abs(c) < 1e-15) throw Error('tan is undefined here'); return clean(Math.tan(toR(a))); }
            case 'asin': if (Math.abs(a) > 1) throw Error('asin needs −1 to 1'); return fromR(Math.asin(a));
            case 'acos': if (Math.abs(a) > 1) throw Error('acos needs −1 to 1'); return fromR(Math.acos(a));
            case 'atan': return fromR(Math.atan(a));
            case 'sinh': return Math.sinh(a); case 'cosh': return Math.cosh(a); case 'tanh': return Math.tanh(a);
            case 'sqrt': if (a < 0) throw Error('Square root of a negative number'); return Math.sqrt(a);
            case 'cbrt': return Math.cbrt(a);
            case 'ln': if (a <= 0) throw Error('ln needs a positive number'); return Math.log(a);
            case 'log': if (a <= 0) throw Error('log needs a positive number'); return Math.log10(a);
            case 'abs': return Math.abs(a); case 'exp': return Math.exp(a);
            case 'round': return Math.round(a); case 'floor': return Math.floor(a); case 'ceil': return Math.ceil(a);
          }
        }
        throw Error(`Unknown name "${n.v}"`);
      }
      throw Error('Syntax error');
    }
    const clean = x => Math.abs(x) < 1e-12 ? 0 : x;
    if (!t.length) throw Error('Empty');
    const v = expr();
    if (p < t.length) throw Error(t[p].k === ')' ? 'Extra )' : 'Syntax error');
    if (Number.isNaN(v)) throw Error('Not a number');
    return v;
  }
  function format(v) {
    if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
    const a = Math.abs(v);
    if (a !== 0 && (a >= 1e15 || a < 1e-9)) return v.toExponential(10).replace(/\.?0+e/, 'e');
    return String(+v.toPrecision(14));
  }
  global.Calc = { evaluate, format };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Calc;
