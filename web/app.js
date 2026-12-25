(() => {
  const $ = s => document.querySelector(s);
  const expr = $('#expr'), res = $('#result');
  let deg = true, ans = 0, memory = 0;
  const hist = JSON.parse(localStorage.getItem('calc.hist') || '[]');
  const KEYS = [
    ['DEG', 'mode', 'fn'], ['sin', 'sin(', 'fn'], ['cos', 'cos(', 'fn'], ['tan', 'tan(', 'fn'], ['(', '(', 'op'], [')', ')', 'op'],
    ['2nd', 'inv', 'fn'], ['ln', 'ln(', 'fn'], ['log', 'log(', 'fn'], ['√', 'sqrt(', 'fn'], ['xʸ', '^', 'op'], ['x!', '!', 'op'],
    ['MC', 'mc', 'fn'], ['MR', 'mr', 'fn'], ['M+', 'm+', 'fn'], ['π', 'π', 'fn'], ['e', 'e', 'fn'], ['%', '%', 'op'],
    ['7', '7', 'num'], ['8', '8', 'num'], ['9', '9', 'num'], ['÷', '÷', 'op'], ['C', 'clear', 'fn'], ['⌫', 'back', 'fn'],
    ['4', '4', 'num'], ['5', '5', 'num'], ['6', '6', 'num'], ['×', '×', 'op'], ['Ans', 'ans', 'fn'], ['x²', '^2', 'op'],
    ['1', '1', 'num'], ['2', '2', 'num'], ['3', '3', 'num'], ['−', '-', 'op'], ['1/x', 'recip', 'fn'], ['10ˣ', '10^', 'op'],
    ['0', '0', 'num'], ['.', '.', 'num'], ['±', 'neg', 'fn'], ['+', '+', 'op'], ['=', 'eq', 'eq']
  ];
  let inv = false;
  const keys = $('#keys');
  KEYS.forEach(([label, act, cls]) => {
    const b = document.createElement('button'); b.textContent = label; b.className = cls; b.dataset.act = act;
    keys.appendChild(b);
  });
  function insert(s) {
    const a = expr.selectionStart ?? expr.value.length, b = expr.selectionEnd ?? a;
    expr.value = expr.value.slice(0, a) + s + expr.value.slice(b);
    const pos = a + s.length; expr.setSelectionRange(pos, pos); preview();
  }
  function preview() {
    res.classList.remove('err');
    if (!expr.value.trim()) { res.innerHTML = '&nbsp;'; return; }
    try { res.textContent = '= ' + Calc.format(Calc.evaluate(expr.value, { deg, vars: { ans } })); } catch { res.innerHTML = '&nbsp;'; }
  }
  function equals() {
    if (!expr.value.trim()) return;
    try {
      const v = Calc.evaluate(expr.value, { deg, vars: { ans } });
      hist.unshift({ e: expr.value, r: Calc.format(v) }); hist.length = Math.min(hist.length, 50);
      localStorage.setItem('calc.hist', JSON.stringify(hist)); renderHist();
      ans = v; expr.value = Calc.format(v).replace('∞', 'Infinity'); res.innerHTML = '&nbsp;';
    } catch (e) { res.textContent = e.message; res.classList.add('err'); }
  }
  function current() { try { return Calc.evaluate(expr.value || '0', { deg, vars: { ans } }); } catch { return null; } }
  keys.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.act;
    switch (a) {
      case 'mode': deg = !deg; b.textContent = deg ? 'DEG' : 'RAD'; $('#mode').textContent = deg ? 'DEG' : 'RAD'; preview(); break;
      case 'inv': inv = !inv; b.classList.toggle('primary', inv);
        keys.querySelectorAll('[data-act^="sin("],[data-act^="cos("],[data-act^="tan("],[data-act^="asin("],[data-act^="acos("],[data-act^="atan("]').forEach(k => {
          const f = k.dataset.act.replace(/^a/, '').replace('(', ''); const n = inv ? 'a' + f : f; k.dataset.act = n + '('; k.textContent = inv ? f + '⁻¹' : f; });
        break;
      case 'clear': expr.value = ''; preview(); break;
      case 'back': { const p = expr.selectionStart; if (p > 0) { expr.value = expr.value.slice(0, p - 1) + expr.value.slice(p); expr.setSelectionRange(p - 1, p - 1); } preview(); break; }
      case 'eq': equals(); break;
      case 'ans': insert('ans'); break;
      case 'neg': expr.value = expr.value.startsWith('-(') && expr.value.endsWith(')') ? expr.value.slice(2, -1) : `-(${expr.value || '0'})`; preview(); break;
      case 'recip': expr.value = `1/(${expr.value || '0'})`; preview(); break;
      case 'mc': memory = 0; showMem(); break;
      case 'mr': insert(Calc.format(memory)); break;
      case 'm+': { const v = current(); if (v !== null) { memory += v; showMem(); } break; }
      default: insert(a);
    }
    if (matchMedia('(pointer:fine)').matches) expr.focus();
  });
  function showMem() { $('#mem').textContent = memory ? `M = ${Calc.format(memory)}` : ''; }
  expr.addEventListener('input', preview);
  expr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals(); } if (e.key === 'Escape') { expr.value = ''; preview(); } });
  function renderHist() {
    $('#history').innerHTML = hist.map((h, i) => `<li data-i="${i}"><span>${h.e.replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;')}</span><b>${h.r}</b></li>`).join('');
    $('#histEmpty').hidden = hist.length > 0;
  }
  $('#history').addEventListener('click', e => { const li = e.target.closest('li'); if (li) { insert(hist[li.dataset.i].r); } });
  $('#clearHist').onclick = () => { hist.length = 0; localStorage.removeItem('calc.hist'); renderHist(); };
  renderHist(); expr.focus();
})();
