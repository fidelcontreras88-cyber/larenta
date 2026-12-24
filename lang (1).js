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
  if (/^[·•] /.test(s)) return s.slice(0, 2) + T1(s.slice(2), (depth || 0) + 1);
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

/* ============ the flip card ============
   One person writes in Spanish, the other reads English. Tap a message or a post and it turns over like a card: the other
   side is the same words in your language. Tap again for the original. The phone sends only which message it is; the server
   checks that you're allowed to read it, translates it once and remembers it. The original is never changed. */
(() => {
'use strict';
const cur = () => (window.LrLang && window.LrLang.cur) || 'en', esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SEE = { en: 'See in English', es: 'See in Spanish', zh: 'See in Chinese', vi: 'See in Vietnamese', tl: 'See in Tagalog' };
const W = s => new Set(s.split(' '));
const LIST = {
  en: W('the and is are was were you your i i’m im it it’s its to of for on my we our this that have has had will can could would please thanks thank hi hello hey when what where which with not but be been do does did don’t didn’t rent water heat today tomorrow tonight fixed fix broken door got get just there if at from in an here how so also about call text need needs someone anyone everyone still working works okay sorry sounds good great morning afternoon evening monday tuesday wednesday thursday friday saturday sunday'),
  es: W('hola buenos buenas buen días dias tardes noches gracias por favor que qué el la los las un una unos de del en y o es está esta están son soy mi mis se para con pero como cómo cuando cuándo donde dónde puede puedo pueden tengo tiene hay agua calefacción calentador baño bano cocina renta pago pagué pague ya hoy mañana manana ayer necesito funciona sirve llave puerta casa cuarto señor señora le lo su sus al muy también tambien si sí porque voy va quiero quisiera arreglar roto rota fuga gotea basura nieve perdón perdon disculpe listo claro bueno bueno bien está bien vecino vecinos estoy ha he fue ser estar más mas todo todos nada algo ahora luz frío frio lunes martes miércoles miercoles jueves viernes sábado sabado domingo hasta desde sin sobre semana mes dinero favor ayuda'),
  tl: W('ang ng mga sa na po ako ko ka ikaw mo ito yung yun iyan yan hindi wala meron mayroon salamat kasi lang naman nga ba pa kung opo oo magandang umaga hapon gabi tubig bahay upa bayad nagbayad sira kailan paano pwede puwede kuya ate ni nang din rin kami tayo niya nila namin natin dito doon ngayon bukas kahapon ay po’ gusto kailangan pasensya mainit malamig'),
  vi: W('không khong là của cua em anh chị chi tôi toi bạn ban cảm cam ơn on xin chào chao nhà nha nước nuoc tiền tien thuê thue được duoc có co cho với voi này nay hôm hom ngày mai bị bi hỏng hong sửa sua phòng phong bếp bep giúp giup vâng vang dạ rồi roi khi nào nao ạ và'),
};
function guess(s) {
  s = String(s || '').normalize('NFC').toLowerCase().replace(/https?:\S+|\S+@\S+/g, ' ').replace(/'/g, '’');
  if (/[\u3040-\u30ff\uac00-\ud7af\u0600-\u06ff\u0400-\u04ff]/.test(s)) return 'xx'; if (/[\u4e00-\u9fff]/.test(s)) return 'zh';
  const T = s.match(/[\p{L}’]+/gu) || []; if (!T.length) return '';
  const n = { en: 0, es: 0, tl: 0, vi: 0 }; T.forEach(t => { for (const l in LIST) if (LIST[l].has(t)) n[l]++; });
  if (/[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/.test(s)) n.vi += 4; if (/[ñ¿¡]/.test(s)) n.es += 3; if (/[áéíóú]/.test(s)) n.es += 1;
  const [a, b] = Object.entries(n).sort((x, y) => y[1] - x[1]); if (a[1] && a[1] > b[1]) return a[0];
  const long = T.filter(t => t.length > 3).length; return !a[1] && (long >= 6 || (long >= 2 && /[^\x00-\x7f’]/.test(T.join('')))) ? 'xx' : '';   // clearly words, just not in a language we can name
}
const CARDS = new Map(), KEYS = ['title', 'text', 'q', 'note', 'when'];
const wordsOf = d => { const w = {}; KEYS.forEach(k => { if (typeof d[k] === 'string' && d[k].trim()) w[k] = d[k]; }); if (Array.isArray(d.opts)) w.opts = d.opts.slice(0, 6).map(x => String(x ?? '')); if (Array.isArray(d.updates)) w.ups = d.updates.slice(-12).map(u => String((u && u.text) || '')); return w; };
const pick = (w, f, i) => { const v = w && w[f]; return i == null ? v : Array.isArray(v) ? v[i] : undefined; };
/* kind: 'item' or 'board'. only: the parts the other person wrote (your own words never need turning over). */
function card(kind, id, data, only) {
  const key = kind + ':' + id, w = wordsOf(data || {}), sig = JSON.stringify(w); let c = CARDS.get(key);
  if (!c || c.sig !== sig) { c = { key, kind, id, sig, w, got: {}, on: false, off: {}, msg: '' }; CARDS.set(key, c); }
  const l = cur(), P = (only || Object.keys(w)).map(k => w[k]).flat().filter(Boolean), g = guess(P.join(' \n ')), offer = !!F.send && !!SEE[l] && !c.off[l] && (g ? g !== l : l !== 'en' && (P.join(' ').match(/\p{L}{4,}/gu) || []).length > 1); if (c.on && !c.got[l]) c.on = false;
  const now = c.on ? c.got[l] : c.w;
  return { offer, from: g, box: offer ? ` data-flipbox="${esc(key)}"${c.on ? ' data-flipped="1"' : ''}` : '',
    w: (f, i) => { const v = pick(now, f, i) ?? pick(c.w, f, i); return v == null || v === '' ? '' : `<span data-nt data-fw="${f}${i == null ? '' : '.' + i}">${esc(v)}</span>`; },
    btn: offer ? `<span class="lf-foot">${foot(c)}</span>` : '' };
}
const ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3l4 4-4 4"/><path d="M21 7H8a4 4 0 0 0-4 4v1"/><path d="M7 21l-4-4 4-4"/><path d="M3 17h13a4 4 0 0 0 4-4v-1"/></svg>';
const foot = c => `<button type="button" class="lf-b${c.busy ? ' busy' : ''}" data-flip="${esc(c.key)}" aria-pressed="${!!c.on}">${ICON}<span>${c.busy ? 'Translating…' : c.on ? 'See the original' : SEE[cur()]}</span></button>${c.msg ? `<small class="lf-by" role="status">${c.msg}</small>` : c.on ? '<small class="lf-by">Translated by AI</small>' : ''}`;
const boxes = c => [...document.querySelectorAll('[data-flipbox]')].filter(b => b.dataset.flipbox === c.key);
function paint(c, b) {
  const w = c.on ? c.got[cur()] : c.w; b.querySelectorAll('[data-fw]').forEach(e => { const [f, i] = e.dataset.fw.split('.'), v = pick(w, f, i == null ? null : +i) ?? pick(c.w, f, i == null ? null : +i); if (v != null) e.textContent = v; });
  if (c.on) b.setAttribute('data-flipped', '1'); else b.removeAttribute('data-flipped'); if (c.on) b.lang = cur(); else b.removeAttribute('lang'); feet(c, b);
}
function feet(c, b) { b.querySelectorAll('.lf-foot').forEach(f => { const had = f.contains(document.activeElement); f.innerHTML = c.off[cur()] ? `<small class="lf-by" role="status">${c.msg}</small>` : foot(c); if (had) { const x = f.querySelector('button'); if (x) x.focus({ preventScroll: true }); } }); }
const calm = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
async function turn(c, b) {   // out to the edge, swap the words, in from the other edge
  const go = (a, z, ms, ease) => { try { return b.animate([{ transform: `perspective(900px) rotateY(${a}deg)`, opacity: a ? .55 : 1 }, { transform: `perspective(900px) rotateY(${z}deg)`, opacity: z ? .55 : 1 }], { duration: ms, easing: ease, fill: 'forwards' }); } catch (e) { return null; } };
  const d = c.on ? 1 : -1; if (b && b.isConnected && !calm()) { const A = go(0, 90 * d, 170, 'cubic-bezier(.5,0,.9,.6)'); if (A) { await A.finished.catch(() => {}); paint(c, b); const B = go(-90 * d, 0, 280, 'cubic-bezier(.2,.8,.25,1)'); A.cancel(); await B.finished.catch(() => {}); B.cancel(); } else paint(c, b); }
  boxes(c).forEach(x => paint(c, x));
}
async function flip(key, box) {
  const c = CARDS.get(key), l = cur(); if (!c || c.busy) return; c.msg = '';
  if (c.on) { c.on = false; return turn(c, box); }
  if (!c.got[l]) {
    c.busy = true; boxes(c).forEach(b => feet(c, b)); let r = null, e = null;
    try { r = await F.send(c.kind, c.id, l); } catch (x) { e = x; } c.busy = false;
    if (e || !r || !r.w) { c.msg = e && e.view ? 'This works in the real app.' : e && e.status === 429 ? 'That’s a lot of translations for one day. Try again tomorrow.' : e && e.off ? 'Translation isn’t turned on yet.' : 'Couldn’t translate this. Check your connection and try again.'; boxes(c).forEach(b => feet(c, b)); return; }
    if (r.from === l || JSON.stringify(Object.values(r.w).flat()) === JSON.stringify(Object.values(c.w).flat())) { c.off[l] = 1; c.msg = 'This is already in your language.'; boxes(c).forEach(b => feet(c, b)); return; }
    if (cur() !== l) return; c.got[l] = r.w;
  }
  c.on = true; const live = box && box.isConnected ? box : boxes(c)[0]; return live ? turn(c, live) : undefined;
}
document.addEventListener('click', e => {
  const t = e.target, b = t.closest && t.closest('[data-flip]'), x = t.closest && t.closest('[data-flipbox]');
  if (b) { e.preventDefault(); flip(b.dataset.flip, x); return; }
  if (!x || t.closest('a,button,input,textarea,select,label,summary,img,video,[data-act],[data-hb]') || String(getSelection() || '')) return; flip(x.dataset.flipbox, x);
});
const CSS = `[data-flipbox]{cursor:pointer;-webkit-tap-highlight-color:transparent}[data-flipbox][data-flipped]{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--acc,var(--gold,#E2B95A)) 70%,transparent)!important}.lf-plain[data-flipbox][data-flipped]{box-shadow:none!important}
.lf-foot{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;margin-top:8px;white-space:normal}.lf-b{position:relative;display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:6px 13px 6px 11px;border-radius:99px;border:1px solid color-mix(in srgb,var(--acc,var(--gold,#E2B95A)) 45%,transparent);background:color-mix(in srgb,var(--acc,var(--gold,#E2B95A)) 12%,transparent);color:var(--acc,var(--gold,#E2B95A));font:650 13.5px/1.2 "Instrument Sans",system-ui,sans-serif;cursor:pointer}
.lf-b::after{content:"";position:absolute;inset:-5px 0}.lf-b:focus-visible{outline:2px solid currentColor;outline-offset:2px}.lf-b.busy{opacity:.75}.lf-b.busy svg{animation:lfs 1s linear infinite}@keyframes lfs{to{transform:rotateY(360deg)}}@media(prefers-reduced-motion:reduce){.lf-b.busy svg{animation:none}}.lf-by{font-size:12.5px;line-height:1.35;color:var(--mut,#9AA8BD)}`;
const st = document.createElement('style'); st.id = 'lfCSS'; st.textContent = CSS; document.head.appendChild(st);
/* sends one flip to the server. get: () => a signed-in session */
const F = { send: null, card, guess, flip, post: (url, key, get) => async (kind, id, to) => {
  const s = await get(); if (!s) throw Object.assign(new Error('signed_out'), { status: 401 });
  const r = await fetch(url + '/functions/v1/hub-translate', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ kind, id, to }) }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'words_' + r.status), { status: r.status, off: r.status === 404 && j.error !== 'not_found' }); return j;
} };
window.LrFlip = F;
})();
