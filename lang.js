/* Larenta languages. Shared by the landlord app, the tenant app and the page landlords answer from.
   English is what the apps are written in. This file swaps the words on screen for the chosen language and leaves names,
   addresses, notes, messages and letters exactly as people typed them. If a sentence has no translation yet, it stays in English. */
(() => {
'use strict';
const NAMES = { en: 'English', es: 'Español', zh: '中文', vi: 'Tiếng Việt', tl: 'Tagalog' }, ENG = { en: 'English', es: 'Spanish', zh: 'Chinese', vi: 'Vietnamese', tl: 'Tagalog' }, TAG = { en: 'en-US', es: 'es-US', zh: 'zh-CN', vi: 'vi-VN', tl: 'fil-PH' };
const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], M3 = MON.map(m => m.slice(0, 3)), DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MRE = '(' + MON.join('|') + '|Sept|' + M3.join('|') + ')\\.?', L = { cur: 'en', auto: false, list: ['en'], names: NAMES, english: ENG, miss: null };
let D = null, idx = null, memo = new Map(), keepFn = () => [], src = '', pack = {}, done = new WeakMap(), obs = null;
const monN = s => M3.indexOf(s.slice(0, 3)), pick = () => { const saved = read('lr-lang'); if (saved && L.list.includes(saved)) return saved; for (const l of navigator.languages || [navigator.language || 'en']) { const c = String(l).toLowerCase().slice(0, 3).replace(/^fil$/, 'tl').slice(0, 2); if (L.list.includes(c)) { L.auto = c !== 'en'; return c; } } return 'en'; };
/* dates and times, the way each language writes them */
const fmt = (o, y, m, d) => (L.cur === 'zh' && o.month === 'long' && (o = { ...o, month: 'short' }), new Date(y || 2024, m, d || 1).toLocaleDateString(TAG[L.cur], o));
const time = (h, mi, ap) => { let H = +h % 12; if (/p/i.test(ap)) H += 12; return new Date(2024, 0, 1, H, +mi || 0).toLocaleTimeString(TAG[L.cur], { hour: 'numeric', minute: '2-digit' }); };
const DATES = [
  [new RegExp('^' + MRE + ' (\\d{1,2}), (\\d{4}) at (\\d{1,2}):(\\d\\d) ?([AP]M)$', 'i'), m => fmt({ year: 'numeric', month: 'short', day: 'numeric' }, +m[3], monN(m[1]), +m[2]) + ', ' + time(m[4], m[5], m[6])],
  [new RegExp('^' + MRE + ' (\\d{1,2}), (\\d{4})$', 'i'), m => fmt({ year: 'numeric', month: m[1].length > 3 ? 'long' : 'short', day: 'numeric' }, +m[3], monN(m[1]), +m[2])],
  [new RegExp('^' + MRE + ' (\\d{1,2}),? (\\d{1,2}):(\\d\\d) ?([AP]M)$', 'i'), m => fmt({ month: 'short', day: 'numeric' }, 0, monN(m[1]), +m[2]) + ', ' + time(m[3], m[4], m[5])],
  [new RegExp('^' + MRE + ' (\\d{1,2})$', 'i'), m => fmt({ month: m[1].length > 3 ? 'long' : 'short', day: 'numeric' }, 0, monN(m[1]), +m[2])],
  [new RegExp('^' + MRE + ' (\\d{4})$', 'i'), m => fmt({ year: 'numeric', month: m[1].length > 3 ? 'long' : 'short' }, +m[2], monN(m[1]))],
  [new RegExp('^' + MRE + '$'), m => fmt({ month: m[1].length > 3 || m[1] === 'May' ? 'long' : 'short' }, 0, monN(m[1]))],
  [new RegExp('^(' + DAY.join('|') + '|' + DAY.map(d => d.slice(0, 3)).join('|') + ')$'), m => new Date(2024, 0, 7 + DAY.findIndex(d => d.startsWith(m[1].slice(0, 3)))).toLocaleDateString(TAG[L.cur], { weekday: m[1].length > 3 ? 'long' : 'short' })],
  [new RegExp('^(' + DAY.join('|') + '|' + DAY.map(d => d.slice(0, 3)).join('|') + '),? (.+)$'), m => { const r = T1(m[2], 2); return r === m[2] ? null : new Date(2024, 0, 7 + DAY.findIndex(d => d.startsWith(m[1].slice(0, 3)))).toLocaleDateString(TAG[L.cur], { weekday: m[1].length > 3 ? 'long' : 'short' }) + ' ' + r; }],
  [/^(\d{1,2})(?:st|nd|rd|th)$/, m => ({ zh: m[1] + '日', tl: 'ika-' + m[1] })[L.cur] || m[1]],
  [/^(\d{1,2}):(\d\d) ?([AP]M)$/i, m => time(m[1], m[2], m[3])],
  [/^(\d{1,2}) ?([AP]M)$/i, m => time(m[1], 0, m[2])],
];
/* Spanish: "1 unidades" reads wrong */
const ES1 = { unidades: 'unidad', días: 'día', meses: 'mes', años: 'año', propiedades: 'propiedad', registros: 'registro', cuentas: 'cuenta', gastos: 'gasto', pagos: 'pago', archivos: 'archivo', preguntas: 'pregunta', tareas: 'tarea', viajes: 'viaje', horas: 'hora', millas: 'milla', datos: 'dato', movimientos: 'movimiento', errores: 'error', cosas: 'cosa', pendientes: 'pendiente', personas: 'persona', recibos: 'recibo', reparaciones: 'reparación', fotos: 'foto', publicaciones: 'publicación', reportes: 'reporte', pasos: 'paso', consejos: 'consejo', lecturas: 'lectura', ejemplos: 'ejemplo', casas: 'casa', lugares: 'lugar', inquilinos: 'inquilino', interesados: 'interesado', pares: 'par', rentadas: 'rentada', vacías: 'vacía', deben: 'debe', posibles: 'posible' };
const ONE = new RegExp('((?:^|[^\\d.,$])1) (' + Object.keys(ES1).join('|') + ')(?![\\p{L}])', 'gu');
const words = s => s.toLowerCase().match(/[a-z’']{3,}/g) || [];
function build() {
  memo = new Map(); idx = new Map(); D = new Map(); const K = pack.k, V = pack[L.cur]; if (!V) { D = null; return; }
  const own = Object.assign({}, pack.words && pack.words[L.cur]); Object.keys(own).forEach(k => D.set(k, own[k]));
  /* "{0} Save PDF" is an icon and then words. On screen the words stand alone, so keep a copy without the icon. */
  const all = []; K.forEach((k, i) => { const v = V[i]; if (!v) return; all.push([k, v]); if (/^[·+] ./.test(k) && k[0] === v[0]) all.push([k.slice(2), v.slice(2), 1]); const bare = (x, n) => x.replace(/\{(\d+)\}/g, (_, d) => '{' + (d - n) + '}').trim();
    let a = k, b = v; if (/^\{0\} ?\S/.test(a) && /^\{0\}/.test(b)) { a = bare(a.replace(/^\{0\} ?/, ''), 1); b = bare(b.replace(/^\{0\} ?/, ''), 1); if (/[A-Za-z]{2}/.test(a.replace(/\{\d+\}/g, ''))) all.push([a, b, 1]); } const m = /^(.*\S) ?\{(\d+)\}$/.exec(a), n = m && b.endsWith('{' + m[2] + '}'); if (n) { const c = m[1], e = b.slice(0, -(m[2].length + 2)).trim(); if (/[A-Za-z]{2}/.test(c.replace(/\{\d+\}/g, ''))) all.push([c, e, 1]); } });
  const exact = new Set(K); all.forEach(([k, v, soft]) => {
    if (soft && exact.has(k)) return; if (!/\{\d+\}/.test(k)) { D.set(k, v); return; }
    const parts = k.split(/\{\d+\}/), lit = parts.join('').length, w = words(k.replace(/[A-Za-z’']*\{\d+\}[A-Za-z’']*/g, ' ')).sort((a, b) => b.length - a.length)[0] || '';
    const re = new RegExp('^' + parts.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$'), e = { re, v, lit, let: parts.join('').replace(/[^A-Za-z]/g, '').length };
    if (!idx.has(w)) idx.set(w, []); idx.get(w).push(e);
  });
  idx.forEach(a => a.sort((x, y) => y.lit - x.lit));
}
let tick = 0, keepSet = new Set(), softSet = new Set(), softFn = () => [], keepAt = 0, keepN = '0/0', gen = 0, shortSel = '';
const kept = s => { const t = Date.now(); if (t - keepAt > 400) { keepAt = t; const was = keepN; try { const S = f => { let a = []; try { a = f(); } catch (e) {} return new Set(a.filter(Boolean).map(x => String(x).replace(/\s+/g, ' ').trim())); }; keepSet = S(keepFn); softSet = S(softFn); let h = 7; [keepSet, softSet].forEach(S => S.forEach(x => { for (let i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) | 0; })); keepN = h; } catch (e) {} if (keepN !== was) { gen++; memo.clear(); if (document.body) setTimeout(() => { if (D) walk(document.body); }, 0); } } return keepSet.has(s) || (softSet.has(s) && !D.has(s)); };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1), low = s => /^[A-ZÁÉÍÓÚÑĐ][^A-Z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
/* "{0} to {1}" and the like are tiny, so they count only when every piece inside is a number, a name or something we know */
let strict = false;
const sure = (e, m, d) => e.let > 4 || m.slice(1).every(x => { const t = (x || '').trim(); return !/[A-Za-z]{2}/.test(t) || /^i?es$/.test(t) || kept(t) || /^[A-Z0-9][\w.'’&-]*(?: [A-Z0-9][\w.'’&-]*)*$/.test(t) || T1(t, d + 1) !== t; });
function T1(s, depth) {
  if (!s || !/[A-Za-z]/.test(s)) return s; if (depth && kept(s)) return s; let v = D.get(s); if (v != null) return v;
  if (/^[a-z]/.test(s) && (v = D.get(cap(s))) != null) return low(v); if (/^[A-Z][a-z]/.test(s) && (v = D.get(low(s))) != null) return cap(v);
  for (const [re, f] of DATES) { const m = re.exec(s); if (m) { const r = f(m); if (r != null) return r; } }
  if (depth > 4) return s;
  const c = new Set(words(s)); let best = null; c.add('');
  c.forEach(w => (idx.get(w) || []).forEach(e => { if (best && best.e.lit >= e.lit) return; const m = e.re.exec(s); if (m && !m.slice(1).some(x => x.includes(' · ')) && !(strict && m.slice(1).some(x => /[.!?] +\S/.test(x))) && sure(e, m, depth || 0)) best = { e, m }; }));
  if (best && (best.e.lit >= 3 || depth)) return best.e.v.replace(/\{(\d+)\}/g, (_, i) => { const x = best.m[+i + 1]; if (x == null) return ''; const t = x.trim(); return t ? x.replace(t, () => T1(t, (depth || 0) + 1)) : x; });
  let m = /^([\d.,$%+−–-]+(?:\/\d+)?) (.+)$/.exec(s); if (m && !s.includes(' · ')) { const r = T1(m[2], (depth || 0) + 1); if (r !== m[2]) return (pack.join && pack.join[L.cur] === '' ? m[1] + ' ' + r : m[1] + ' ' + r); }
  for (const sep of [' · ', '\n', ' | ', ': ', ' – ', ' and ', ', ']) if (s.includes(sep)) {
    if (sep === ', ' && !/\d/.test(s) && s.length > 60) continue;
    const P = s.split(sep), Q = P.map(x => { const t = x.trim(); return t ? x.replace(t, () => T1(t, (depth || 0) + 1)) : x; }), hit = P.filter((x, i) => Q[i] !== x).length;
    if (hit && (sep === ' · ' || sep === '\n' || sep === ' | ' || hit === P.length || (sep === ': ' && Q[0] !== P[0]))) return Q.join(sep === ' and ' ? ' ' + (D.get('and') || 'and') + ' ' : sep);
  }
  m = /^([^\p{L}\p{N}$]*)([\s\S]+?)([^\p{L}\p{N}%$°]*)$/u.exec(s); if (m && (m[1] || m[3])) { const r = T1(m[2], (depth || 0) + 1); if (r !== m[2]) return m[1] + r + m[3]; }
  m = /^([\s\S]+?)([.,:…!?›→)\s]+)$/.exec(s); if (m) { const r = T1(m[1], (depth || 0) + 1); if (r !== m[1]) return r + m[2]; }
  return s;
}
function T(s) {
  if (L.cur === 'en' || !D || L.hold) return s; const t = String(s ?? ''), core = t.replace(/\s+/g, ' ').trim(); if (!core || !/[A-Za-z]/.test(core)) return t;
  let r = memo.get(core); if (r === undefined) { let g0; do { g0 = gen; r = kept(core) ? core : T1(core, 0); } while (gen !== g0); if (r !== core) { if (L.cur === 'zh') r = r.replace(/([\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '$1'); else if (L.cur === 'es') r = r.replace(ONE, (_, a, w) => a + ' ' + ES1[w]); if (L.cur !== 'zh' && /^[^a-zA-Z]*[A-Z]/.test(core)) r = r.replace(/^([^\p{L}\d$]*)(\p{Ll})/u, (_, a, b) => a + b.toUpperCase()); } if (memo.size > 6000) memo.clear(); memo.set(core, r); if (L.miss && r === core && !kept(core)) L.miss.add(core); }
  return r === core ? t : t.replace(/^(\s*)[\s\S]*?(\s*)$/, (_, a, b) => a + '\u0000' + b).replace('\u0000', () => r);
}
/* whole messages, line by line, for reading only */
L.lines = s => { strict = true; const old = memo; memo = new Map(); try { return String(s).split('\n').map(l => { const m = /^(• )?([\s\S]*)$/.exec(l), a = T(m[2]); return (m[1] || '') + (a !== m[2] ? a : m[2].split(/(?<=[.!?]) /).map(x => T(x)).join(' ')); }).join('\n'); } finally { strict = false; memo = old; } };
const SKIP = 'SCRIPT,STYLE,TEXTAREA,CODE,NOSCRIPT,[data-nt],[data-nt] *', ATT = ['placeholder', 'aria-label', 'title', 'alt'];
function text(n) { const p = n.parentElement; if (!p || p.matches(SKIP) || p.isContentEditable) return; const rec = done.get(n); if (rec && rec.out === n.data) { if (rec.l === L.cur && rec.g === gen) return; } const from = rec && rec.out === n.data ? rec.src : n.data, sh = D && shortSel && p.closest(shortSel) && D.get('~' + from.trim()), out = sh ? from.replace(from.trim(), sh) : T(from); done.set(n, { src: from, out, l: L.cur, g: gen }); if (out === n.data) return; if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', from.replace(/\s+/g, ' ').trim()); /* what gets saved stays in English */ n.data = out; }
function attrs(el) { for (const a of ATT) { const v = el.getAttribute(a); if (v == null || v === '') continue; let R = done.get(el); if (!R) done.set(el, R = {}); const rec = R[a]; if (rec && rec.out === v && rec.l === L.cur && rec.g === gen) continue; const from = rec && rec.out === v ? rec.src : v, out = el.closest('[data-nt]') ? from : T(from); R[a] = { src: from, out, l: L.cur, g: gen }; if (out !== v) el.setAttribute(a, out); } }
function walk(root) { if (root.nodeType === 3) return text(root); if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return; if (root.nodeType === 1) attrs(root); const w = document.createTreeWalker(root, 5); let n; while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n); }
function watch() {
  if (obs) return; obs = new MutationObserver(R => { R.forEach(r => { if (r.type === 'childList') r.addedNodes.forEach(walk); else if (r.type === 'characterData') text(r.target); else attrs(r.target); }); clearTimeout(tick); tick = setTimeout(() => { if (D) kept(''); }, 450); });
  obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATT });
  const wrap = k => { const f = window[k]; window[k] = function (m, ...a) { return f.call(window, T(m), ...a); }; }; ['confirm', 'alert', 'prompt'].forEach(wrap);
  try { const P = CanvasRenderingContext2D.prototype; ['fillText', 'measureText', 'strokeText'].forEach(k => { const f = P[k]; P[k] = function (s, ...a) { return f.call(this, T(s), ...a); }; }); } catch (e) {}
}
const load = () => new Promise((ok, no) => { if (pack.k) return ok(); const s = document.createElement('script'); s.src = src; s.onload = () => { pack = window.LrPack || {}; ok(); }; s.onerror = no; document.head.appendChild(s); });
async function use(l) {
  const was = L.cur; if (l !== 'en') try { await load(); } catch (e) { return false; }
  L.cur = l; document.documentElement.lang = l === 'zh' ? 'zh-Hans' : l; if (l === 'en') { D = null; } else build();
  if (l !== 'en' || was !== 'en') { watch(); walk(document.body || document.documentElement); } return true;
}
L.T = T; L.keep = (f, soft) => { keepFn = f; softFn = soft || (() => []); keepAt = 0; }; L.set = async l => { if (!L.list.includes(l)) return false; const ok = await use(l); if (ok) { write('lr-lang', l); L.auto = false; memo.clear(); dispatchEvent(new Event('lr-lang')); } return ok; };
L.start = async o => { src = o.src; shortSel = o.short || ''; L.list = o.list; const l = pick(); if (l !== 'en') await use(l); return l; };
L.reply = () => L.cur === 'en' ? '' : ENG[L.cur]; L.tag = () => TAG[L.cur]; L.opts = () => L.list.map(l => [l, NAMES[l], ENG[l]]);
window.LrLang = L;
})();
