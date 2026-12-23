/* Larenta · Tenant hub for landlords.
   Lives inside the Larenta app (Tools > Tenant hub). Publishes what each invited tenant can see,
   and handles what tenants send back: payments to confirm, repairs, messages, renewals.
   Tenants never see your books; only the summary built here for their own unit. */
(() => {
'use strict';
const HUB_URL = 'https://getlarenta.com/hub';
const LR = () => window.__lr;
const sb = () => window.__sb;
const me = () => (window.__uidFn ? window.__uidFn() : null);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = v => +v || 0, pad = n => String(n).padStart(2, '0');
const money = (n, d) => (N(n) < 0 ? '−' : '') + '$' + Math.abs(N(n)).toLocaleString('en-US', { minimumFractionDigits: d ?? (Math.round(N(n) * 100) % 100 ? 2 : 0), maximumFractionDigits: d ?? 2 });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const mon = ym => MONTHS[+String(ym).slice(5, 7) - 1] || '';
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const ymNow = () => today().slice(0, 7);
const ymAdd = (ym, k) => { let y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + k; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + pad(m + 1); };
const fDay = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return MONTHS[(m || 1) - 1].slice(0, 3) + ' ' + (d || 1); };
const ago = iso => { const s = (Date.now() - new Date(iso)) / 1000; if (s < 3600) return Math.max(1, Math.floor(s / 60)) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' hr ago'; const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : d < 7 ? d + ' days ago' : fDay(new Date(iso).toISOString()); };
const first = s => String(s || '').trim().split(/\s+/)[0] || '';
const toast = m => { try { (LR().toast || window.__toast)(m); } catch (e) {} };
const code = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = new Uint32Array(10); crypto.getRandomValues(r); return [...r].map(x => A[x % A.length]).join(''); };
const SVG = (p, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  pay: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/>', bill: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>', wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', mega: '<path d="M3 11v3a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>', check: '<path d="M20 6 9 17l-5-5"/>', home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
};

/* ---------------- state ---------------- */
const HB = { tab: '', loaded: false, busy: false, err: '', props: [], units: [], members: [], invites: [], items: [], board: [], counts: {}, urls: {}, open: {}, draft: { kind: 'post', photos: [] }, pubHash: {}, lastLoad: 0 };
const cfg = () => { const S = LR().S; S.profile.hub = S.profile.hub || {}; const h = S.profile.hub; h.pay = h.pay || {}; h.units = h.units || {}; h.board = h.board || {}; return h; };
const props = () => LR().S.profile.properties || [];
const units = () => (LR().S.profile.units || []).filter(u => u.active !== false);
const propById = id => props().find(p => p.id === id);
const hubUnit = u => HB.units.find(x => x.unit_key === u.id && !x.archived_at);
const pastHomes = u => HB.units.filter(x => x.archived_at && String(x.unit_key).split('@')[0] === u.id).sort((a, b) => String(b.archived_at).localeCompare(String(a.archived_at)));
const hubProp = p => HB.props.find(x => x.prop_key === p.id);
const unitOf = hu => units().find(u => u.id === hu.unit_key) || (LR().S.profile.units || []).find(u => u.id === hu.unit_key);
const unitsIn = pid => units().filter(u => u.prop === pid);
const lab = (L, v) => ((L || []).find(x => x[0] === String(v ?? '')) || [, ''])[1] || '';
const splitAddr = a => { const s = String(a || ''), i = s.indexOf(','); return i > 0 ? [s.slice(0, i).trim(), s.slice(i + 1).trim()] : [s.trim(), '']; };
const boardOn = p => { const m = cfg().board[p.id] || 'auto'; return m === 'on' || (m === 'auto' && unitsIn(p.id).length >= 3); };
const llName = () => cfg().name || 'Your landlord';

/* ---------------- what each tenant sees ---------------- */
function propSnap(p) {
  const [street, city] = splitAddr(p.address);
  return { name: p.name || street, street: street || p.name || '', city, address: p.address || '', zip: (String(p.address || '').match(/\b\d{5}\b/g) || []).pop() || '', units: unitsIn(p.id).length };
}
function unitSnap(u) {
  const L = LR(), S = L.S, p = propById(u.prop) || {}, [street, city] = splitAddr(p.address), h = cfg(), hu = h.units[u.id] || {}, TN = L.TN || {}, ym = ymNow();
  const rentAt = (m) => L.rentAt ? L.rentAt(u, m) : N(u.rent);
  const inc = m => (L.unitInc ? L.unitInc(u, m) : S.entries.filter(e => e.kind === 'income' && e.unit === u.id && String(e.date).slice(0, 7) === m)).filter(e => !/late fee/i.test(e.vendor || ''));
  // Only this tenant's own history: nothing from before they moved in, or from the tenant before them.
  const since = tenancyStart(u);
  const lmr = (m) => L.lmrFor ? L.lmrFor(u, m) : 0;
  const months = [];
  for (let k = -12; k <= 2; k++) {
    const m = ymAdd(ym, k), st = L.unitStatus ? L.unitStatus(u, m) : { k: 'f' };
    if ((k < 0 && st.k === 'v') || (since && m < since)) continue;
    const E = inc(m).sort((a, b) => String(a.date).localeCompare(String(b.date))), rent = rentAt(m);
    const pre = lmr(m), paid = Math.round((E.reduce((a, e) => a + N(e.amount), 0) + pre) * 100) / 100;
    let on = null; if (st.k === 'p') { let c = pre; if (c >= rent) on = true; else for (const e of E) { c += N(e.amount); if (c >= rent) { on = +String(e.date).slice(8, 10) <= (N(u.due) || 1) + 5; break; } } }
    months.push(Object.assign({ ym: m, rent, paid, st: st.k, on }, pre ? { pre } : {}));
  }
  const pays = S.entries.filter(e => e.kind === 'income' && e.unit === u.id && !/late fee/i.test(e.vendor || '') && (!since || String(e.date).slice(0, 7) >= since)).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 24)
    .map(e => ({ d: String(e.date).slice(0, 10), a: N(e.amount), m: ((String(e.note || '').match(/\bBy ([A-Za-z][A-Za-z ]{1,18})/) || [])[1] || '').trim() }));
  let bills = { on: !!hu.bills, list: [] };
  if (hu.bills) {
    const BL = S.profile.bills || [], lo = ymAdd(ym, -7), n = Math.max(1, unitsIn(u.prop).length + N(p.ownerUnits)), agg = {};
    const KIND = { electric: 'Electric', gas: 'Gas / heat', water: 'Water / sewer', trash: 'Trash', internet: 'Internet' };
    for (const e of S.entries) {
      if (e.kind !== 'expense' || e.cat !== 'utilities' || e.prop !== u.prop || e.scope === 'owner') continue;
      const m = String(e.date).slice(0, 7); if (m < lo || m >= ym) continue;
      const b = e.bill && BL.find(x => x.id === e.bill), cov = b && Array.isArray(b.units) && b.units.length ? b.units : null;
      if (cov && !cov.includes(u.id)) continue;
      const type = (b && (KIND[b.util] || b.name || b.vendor)) || e.vendor || 'Utility', key = m + '|' + type;
      agg[key] = (agg[key] || 0) + N(e.amount) / (cov ? cov.length : n);
    }
    bills.list = Object.entries(agg).map(([k, v]) => ({ ym: k.split('|')[0], type: k.split('|')[1], amt: Math.round(v) }));
  }
  const ins = u.insK === 'yes' ? { need: true, has: true } : u.insK === 'req' ? { need: true, has: false } : null;
  return {
    v: 1, unit: u.name || 'Your unit', tenant: u.tenant || '', co: (L.tnCo ? L.tnCo(u) : []).map(c => c.name).filter(Boolean),
    street: street || p.name || '', city, address: p.address || '', landlord: { name: llName(), phone: h.phone || '', email: h.email || '', photo: (h.photos || {})[u.prop] || '' },
    lmr: N(u.lmr) ? { amt: N(u.lmr), month: lmrMonth(u) } : null,
    rent: rentAt(ym), due: N(u.due) || 1, lease: { start: u.leaseStart || '', end: u.leaseEnd || '', type: u.leaseType ? lab(TN.LEASE, u.leaseType) : '' }, deposit: N(u.deposit) || 0,
    mailbox: u.mailbox || '', keys: [String(u.keysDoor ?? '') !== '' ? lab(TN.NUM, u.keysDoor) + ' door' : '', String(u.keysMail ?? '') !== '' ? lab(TN.NUM, u.keysMail) + ' mailbox' : '', u.keys || ''].filter(Boolean).join(' · '),
    parking: [u.park && u.park !== 'none' ? lab(TN.PARK, u.park) : u.park === 'none' ? 'No parking' : '', u.parking || ''].filter(Boolean).join(' · '),
    pets: [u.petK ? lab(TN.PETS, u.petK) : '', u.pets || ''].filter(Boolean).join(' · '), utilsIn: u.utilsIn || [], insurance: ins,
    emergency: u.emName || u.emPhone ? { name: u.emName || '', phone: u.emPhone || '' } : null,
    pay: { venmo: h.pay.venmo || '', cashapp: h.pay.cashapp || '', zelle: h.pay.zelle || '', paypal: h.pay.paypal || '', note: h.pay.note || '' },
    months, pays, bills, market: hu.market && N(hu.market.low) ? hu.market : null,
  };
}
function tenancyStart(u) {
  const past = (u.past || []).map(t => String(t.moveOut || '').slice(0, 7)).filter(Boolean).sort().pop() || '';
  return [String(u.since || '').slice(0, 7), String(u.leaseStart || '').slice(0, 7), String(u.from || '').slice(0, 7), past].filter(Boolean).sort().pop() || '';
}
function lmrMonth(u) { const e = String(u.leaseEnd || ''); if (!e) return ''; const m = e.slice(0, 7); return +e.slice(8, 10) <= 3 ? ymAdd(m, -1) : m; }
const hash = o => { const s = JSON.stringify(o); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };

/* ---------------- talking to Supabase ---------------- */
async function q(p) { const { data, error } = await p; if (error) throw error; return data; }
async function load(force) {
  if (!sb() || window.__demo) return;
  if (!force && Date.now() - HB.lastLoad < 4000) return;
  HB.busy = true;
  try {
    const [P, U, M, V, It, B] = await Promise.all([
      q(sb().from('hub_props').select('*')), q(sb().from('hub_units').select('*')), q(sb().from('hub_members').select('*')),
      q(sb().from('hub_invites').select('*').order('created_at', { ascending: false })),
      q(sb().from('hub_items').select('*').order('created_at', { ascending: false }).limit(400)),
      q(sb().from('hub_board').select('*').order('created_at', { ascending: false }).limit(200)),
    ]);
    const mine = me();
    HB.props = P.filter(x => x.owner === mine); HB.units = U.filter(x => x.owner === mine);
    const uids = new Set(HB.units.map(x => x.id));
    HB.members = M.filter(x => uids.has(x.unit_id)); HB.invites = V; HB.items = It.filter(x => x.owner === mine); HB.board = B.filter(x => x.owner === mine);
    HB.counts = {};
    await Promise.all(HB.props.map(async p => { try { (await q(sb().rpc('hub_board_counts', { p: p.id }))).forEach(c => { (HB.counts[c.board_id] = HB.counts[c.board_id] || []).push(c); }); } catch (e) {} }));
    HB.err = ''; HB.loaded = true; HB.lastLoad = Date.now();
    await sign();
  } catch (e) { HB.err = /hub_|relation|schema cache|does not exist|PGRST20/i.test((e && (e.message || e.code)) || '') ? 'setup' : 'net'; console.warn('hub load', e); }
  HB.busy = false;
  window.__hubN = need().length;
}
async function sign() {
  const P = [];
  HB.items.forEach(i => { const d = i.data || {}; if (d.photo) P.push(d.photo); (d.photos || []).forEach(x => P.push(x)); });
  HB.board.forEach(b => { const d = b.data || {}; if (d.photo) P.push(d.photo); (d.photos || []).forEach(x => P.push(x)); });
  HB.members.forEach(m => { if (m.photo) P.push(m.photo); }); Object.values((LR() && LR().S && cfg().photos) || {}).forEach(x => P.push(x));
  const need = [...new Set(P)].filter(p => p && !HB.urls[p]); if (!need.length) return;
  try { const { data } = await sb().storage.from('hub').createSignedUrls(need, 3600 * 6); (data || []).forEach(d => { if (d.signedUrl) HB.urls[d.path] = d.signedUrl; }); } catch (e) {}
}
async function ensureProp(p) {
  const cur = hubProp(p), snap = propSnap(p), on = boardOn(p);
  if (cur && hash(cur.snap) === hash(snap) && cur.board_on === on) return cur;
  const row = await q(sb().from('hub_props').upsert({ owner: me(), prop_key: p.id, snap, board_on: on, updated_at: new Date().toISOString() }, { onConflict: 'owner,prop_key' }).select().single());
  HB.props = HB.props.filter(x => x.id !== row.id).concat(row);
  const h = cfg(), src = Object.values(h.photos || {})[0];
  if (src && !(h.photos || {})[p.id]) { try { const to = `p/${row.id}/${Date.now().toString(36)}-face.jpg`; const { error } = await sb().storage.from('hub').copy(src, to); if (!error) { h.photos[p.id] = to; LR().saveProfile(); } } catch (e) {} }
  return row;
}
async function closeHome(hu, why) {
  const row = await q(sb().from('hub_units').update({ unit_key: hu.unit_key + '@' + Date.now().toString(36), archived_at: new Date().toISOString(), snap: Object.assign({}, hu.snap, { closed: why || 'moved_out' }) }).eq('id', hu.id).select().single());
  await q(sb().from('hub_invites').update({ revoked: true }).eq('unit_id', hu.id));
  HB.units = HB.units.filter(x => x.id !== hu.id).concat(row); HB.invites.forEach(v => { if (v.unit_id === hu.id) v.revoked = true; });
  return row;
}
async function ensureUnit(u, opts) {
  const p = propById(u.prop); if (!p) throw new Error('Add this unit to a property first.');
  let cur = hubUnit(u); const pastN = (u.past || []).length;
  // A move-out was saved in Tenant files since this home was set up: close it so the next tenant starts fresh.
  if (cur && cur.snap && cur.snap.pastN != null && pastN > cur.snap.pastN) { await closeHome(cur); cur = null; if (!(opts && opts.create)) return null; }
  if (!cur && !(opts && opts.create)) return null;
  const hp = await ensureProp(p), snap = unitSnap(u);
  snap.pastN = cur && cur.snap && cur.snap.pastN != null ? cur.snap.pastN : pastN;
  if (cur && hash(cur.snap) === hash(snap) && cur.prop_id === hp.id) return cur;
  const row = await q(sb().from('hub_units').upsert({ owner: me(), prop_id: hp.id, unit_key: u.id, snap, updated_at: new Date().toISOString() }, { onConflict: 'owner,unit_key' }).select().single());
  HB.units = HB.units.filter(x => x.id !== row.id).concat(row); return row;
}
let syncing = false;
async function sync() {
  if (syncing || !HB.loaded || HB.err || !sb() || window.__demo || !LR() || !LR().S || !LR().S.profile) return;
  syncing = true;
  try {
    for (const hp of HB.props) { const p = propById(hp.prop_key); if (p) await ensureProp(p); }
    for (const hu of HB.units.filter(x => !x.archived_at)) { const u = unitOf(hu); if (u) await ensureUnit(u); }
  } catch (e) { console.warn('hub sync', e); }
  syncing = false;
}
async function addItem(unit_id, kind, data) { const row = await q(sb().from('hub_items').insert({ unit_id, kind, data }).select().single()); HB.items.unshift(row); return row; }
async function setItem(it, patch) { const row = await q(sb().from('hub_items').update(patch).eq('id', it.id).select().single()); Object.assign(it, row); return row; }
async function upload(blob, scope, id) {
  const path = `${scope}/${id}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await sb().storage.from('hub').upload(path, blob, { contentType: blob.type || 'image/jpeg' }); if (error) throw error; return path;
}
async function shrink(file, max = 1600) {
  if (!file || !/^image\//.test(file.type)) return file;
  try { const b = await createImageBitmap(file), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(x => r(x || file), 'image/jpeg', .82)); } catch (e) { return file; }
}

/* ---------------- faces ---------------- */
const face = (m, size = 36) => { const url = m && m.photo && m.show_photo !== false && HB.urls[m.photo]; const nm = (m && (m.name || m.email)) || '?', ini = nm.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  return url ? `<img src="${esc(url)}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex:none">` : `<span style="width:${size}px;height:${size}px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--acc2);color:var(--acc);font-weight:800;font-size:${Math.round(size * .36)}px">${esc(ini)}</span>`; };
async function cropSquare(file, size = 480) {
  const b = await createImageBitmap(file), s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = size;
  c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, size, size);
  return await new Promise(r => c.toBlob(x => r(x), 'image/jpeg', .86));
}

/* ---------------- what needs you ---------------- */
const TENANT_KINDS = ['paid', 'repair', 'message', 'renewal', 'plan', 'contact'];
const PRI = i => i.kind === 'paid' ? 0 : i.kind === 'repair' && i.data && i.data.urgent ? 1 : i.kind === 'plan' ? 2 : i.kind === 'message' ? 3 : i.kind === 'repair' ? 4 : 5;
function need() { return HB.items.filter(i => !i.by_owner && TENANT_KINDS.includes(i.kind) && (i.status === 'open' || (i.kind === 'repair' && i.status === 'seen'))).sort((a, b) => PRI(a) - PRI(b) || b.created_at.localeCompare(a.created_at)); }
const who = it => { const hu = HB.units.find(x => x.id === it.unit_id), u = hu && unitOf(hu), m = HB.members.find(x => x.unit_id === it.unit_id && x.user_id === it.author); return { hu, u, name: (m && m.name) || (u && u.tenant) || 'Your tenant', unit: (u && u.name) || (hu && hu.snap.unit) || '', prop: u && propById(u.prop) }; };

/* ---------------- screens ---------------- */
const CSS = `.hb-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px;border-radius:14px;background:var(--card);margin:14px 0 4px}
.hb-tabs button{min-height:40px;border:0;border-radius:10px;background:transparent;color:var(--mut);font:600 14px "Instrument Sans",system-ui,sans-serif;cursor:pointer;position:relative}
.hb-tabs button[aria-pressed=true]{background:var(--bg);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.hb-tabs b{display:inline-grid;place-items:center;min-width:19px;height:19px;padding:0 5px;margin-left:4px;border-radius:10px;background:var(--acc);color:#fff;font-size:11px}
.hb-it{background:var(--card);border-radius:16px;padding:14px 16px;margin:10px 0;border-left:4px solid var(--acc)}
.hb-it.k-repair{border-left-color:#d4952b}.hb-it.k-message{border-left-color:#4a7fd4}.hb-it.k-renewal,.hb-it.k-plan{border-left-color:#8a63d2}.hb-it.k-contact{border-left-color:var(--mut)}
.hb-hd{display:flex;align-items:center;gap:10px}.hb-hd .hb-i{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--acc2);color:var(--acc);flex:none}
.hb-hd b{display:block;font-size:15.5px;line-height:1.25}.hb-hd span{display:block;font-size:13px;color:var(--mut)}
.hb-q{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:var(--bg);font-size:15px;white-space:pre-wrap;overflow-wrap:anywhere}
.hb-ph{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.hb-ph a{width:84px;height:84px;border-radius:12px;overflow:hidden;background:var(--bg);display:block}.hb-ph img{width:100%;height:100%;object-fit:cover}
.hb-u{display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid var(--line)}.hb-u:first-of-type{border-top:0}
.hb-u .hb-n{flex:1;min-width:0}.hb-u .hb-n b{display:block}.hb-u .hb-n span{display:block;font-size:13px;color:var(--mut)}
.hb-st{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--bg);color:var(--mut);white-space:nowrap}
.hb-st.ok{background:color-mix(in srgb,var(--ok) 15%,transparent);color:var(--ok)}.hb-st.wait{background:var(--acc2);color:var(--acc)}
.hb-link{display:flex;gap:8px;align-items:center;margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--bg);font:600 14px ui-monospace,Menlo,monospace;overflow-wrap:anywhere}
.hb-seg{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px}.hb-seg button{min-height:38px;padding:6px 13px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink);font:600 13.5px "Instrument Sans",system-ui,sans-serif;cursor:pointer}
.hb-seg button[aria-pressed=true]{border-color:var(--acc);background:var(--acc2);color:var(--acc)}
.hb-b{background:var(--card);border-radius:14px;padding:12px 14px;margin:8px 0}.hb-b small{color:var(--mut)}
.hb-empty{text-align:center;padding:24px 8px;color:var(--mut)}
.hb-hero{border-radius:18px;padding:18px;margin:12px 0;background:linear-gradient(150deg,#0A1220,#16233A);color:#EEF2F8}
.hb-hero h3{font-family:"Playfair Display",Georgia,serif;font-weight:700;font-size:22px;color:#EEF2F8}.hb-hero p{color:#9AA8BD;margin:6px 0 12px;font-size:14.5px}
.hb-hero .btn{border-color:#E2B95A;color:#E2B95A}.hb-hero .btn.pri{background:#E2B95A;border-color:#E2B95A;color:#0A1220}
.hb-x{margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)}
.hb-bars{display:flex;align-items:flex-end;gap:8px;margin:12px 0 8px}.hb-bars>div{flex:1;min-width:0;text-align:center}.hb-bars em{display:block;font:600 11.5px "Instrument Sans",system-ui,sans-serif;color:var(--mut);margin-bottom:3px}.hb-bars i{display:block;border-radius:6px 6px 2px 2px;background:color-mix(in srgb,var(--acc) 62%,var(--bg))}.hb-bars .hi i{background:var(--acc)}.hb-bars .hi em{color:var(--ink)}.hb-bars span{display:block;font-size:11.5px;color:var(--mut);margin-top:4px}
.hb-gauge{position:relative;height:9px;border-radius:9px;margin:12px 0 7px;background:linear-gradient(90deg,#3FD39C,#E2B95A 55%,#F08A7A)}.hb-gauge i{position:absolute;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:#fff;border:4px solid #14181f;box-shadow:0 0 0 1px rgba(255,255,255,.35)}.hb-gl{display:flex;justify-content:space-between;font-size:12px;color:var(--mut)}
.hb-only{display:flex;gap:8px;align-items:flex-start;margin-top:12px;padding:10px 12px;border-radius:12px;background:var(--bg)}.hb-only svg{flex:none;margin-top:3px}
#v-hub a.btn{text-decoration:none;display:inline-flex;align-items:center}`;
function ensureCSS() { if (!$('#hbCSS')) { const s = document.createElement('style'); s.id = 'hbCSS'; s.textContent = CSS; document.head.appendChild(s); } }

function render() {
  ensureCSS();
  const el = $('#hubBody'); if (!el) return;
  if (!LR() || !LR().S || !LR().S.profile) { el.innerHTML = '<p class="small mut">Loading…</p>'; return; }
  if (window.__demo) { el.innerHTML = heroCard(true) + `<div class="card"><p class="small" style="margin:0">The tenant hub connects to your real account, so it’s off in this demo. Open the tenant demo to see what your tenants get.</p></div>`; return; }
  if (!HB.loaded && !HB.err) { el.innerHTML = '<p class="small mut">Loading your tenant hub…</p>'; load(true).then(() => { render(); sync().then(() => { if (location.hash === '#hub') render(); }); }); return; }
  if (HB.err === 'setup') { el.innerHTML = `<div class="card"><h3>One step left</h3><p class="small">Run the <b>hub SQL</b> once in Supabase (SQL Editor > New query > paste > Run). Then come back here.</p><div class="actions"><button class="btn sm pri" type="button" data-hb="reload">I ran it</button></div></div>`; return; }
  if (HB.err === 'net') { el.innerHTML = `<div class="card"><p class="small" style="margin:0">Couldn’t reach the tenant hub. Check your connection.</p><div class="actions"><button class="btn sm" type="button" data-hb="reload">Try again</button></div></div>`; return; }
  const n = need().length;
  if (!HB.tab) HB.tab = n ? 'inbox' : 'homes';
  const T = [['inbox', 'Inbox', n], ['homes', 'Homes', 0], ['board', 'Bulletin', 0], ['set', 'Settings', 0]];
  el.innerHTML = (HB.units.length ? '' : heroCard()) + `<div class="hb-tabs" role="group" aria-label="Tenant hub sections">${T.map(([k, l, c]) => `<button type="button" data-hbtab="${k}" aria-pressed="${HB.tab === k}">${l}${c ? `<b>${c}</b>` : ''}</button>`).join('')}</div><div id="hbPane">${({ inbox: paneInbox, homes: paneHomes, board: paneBoard, set: paneSet }[HB.tab] || paneHomes)()}</div>`;
}
function heroCard(demo) {
  return `<div class="hb-hero"><h3>Give your tenants their own app</h3><p>They pay rent with one tap, tell you when they paid, send repair requests with photos and see your bulletin board. You confirm payments here and Larenta sends the receipt.</p>
    <div class="actions" style="margin-top:0">${demo ? '' : `<button class="btn sm pri" type="button" data-hbtab="homes">Invite a tenant</button>`}<a class="btn sm" href="${HUB_URL}?demo" target="_blank" rel="noopener">See what tenants see</a></div></div>`;
}

/* inbox */
function paneInbox() {
  const L = need(), done = HB.items.filter(i => !i.by_owner && TENANT_KINDS.includes(i.kind) && !L.includes(i)).slice(0, 12);
  if (!L.length && !done.length) return `<div class="hb-empty"><b>Nothing yet</b><p class="small">When tenants tell you they paid, ask for a repair or send a message, it shows up here.</p></div>`;
  return (L.length ? L.map(itemCard).join('') : `<div class="hb-empty"><b>All caught up</b></div>`) + (done.length ? `<h3 style="margin:20px 0 6px;font-size:18px">Earlier</h3>${done.map(i => { const w = who(i); return `<div class="hb-b"><b>${esc(w.name)}</b> <small>· ${esc(w.unit)} · ${ago(i.created_at)}</small><div class="small">${esc(summary(i))}</div></div>`; }).join('')}` : '');
}
function summary(i) {
  const d = i.data || {};
  return i.kind === 'paid' ? `Said they paid ${money(d.amount)} · ${i.status === 'confirmed' ? 'confirmed' : i.status === 'declined' ? 'not found' : 'waiting'}`
    : i.kind === 'repair' ? `${d.cat || 'Repair'}${d.where ? ' · ' + d.where : ''} · ${i.status}` : i.kind === 'message' ? '“' + String(d.text || '').slice(0, 90) + '”'
    : i.kind === 'renewal' ? 'Renewal: ' + ({ yes: 'wants to renew', unsure: 'not sure yet', moving: 'moving out' }[d.answer] || '') : i.kind === 'plan' ? `Payment plan · ${i.status}` : `Updated ${d.field || 'info'}`;
}
const photos = L => (L || []).filter(p => HB.urls[p]).length ? `<div class="hb-ph">${L.filter(p => HB.urls[p]).map(p => `<a href="${esc(HB.urls[p])}" target="_blank" rel="noopener"><img src="${esc(HB.urls[p])}" alt="Photo from tenant"></a>`).join('')}</div>` : '';
function itemCard(i) {
  const d = i.data || {}, w = who(i), open = HB.open[i.id];
  const mem = HB.members.find(x => x.unit_id === i.unit_id && x.user_id === i.author), ph = String((w.u && w.u.phone) || '').replace(/[^\d+]/g, '');
  const head = (ic, t) => `<div class="hb-hd">${face(mem || { name: w.name }, 40)}<div style="flex:1;min-width:0"><span style="color:var(--acc);font-weight:700;font-size:12.5px;display:flex;align-items:center;gap:4px">${SVG(IC[ic], 13)} ${esc(first(w.name))} → you</span><b>${t}</b><span>${esc(w.name)} · ${esc(w.unit)}${w.prop ? ' · ' + esc(w.prop.name) : ''} · ${ago(i.created_at)}</span></div></div>`;
  const talk = ph.length >= 10 ? `<a class="btn sm" href="tel:${esc(ph)}">Call ${esc(first(w.name))}</a><a class="btn sm" href="sms:${esc(ph)}">Text</a>` : '';
  const reply = (ph, act, lbl) => `<label class="small" for="hbr-${i.id}" style="margin-top:10px">Reply <span class="mut">(optional)</span></label><textarea id="hbr-${i.id}" style="min-height:64px" placeholder="${esc(ph)}"></textarea>${act ? `<div class="actions" style="margin-top:8px"><button class="btn sm pri" type="button" data-hb="${act}" data-id="${i.id}">${lbl}</button></div>` : ''}`;
  if (i.kind === 'paid') {
    const m = d.month || ymNow();
    return `<div class="hb-it k-paid">${head('pay', `Says they paid ${money(d.amount)}`)}
      <div class="hb-q">For ${mon(m)} ${String(m).slice(0, 4)} rent · ${esc(d.method || 'Other')} · paid ${d.date ? fDay(d.date) : 'recently'}${d.note ? `\n“${esc(d.note)}”` : ''}</div>${photos(d.photo ? [d.photo] : [])}
      <p class="small mut" style="margin:10px 0 0">Check your ${esc(d.method || 'account')}. Confirming adds it to your rent tracker and sends ${esc(first(w.name))} a receipt.</p>
      <div class="actions" style="margin-top:10px"><button class="btn sm pri" type="button" data-hb="confirm" data-id="${i.id}">Confirm and send receipt</button><button class="btn sm" type="button" data-hb="notyet" data-id="${i.id}">I don’t see it yet</button></div></div>`;
  }
  if (i.kind === 'repair') {
    const st = i.status;
    return `<div class="hb-it k-repair">${head('wrench', `${esc(d.cat || 'Repair')}${d.where ? ' · ' + esc(d.where) : ''}${d.urgent ? ' · <span style="color:#d4402b">urgent</span>' : ''}`)}
      <div class="hb-q">${esc(d.text || '')}</div>${photos(d.photos)}<p class="small mut" style="margin:8px 0 0">${d.enter === 'yes' ? 'OK to go in if they’re not home.' : 'Call them before going in.'}</p>
      ${(d.updates || []).length ? `<p class="small" style="margin:8px 0 0">Last update: “${esc(d.updates[d.updates.length - 1].text)}”</p>` : ''}
      <div class="hb-seg" role="group" aria-label="Status">${[['seen', 'Got it'], ['scheduled', 'Scheduled'], ['done', 'Fixed']].map(([k, l]) => `<button type="button" data-hb="rpst" data-id="${i.id}" data-v="${k}" aria-pressed="${st === k}">${l}</button>`).join('')}</div>
      <input id="hbw-${i.id}" placeholder="When you’ll come, like “Friday 10 AM”" value="${esc(d.when || '')}" style="margin-top:6px">
      ${reply('Like “I’ll bring a new faucet Friday.”', 'rpsave', 'Send update')}${talk ? `<div class="actions" style="margin-top:8px">${talk}</div>` : ''}</div>`;
  }
  if (i.kind === 'message') return `<div class="hb-it k-message">${head('chat', 'Private message to you')}<div class="hb-q">${esc(d.text || '')}</div>${photos(d.photo ? [d.photo] : [])}${reply('Your reply goes only to ' + first(w.name), 'msgreply', 'Reply to ' + first(w.name))}<div class="actions" style="margin-top:8px"><button class="btn sm" type="button" data-hb="read" data-id="${i.id}">Mark as read</button>${talk}</div></div>`;
  if (i.kind === 'renewal') {
    const A = { yes: 'Wants to renew', unsure: 'Not sure yet', moving: 'Plans to move out' }[d.answer] || 'Answered';
    return `<div class="hb-it k-renewal">${head('cal', 'Lease renewal: ' + A)}${d.note ? `<div class="hb-q">“${esc(d.note)}”</div>` : ''}
      <div class="actions" style="margin-top:10px"><button class="btn sm" type="button" data-hb="read" data-id="${i.id}">Got it</button>${d.answer !== 'moving' ? `<button class="btn sm pri" type="button" data-hb="offerOpen" data-id="${i.id}">Send a renewal offer</button>` : ''}</div>
      ${d.answer !== 'moving' ? billsCard(w.hu, w.u) : ''}${open ? offerForm(i) : ''}</div>`;
  }
  if (i.kind === 'plan') return `<div class="hb-it k-plan">${head('clock', 'Asks for more time')}<div class="hb-q">Can pay ${money(d.now || 0)} now and the rest by ${d.by ? fDay(d.by) : '?'}${d.note ? `\n“${esc(d.note)}”` : ''}</div>${reply('Optional note', '', '')}<div class="actions" style="margin-top:8px"><button class="btn sm pri" type="button" data-hb="plan" data-v="approved" data-id="${i.id}">Approve</button><button class="btn sm" type="button" data-hb="plan" data-v="declined" data-id="${i.id}">Decline</button></div></div>`;
  return `<div class="hb-it k-contact">${head('user', 'Updated: ' + esc(d.field || 'their info'))}<div class="hb-q">${esc(d.value || '')}</div><p class="small mut" style="margin:8px 0 0">Copy it into Tenant files, then mark it done.</p><div class="actions" style="margin-top:8px"><a class="btn sm" href="#tenants">Open Tenant files</a><button class="btn sm pri" type="button" data-hb="read" data-id="${i.id}" data-v="done">Done</button></div></div>`;
}
function offerForm(i) {
  const w = who(i), r = w.u ? N(w.u.rent) : 0;
  return `<div class="hb-x"><div class="grid2"><div><label for="hbo-r">New rent</label><input id="hbo-r" inputmode="decimal" value="${r || ''}"></div><div><label for="hbo-t">Term</label><select id="hbo-t"><option>12 months</option><option>6 months</option><option>Month to month</option></select></div></div>
    <label for="hbo-b">Answer by</label><input id="hbo-b" type="date" min="${today()}"><label for="hbo-n">Note</label><textarea id="hbo-n" style="min-height:64px" placeholder="Like “Thanks for a great year!”"></textarea>
    <div class="actions"><button class="btn sm pri" type="button" data-hb="offerSend" data-id="${i.id}">Send offer</button></div></div>`;
}

/* homes */
function paneHomes() {
  const P = props(); if (!P.length) return `<div class="hb-empty">Add a property first, then invite your tenants here.</div>`;
  return P.map(p => {
    const U = unitsIn(p.id), on = boardOn(p), mode = cfg().board[p.id] || 'auto';
    return `<div class="card"><div class="hb-hd"><span class="hb-i">${SVG(IC.home)}</span><div style="flex:1;min-width:0"><b>${esc(p.name || 'Property')}</b><span>${esc(p.address || '')}</span></div></div>
      ${HB.bill && HB.bill.pid === p.id ? billFlow(p) : `<div class="actions" style="margin-top:10px"><button class="btn sm" type="button" data-hb="billOpen" data-p="${esc(p.id)}">${SVG(IC.bill, 16)} Share a utility bill</button></div>`}
      <div style="margin-top:10px">${U.map(u => unitRow(u)).join('') || '<p class="small mut">No units yet.</p>'}</div>
      <div class="hb-x"><div class="small"><b>Bulletin board</b> · ${on ? 'on, shared by everyone here' : 'off, your posts go straight to the tenant'}</div><div class="hb-seg">${[['auto', `Auto (${U.length >= 3 ? 'on' : 'off'} for ${U.length} unit${U.length === 1 ? '' : 's'})`], ['on', 'On'], ['off', 'Off']].map(([k, l]) => `<button type="button" data-hb="boardmode" data-p="${esc(p.id)}" data-v="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div></div></div>`;
  }).join('');
}
function unitRow(u) {
  const hu = hubUnit(u), M = hu ? HB.members.filter(m => m.unit_id === hu.id) : [], inv = hu && HB.invites.find(v => v.unit_id === hu.id && !v.revoked && new Date(v.expires_at) > new Date() && v.uses < v.max_uses), open = HB.open['u' + u.id];
  const st = M.length ? `<span class="hb-st ok">${SVG(IC.check, 13)} ${esc(first(M[0].name) || 'Joined')}${M.length > 1 ? ' +' + (M.length - 1) : ''}</span>` : inv ? '<span class="hb-st wait">Invited</span>' : u.notRented ? '<span class="hb-st">Vacant</span>' : '<span class="hb-st">Not invited</span>';
  const former = pastHomes(u).filter(x => new Date(x.archived_at) > new Date(Date.now() - 90 * 864e5)).map(x => { const fm = HB.members.find(m => m.unit_id === x.id); return fm ? `<div class="small mut" style="margin-top:2px">Former: ${esc(fm.name || fm.email || 'tenant')} · receipts only until ${fDay(new Date(new Date(x.archived_at).getTime() + 90 * 864e5).toISOString())}</div>` : ''; }).join('');
  let h = `<div class="hb-u"><div class="hb-n"><b>${esc(u.name || 'Unit')}</b><span>${esc(u.tenant || 'No tenant entered')}</span>${former}</div>${st}${M.length || inv ? `<button class="btn sm" type="button" data-hb="unit" data-u="${esc(u.id)}" aria-expanded="${!!open}">${open ? 'Close' : 'Manage'}</button>` : `<button class="btn sm pri" type="button" data-hb="invite" data-u="${esc(u.id)}">Invite</button>`}</div>`;
  if (!open) return h;
  const hc = cfg().units[u.id] || {}, link = inv ? HUB_URL + '?join=' + inv.code : '';
  h += `<div class="hb-b" style="margin-top:0">`;
  if (link) {
    const msg = `Hi ${first(u.tenant) || 'there'}! Here’s your link to the Larenta app for ${u.name || 'your home'}: pay rent, send repair requests and get your receipts. ${link}`;
    const ph = String(u.phone || '').replace(/[^\d+]/g, '');
    h += `<div class="small"><b>Invite link</b> · works for up to ${inv.max_uses} people on this lease · expires ${fDay(inv.expires_at)}</div><div class="hb-link">${SVG(IC.link, 16)}<span style="flex:1">${esc(link)}</span></div><div class="small mut" style="margin-top:6px">Code: <b style="letter-spacing:.12em">${esc(inv.code)}</b></div>
      <div class="actions" style="margin-top:8px"><button class="btn sm pri" type="button" data-hb="share" data-t="${esc(msg)}" data-l="${esc(link)}">Share</button><button class="btn sm" type="button" data-hb="copy" data-t="${esc(link)}">Copy link</button>${ph.length >= 10 ? `<a class="btn sm" href="sms:${esc(ph)}?&body=${encodeURIComponent(msg)}">Text it</a>` : ''}${u.email ? `<a class="btn sm" href="mailto:${esc(u.email)}?subject=${encodeURIComponent('Your Larenta tenant app')}&body=${encodeURIComponent(msg)}">Email it</a>` : ''}</div>`;
  } else h += `<div class="actions" style="margin-top:0"><button class="btn sm pri" type="button" data-hb="invite" data-u="${esc(u.id)}">${M.length ? 'New invite link' : 'Create invite link'}</button></div><p class="small mut" style="margin:6px 0 0">Your tenant opens the link, types their email and gets a sign-in code. No password.</p>`;
  if (M.length) h += `<div class="small" style="margin-top:12px"><b>Joined</b></div>${M.map(m => `<div class="hb-u" style="padding:8px 0">${face(m, 34)}<div class="hb-n"><b>${esc(m.name || m.email || 'Tenant')}</b><span>${esc(m.email || '')} · joined ${fDay(m.joined_at)}</span></div><button class="btn sm" type="button" data-hb="kick" data-unit="${esc(hu.id)}" data-user="${esc(m.user_id)}">Remove</button></div>`).join('')}`;
  h += `<div class="hb-x"><label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" data-hb="bills" data-u="${esc(u.id)}" ${hc.bills ? 'checked' : ''} style="width:20px;min-height:20px;margin-top:2px"><span class="small"><b>Show utility costs from my books</b><br>Your tenant sees this unit’s share of utility bills by month, plus a heads-up when bills run high. Good for units with utilities included.</span></label></div>`;
  if (hu) h += billsCard(hu, u);
  h += `<div class="hb-x"><button class="btn sm" type="button" data-hb="billOpen" data-p="${esc(u.prop)}" data-u="${esc(u.id)}">${SVG(IC.bill, 16)} Share a bill with ${esc(first(u.tenant) || 'this unit')}</button></div>`;
  const mk = hc.market || {};
  h += `<div class="hb-x"><div class="small"><b>Rent check</b> <span class="mut">· optional. Shows your tenant how their rent compares.</span></div><div class="grid2"><div><label for="hbm-l-${u.id}">Similar places from</label><input id="hbm-l-${u.id}" inputmode="decimal" value="${esc(mk.low || '')}" placeholder="1350"></div><div><label for="hbm-h-${u.id}">to</label><input id="hbm-h-${u.id}" inputmode="decimal" value="${esc(mk.high || '')}" placeholder="1500"></div></div><label for="hbm-n-${u.id}">Compared with</label><input id="hbm-n-${u.id}" value="${esc(mk.note || '')}" placeholder="2-bed places nearby with utilities included"><div class="actions" style="margin-top:8px"><button class="btn sm" type="button" data-hb="market" data-u="${esc(u.id)}">Save</button>${mk.low ? `<button class="btn sm" type="button" data-hb="marketOff" data-u="${esc(u.id)}">Hide it</button>` : ''}</div></div>`;
  if (hu) h += `<div class="hb-x"><button class="btn sm" type="button" data-hb="msgOpen" data-u="${esc(hu.id)}">Message ${esc(first(u.tenant) || 'tenant')}</button>${HB.open['m' + hu.id] ? `<textarea id="hbm-${hu.id}" style="margin-top:8px;min-height:64px" placeholder="Only ${esc(first(u.tenant) || 'your tenant')} sees this"></textarea><div class="actions" style="margin-top:8px"><button class="btn sm pri" type="button" data-hb="msgSend" data-u="${esc(hu.id)}">Send</button></div>` : ''}</div>`;
  if (hu) h += `<div class="hb-x"><div class="small"><b>Tenant moving out?</b> Save it in Tenant files (Tenant moved out) and the hub closes their home by itself. Or close it now:</div><div class="actions" style="margin-top:8px"><button class="btn sm" type="button" data-hb="endhome" data-u="${esc(u.id)}">Close their access now</button></div><p class="small mut" style="margin:6px 0 0">They keep their receipts, read-only, for 90 days. The next tenant starts fresh: no old messages, payments or receipts.</p></div>`;
  return h + '</div>';
}

/* bills and renewal: the same picture the tenant gets, from the same numbers and the same math as their app */
function billsLook(hu) {
  const b = ((hu && hu.snap) || {}).bills || {}, L = (b.list || []).slice();
  if (hu) HB.items.filter(i => i.unit_id === hu.id && i.kind === 'bill' && i.data && i.data.ym && N(i.data.amount)).forEach(i => { if (!(b.list || []).some(x => x.ym === i.data.ym) && !L.some(x => x.ym === i.data.ym && x.type === i.data.type)) L.push({ ym: i.data.ym, type: i.data.type || 'Utility', amt: N(i.data.share) || N(i.data.amount) }); });
  const by = {}; L.forEach(x => { by[x.ym] = (by[x.ym] || 0) + N(x.amt); });
  const months = Object.keys(by).sort().filter(ym => by[ym] > 0).slice(-6).map(ym => ({ ym, amt: Math.round(by[ym]) }));
  if (!months.length) return null;
  const last = months[months.length - 1], prior = months.slice(0, -1).map(m => m.amt).sort((a, c) => a - c);
  const usual = prior.length ? prior[Math.floor((prior.length - 1) / 2)] : 0, ratio = usual ? last.amt / usual : 1;
  const recent = months.slice(-3).reduce((a, m) => a + m.amt, 0) / Math.min(3, months.length);
  const base = prior.length ? prior.reduce((a, c) => a + c, 0) / prior.length : recent, trend = base ? recent / base : 1;
  return { months, last, usual, high: ratio >= 1.35 && last.amt - usual >= 40, trend, recent: Math.round(recent), pos: trend <= 1.1 ? 0 : trend <= 1.35 ? 1 : 2 };
}
function billsCard(hu, u) {
  const b = billsLook(hu); if (!b) return '';
  const nm = first(u && u.tenant) || 'your tenant', labs = ['Likely the same', 'Might go up a little', 'More likely to go up'], max = Math.max(...b.months.map(m => m.amt), b.usual) * 1.15 || 1, rent = u && LR().rentAt ? N(LR().rentAt(u, ymNow())) : N(u && u.rent);
  let h = `<div class="hb-x hb-br"><div class="small"><b>Bills and renewal</b> <span class="mut">· ${esc(nm)} ${HB.members.some(m => m.unit_id === hu.id) ? 'sees this too' : 'will see this too after joining'}</span></div>
    <div class="hb-bars" role="img" aria-label="${esc(b.months.map(m => mon(m.ym) + ' ' + money(m.amt)).join(', '))}">${b.months.map((m, i) => `<div class="${i === b.months.length - 1 && b.high ? 'hi' : ''}"><em>${money(m.amt)}</em><i style="height:${Math.max(4, m.amt / max * 74).toFixed(0)}px"></i><span>${esc(String(mon(m.ym)).slice(0, 3))}</span></div>`).join('')}</div>
    ${b.usual ? `<div class="small mut">Usual ${money(b.usual)} a month${b.high ? `. <b style="color:var(--acc)">${esc(mon(b.last.ym))} ran high.</b>` : ''}</div>` : ''}`;
  if (b.months.length >= 3) h += `<div class="small mut" style="margin-top:12px">Rent at renewal, based on utility costs</div><b style="display:block;font-size:17px">${labs[b.pos]}</b>
    <div class="hb-gauge" role="img" aria-label="${labs[b.pos]}"><i style="left:${[14, 50, 86][b.pos]}%"></i></div><div class="hb-gl"><span>Same</span><span>A little more</span><span>More</span></div>
    <p class="small mut" style="margin:8px 0 0">A guide from utility costs only. You decide the terms.</p>`;
  else h += `<p class="small mut" style="margin:8px 0 0">The renewal gauge shows up for both of you after 3 months of bills.</p>`;
  if (rent > 0) h += `<div class="hb-only small">${SVG(IC.lock || IC.user, 14)}<span><b>Only you see this:</b> utilities have run about ${money(b.recent)} a month here lately, or ${Math.round(b.recent / rent * 100)}% of the ${money(rent)} rent.</span></div>`;
  return h + '</div>';
}

/* share a utility bill: snap it, Larenta reads it, it goes to the tenants on that bill (and your books) */
const BTYPES = [['electric', 'Electric'], ['gas', 'Gas / heat'], ['water', 'Water / sewer'], ['trash', 'Trash'], ['internet', 'Internet'], ['other', 'Other']];
const UNITS_OF = ['kWh', 'therms', 'ccf', 'gallons', ''];
function billMatch(pid, type, ids) {
  const BL = (LR().S.profile.bills || []).filter(b => b.prop === pid && !b.off && b.util === type); if (!BL.length) return null;
  return BL.find(b => Array.isArray(b.units) && b.units.length && ids.every(id => b.units.includes(id))) || BL.find(b => !Array.isArray(b.units) || !b.units.length) || BL[0];
}
function billExisting(pid, d) {
  const L = LR(), b = billMatch(pid, d.type, [...HB.bill.units]);
  if (b && L.billEntry) { const e = L.billEntry(b, d.ym); if (e) return e; }
  const t = new Date(d.end || d.ym + '-15').getTime();
  return L.S.entries.find(e => e.kind === 'expense' && e.cat === 'utilities' && e.prop === pid && Math.abs(N(e.amount) - N(d.amount)) < 1 && Math.abs(new Date(e.date).getTime() - t) < 25 * 864e5) || null;
}
function billFlow(p) {
  const B = HB.bill, d = B.d || {}, U = unitsIn(p.id), n = B.units.size + (B.own ? N(p.ownerUnits) : 0), share = n ? Math.round(N(d.amount) / n * 100) / 100 : 0;
  let h = `<div class="hb-b" style="margin-top:12px;border:1px solid var(--line)"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1">Share a utility bill</b><button class="btn sm" type="button" data-hb="billCancel">Cancel</button></div>`;
  if (B.step === 'pick') return h + `<p class="small mut" style="margin:6px 0 10px">Take a photo of the bill. Larenta reads the amount, dates and usage for you.</p><label class="btn pri" style="display:inline-flex;gap:8px;cursor:pointer">${SVG(IC.cam, 18)} Snap or choose the bill<input type="file" accept="image/*" data-hb="billFile" hidden></label></div>`;
  const th = B.url ? `<img src="${esc(B.url)}" alt="The bill" style="width:72px;height:92px;object-fit:cover;border-radius:10px;flex:none">` : '';
  if (B.step === 'reading') return h + `<div style="display:flex;gap:12px;align-items:center;margin-top:10px">${th}<div class="small"><b>Larenta is reading the bill…</b><br><span class="mut">Amount, billing dates and usage</span></div></div></div>`;
  const ex = billExisting(p.id, d), mb = billMatch(p.id, d.type, [...B.units]);
  h += `<div style="display:flex;gap:12px;align-items:flex-start;margin-top:10px">${th}<div class="small" style="flex:1">${B.read ? `<b style="color:var(--ok)">${SVG(IC.check, 13)} Read by Larenta.</b> Check it, then share.` : `<b>Fill in the details.</b> ${B.err ? esc(B.err) : ''}`}</div></div>
    <div class="grid2"><div><label for="hbB-t">Type</label><select id="hbB-t" data-hb="billField" data-k="type">${BTYPES.map(([k, l]) => `<option value="${k}"${d.type === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div><div><label for="hbB-m">For month</label><input id="hbB-m" type="month" data-hb="billField" data-k="ym" value="${esc(d.ym || '')}"></div></div>
    <label for="hbB-a">Bill total</label><input id="hbB-a" inputmode="decimal" data-hb="billField" data-k="amount" value="${esc(d.amount || '')}">
    <label for="hbB-u">Usage <span class="mut">(optional)</span></label><div style="display:flex;gap:8px"><input id="hbB-u" inputmode="decimal" data-hb="billField" data-k="usage" value="${esc(d.usage ?? '')}" style="flex:1" placeholder="Like 1712"><select data-hb="billField" data-k="usageUnit" aria-label="Usage unit" style="width:120px">${UNITS_OF.map(x => `<option value="${x}"${(d.usageUnit || '') === x ? ' selected' : ''}>${x || 'unit'}</option>`).join('')}</select></div>
    <div class="grid2"><div><label for="hbB-s">Billing period from</label><input id="hbB-s" type="date" data-hb="billField" data-k="start" value="${esc(d.start || '')}"></div><div><label for="hbB-e">to</label><input id="hbB-e" type="date" data-hb="billField" data-k="end" value="${esc(d.end || '')}"></div></div>
    <label for="hbB-n">Note for tenants <span class="mut">(optional)</span></label><input id="hbB-n" data-hb="billField" data-k="note" value="${esc(d.note || '')}" placeholder="Like “Most of this was heating.”">
    <div class="small" style="margin-top:12px"><b>Who is on this bill?</b></div>
    ${U.map(u => `<label style="display:flex;gap:10px;align-items:center;font-weight:500;margin:6px 0"><input type="checkbox" data-hb="billUnit" data-u="${esc(u.id)}" ${B.units.has(u.id) ? 'checked' : ''} style="width:20px;min-height:20px"><span class="small">${esc(u.name)}${u.tenant ? ' · ' + esc(u.tenant) : ''}${hubUnit(u) ? '' : ' <span class="mut">(not in the hub yet)</span>'}</span></label>`).join('')}
    ${N(p.ownerUnits) ? `<label style="display:flex;gap:10px;align-items:center;font-weight:500;margin:6px 0"><input type="checkbox" data-hb="billOwn" ${B.own ? 'checked' : ''} style="width:20px;min-height:20px"><span class="small">My own unit</span></label>` : ''}
    <p class="small" id="hbBShare" style="margin:6px 0 0">${n && N(d.amount) ? `Each unit’s share: <b>${money(share, 2)}</b>${n > 1 ? ` (${money(d.amount, 2)} ÷ ${n})` : ''}` : ''}</p>
    <div class="hb-x"><label style="display:flex;gap:10px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" data-hb="billBooks" ${B.books ? 'checked' : ''} style="width:20px;min-height:20px;margin-top:2px"><span class="small">${ex ? (Math.abs(N(ex.amount) - N(d.amount) * (mb && mb.pct != null && mb.pct !== '' ? N(mb.pct) / 100 : 1)) < 1 ? `<b>Already in your books</b> (${money(ex.amount, 2)} on ${fDay(ex.date)}). Attach this photo to it.` : `<b>Update my books</b> from ${money(ex.amount, 2)} to this bill’s amount and attach the photo.`) : `<b>Add it to my books</b> as ${/^[aeiou]/i.test((BTYPES.find(x => x[0] === d.type) || ['', 'utility'])[1]) ? 'an' : 'a'} ${esc((BTYPES.find(x => x[0] === d.type) || ['', 'utility'])[1].toLowerCase())} expense${mb ? ` under “${esc(mb.name || mb.vendor)}”` : ''}, with the photo.`}</span></label></div>
    <div class="actions"><button class="btn pri" type="button" data-hb="billShare">Share with ${B.units.size === 1 ? 'this tenant' : 'these tenants'}</button></div><p class="small mut" id="hbBErr" style="margin:6px 0 0">${[...B.units].some(id => { const u = units().find(x => x.id === id); return u && !hubUnit(u); }) ? 'Units not in the hub yet will see it after they join, if you turn on utility costs for them.' : ''}</p></div>`;
  return h;
}
async function billRead(file) {
  const B = HB.bill; B.blob = await shrink(file); B.url = URL.createObjectURL(B.blob); B.step = 'reading'; render();
  const prev = ymAdd(ymNow(), -1); B.d = { type: 'electric', ym: prev, amount: '', usage: '', usageUnit: '', start: '', end: '', note: '' };
  try {
    const ai = await window.claude.use('sample');
    const j = await ai.json('Read this utility bill for a landlord. Reply with JSON: {"type": one of "electric","gas","water","trash","internet","other", "vendor": the company, "amount": the total amount due as a number, "period_start": "YYYY-MM-DD" or "", "period_end": "YYYY-MM-DD" or "", "due_date": "YYYY-MM-DD" or "", "usage": the usage as a number or null (electric in kWh, gas in therms or ccf, water in gallons), "usage_unit": "kWh", "therms", "ccf", "gallons" or "", "service_address": the service address or ""}', { images: [B.blob], fast: true });
    const ty = BTYPES.some(x => x[0] === j.type) ? j.type : 'other', end = /^\d{4}-\d\d-\d\d$/.test(j.period_end || '') ? j.period_end : '', due = /^\d{4}-\d\d-\d\d$/.test(j.due_date || '') ? j.due_date : '';
    B.d = { type: ty, vendor: String(j.vendor || '').slice(0, 60), ym: (end || due || prev).slice(0, 7), amount: N(j.amount) ? Math.round(N(j.amount) * 100) / 100 : '', usage: N(j.usage) || '', usageUnit: UNITS_OF.includes(j.usage_unit) ? j.usage_unit : '', start: /^\d{4}-\d\d-\d\d$/.test(j.period_start || '') ? j.period_start : '', end, note: '' };
    B.read = true;
  } catch (e) { B.read = false; B.err = /plan|allowance/i.test((e && (e.message || e.code)) || '') ? 'Larenta AI is paused on your plan, so type the numbers.' : 'Couldn’t read it this time, so type the numbers.'; }
  const mb = billMatch(B.pid, B.d.type, [...B.units]);
  if (mb && Array.isArray(mb.units) && mb.units.length && !B.fixedUnits) B.units = new Set(mb.units.filter(id => id !== 'own')), B.own = mb.units.includes('own');
  B.books = true; B.step = 'form'; render();
}
async function billShare(btn) {
  const L = LR(), B = HB.bill, d = B.d, p = propById(B.pid), er = $('#hbBErr'), amt = Math.round(N(String(d.amount).replace(/[^\d.]/g, '')) * 100) / 100;
  if (!amt) { er.textContent = 'Add the bill total.'; return; }
  if (!/^\d{4}-\d\d$/.test(d.ym || '')) { er.textContent = 'Pick the month.'; return; }
  if (!B.units.size && !B.own) { er.textContent = 'Pick who is on this bill.'; return; }
  busy(btn, true);
  try {
    const n = B.units.size + (B.own ? N(p.ownerUnits) : 0), share = Math.round(amt / n * 100) / 100, label = (BTYPES.find(x => x[0] === d.type) || ['', 'Utility'])[1];
    let sent = 0;
    for (const id of B.units) {
      const u = units().find(x => x.id === id), hu = u && hubUnit(u); if (!hu) continue;
      const photo = B.blob ? await upload(B.blob, 'u', hu.id) : '';
      await addItem(hu.id, 'bill', { type: label, util: d.type, ym: d.ym, amount: amt, share, units: n, usage: N(d.usage) || null, usageUnit: d.usageUnit || '', start: d.start || '', end: d.end || '', vendor: d.vendor || '', note: d.note || '', photo });
      sent++;
    }
    if (B.books) {
      const ex = billExisting(B.pid, d), mb = billMatch(B.pid, d.type, [...B.units]);
      let e = ex ? Object.assign({}, ex) : mb && L.billDoc ? L.billDoc(mb, d.ym, amt) : { id: (L.uid ? L.uid('exp-') : 'exp-' + Date.now().toString(36)), kind: 'expense', date: d.end || d.ym + '-15', prop: B.pid, scope: 'common', cat: 'utilities', treat: 'expense', amount: amt, vendor: d.vendor || label, desc: `${label}, ${p.name || ''}, ${mon(d.ym)} ${d.ym.slice(0, 4)}`, note: 'From a bill shared in the tenant hub.', created: Date.now() };
      if (ex && mb && L.billDoc) e.amount = L.billDoc(mb, d.ym, amt).amount; else if (ex) e.amount = amt;
      if (d.usage) e.note = [e.note, `${N(d.usage).toLocaleString('en-US')} ${d.usageUnit || ''}`.trim()].filter(Boolean).join(' · ');
      if (B.blob && !e.assetId) { try { const assets = await window.claude.use('assets'); const r = await assets.upload(B.blob, { type: 'image/jpeg' }); e.assetId = r.id; e.assetType = r.contentType; } catch (x) {} }
      await L.putEntry(e);
    }
    await sign(); HB.bill = null;
    toast(sent ? `Shared with ${sent} tenant${sent === 1 ? '' : 's'}${B.books ? ' and saved to your books' : ''}` : B.books ? 'Saved to your books. Invite tenants to share bills with them.' : 'Saved');
    setTimeout(() => sync(), 2500);
  } catch (x) { busy(btn, false); err(x); return; }
  render();
}

/* bulletin */
function paneBoard() {
  const P = props(); if (!P.length) return `<div class="hb-empty">Add a property first.</div>`;
  const pid = HB.bp && propById(HB.bp) ? HB.bp : P[0].id; HB.bp = pid;
  const p = propById(pid), hp = hubProp(p), d = HB.draft, on = boardOn(p);
  const K = [['post', 'Post'], ['reminder', 'Reminder'], ['alert', 'Building alert'], ['poll', 'Poll'], ['tip', 'Tip']];
  let h = P.length > 1 ? `<label for="hbP">Property</label><select id="hbP" data-hb="bp">${P.map(x => `<option value="${esc(x.id)}"${x.id === pid ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : '';
  h += `<p class="small mut" style="margin:8px 0 0">${on ? `Everyone at ${esc(p.name)} sees these posts.` : `The bulletin board is off for ${esc(p.name)}, so posts show on your tenant’s Home as notes from you.`}</p>
    <div class="card"><h3 style="font-size:19px">New post</h3><div class="hb-seg">${K.map(([k, l]) => `<button type="button" data-hb="kind" data-v="${k}" aria-pressed="${d.kind === k}">${l}</button>`).join('')}</div>`;
  if (d.kind === 'poll') h += `<label for="hbq">Question</label><input id="hbq" placeholder="What should we add to the laundry room?">${[0, 1, 2, 3].map(i => `<label for="hbo${i}">Choice ${i + 1}${i > 1 ? ' <span class="mut">(optional)</span>' : ''}</label><input id="hbo${i}">`).join('')}<label for="hbc">Closes <span class="mut">(optional)</span></label><input id="hbc" type="date" min="${today()}">`;
  else {
    h += `<label for="hbt">${d.kind === 'alert' ? 'What’s happening' : 'Title'}</label><input id="hbt" maxlength="80" placeholder="${{ post: 'Shovel station in the front hallway', reminder: 'Snow removal', alert: 'Water off Monday 9 to 11 AM', tip: 'Cold snap tip' }[d.kind]}">
      <label for="hbx">${d.kind === 'reminder' ? 'Details' : 'Message'}</label><textarea id="hbx" maxlength="1200" style="min-height:80px" placeholder="${{ post: 'I put a charger and an electric shovel in the hallway for everyone.', reminder: 'Cars on the street by 6:30 AM', alert: 'The plumber is replacing the main valve.', tip: 'Open the cabinet under the sink on nights below 0°.' }[d.kind]}"></textarea>`;
    if (d.kind === 'reminder' || d.kind === 'alert') h += `<div class="grid2"><div><label for="hbd">Date</label><input id="hbd" type="date" min="${today()}"></div>${d.kind === 'reminder' ? '<div><label for="hbtm">Time <span class="mut">(optional)</span></label><input id="hbtm" placeholder="6:30 AM"></div>' : '<div></div>'}</div>`;
    if (d.kind === 'post') h += `<label for="hbf">Pictures <span class="mut">(up to 4)</span></label><input id="hbf" type="file" accept="image/*" multiple><label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="hbpin" style="width:20px;min-height:20px"> Pin to the top</label>`;
  }
  h += `<div class="actions"><button class="btn pri" type="button" data-hb="post">${d.kind === 'alert' ? 'Send alert' : 'Post'}</button></div><p class="small mut" id="hbErr" style="margin:6px 0 0"></p></div>`;
  const B = hp ? HB.board.filter(b => b.prop_id === hp.id) : [];
  h += `<h3 style="margin:18px 0 6px;font-size:18px">On the board</h3>` + (B.length ? B.map(b => {
    const c = HB.counts[b.id] || [], n = k => c.filter(x => x.kind === k).reduce((a, x) => a + N(x.n), 0), dd = b.data || {};
    const title = b.kind === 'poll' ? dd.q : b.kind === 'neighbor' ? (b.author_name || 'Neighbor') + ': ' + String(dd.text || '').slice(0, 80) : dd.title;
    const extra = b.kind === 'poll' ? (dd.opts || []).map((o, i) => `${esc(o)} ${c.filter(x => x.kind === 'vote' && x.choice === i).reduce((a, x) => a + N(x.n), 0)}`).join(' · ') : [n('thanks') ? n('thanks') + ' thanks' : '', n('seen') ? 'seen by ' + n('seen') : '', dd.date ? fDay(dd.date) : ''].filter(Boolean).join(' · ');
    return `<div class="hb-b"><div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1;min-width:0"><small>${{ post: 'Post', reminder: 'Reminder', alert: 'Building alert', poll: 'Poll', tip: 'Tip', neighbor: 'Neighbor' }[b.kind]} · ${ago(b.created_at)}${b.pinned ? ' · pinned' : ''}</small><div><b>${esc(title || '')}</b></div>${extra ? `<small>${extra}</small>` : ''}${photos(dd.photos || (dd.photo ? [dd.photo] : []))}</div><button class="btn sm" type="button" data-hb="bdel" data-id="${b.id}">Remove</button></div></div>`;
  }).join('') : `<div class="hb-empty small">Nothing posted yet.</div>`);
  return h;
}

/* settings */
function paneSet() {
  const h = cfg(), p = h.pay;
  const f = (id, l, v, ph, t = 'text', note = '') => `<label for="${id}">${l}</label><input id="${id}" type="${t}" value="${esc(v || '')}" placeholder="${esc(ph)}" autocomplete="off">${note ? `<p class="small mut" style="margin:4px 0 0">${note}</p>` : ''}`;
  const ph = Object.values(h.photos || {})[0], url = ph && HB.urls[ph];
  return `<div class="card"><h3 style="font-size:19px">How tenants see you</h3><div style="display:flex;align-items:center;gap:12px;margin-top:10px">${url ? `<img src="${esc(url)}" alt="Your photo" style="width:64px;height:64px;border-radius:50%;object-fit:cover">` : face({ name: h.name || 'You' }, 64)}<div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn sm" style="cursor:pointer;display:inline-flex;align-items:center">${url ? 'Change photo' : 'Add your photo'}<input type="file" accept="image/*" data-hb="llPhoto" hidden></label>${url ? '<button class="btn sm" type="button" data-hb="llPhotoDel">Remove</button>' : ''}</div></div><p class="small mut" style="margin:6px 0 0">Shows next to your messages and posts, so tenants know it’s you.</p>${f('hbs-n', 'Your name', h.name, 'Alex Morgan')}${f('hbs-p', 'Phone', h.phone, 'Optional', 'tel', 'Shows Call and Text buttons. Leave blank to keep it private.')}${f('hbs-e', 'Email', h.email, 'Optional', 'email')}</div>
    <div class="card"><h3 style="font-size:19px">How tenants pay you</h3><p class="small mut" style="margin:4px 0 0">Tenants tap one and the app opens with the rent filled in. Leave any blank to hide it.</p>
      ${f('hbs-v', 'Venmo username', p.venmo, 'Alex-Morgan-Rentals')}${f('hbs-c', 'Cash App $cashtag', p.cashapp, '$AlexMRentals')}${f('hbs-z', 'Zelle email or phone', p.zelle, 'you@email.com')}${f('hbs-pp', 'PayPal.Me name', p.paypal, 'alexmrentals')}${f('hbs-note', 'Note for tenants', p.note, 'Put your unit number in the note')}</div>
    <div class="actions"><button class="btn pri" type="button" data-hb="saveSet">Save</button></div>
    <p class="small mut" style="margin-top:14px">Tenants only see their own unit: rent, payments, lease dates and the details in their tenant file. They never see your books, other units or your other properties.</p>`;
}

/* ---------------- actions ---------------- */
const busy = (b, on) => { if (!b) return; b.disabled = on; if (on) { b.dataset.t = b.textContent; b.textContent = 'Working…'; } else if (b.dataset.t) b.textContent = b.dataset.t; };
const err = e => { console.warn(e); toast(/demo/.test(e && e.message) ? 'Not in the demo' : 'Couldn’t save. Check your connection and try again.'); };
const val = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
async function confirmPaid(it, btn) {
  const L = LR(), d = it.data || {}, w = who(it), u = w.u; if (!u) { toast('That unit isn’t in your books anymore.'); return; }
  busy(btn, true);
  try {
    const ym = ymNow(), m = d.month || ym, due = N(u.due) || 1, amt = Math.round(N(d.amount) * 100) / 100;
    const date = m === ym ? (d.date && d.date.slice(0, 7) === ym ? d.date : today()) : m + '-' + pad(Math.min(28, due));
    const e = { id: (L.uid ? L.uid('rent-') : 'rent-' + Date.now().toString(36)), kind: 'income', date, prop: u.prop, unit: u.id, amount: amt, vendor: (u.name || 'Unit') + ' rent', desc: 'Rent, ' + mon(m) + ' ' + m.slice(0, 4), note: [u.tenant ? 'Tenant: ' + u.tenant : '', d.date ? 'Paid ' + d.date : '', d.method ? 'By ' + d.method : '', 'Confirmed in tenant hub'].filter(Boolean).join(' · '), created: Date.now(), src: 'hub' };
    await L.putEntry(e);
    const rent = L.rentAt ? L.rentAt(u, m) : N(u.rent), paidM = (L.unitInc ? L.unitInc(u, m) : []).filter(x => !/late fee/i.test(x.vendor || '')).reduce((a, x) => a + N(x.amount), 0) + (L.S.entries.some(x => x.id === e.id) ? 0 : amt);
    const p = propById(u.prop) || {}, [street, city] = splitAddr(p.address);
    const rc = await addItem(it.unit_id, 'receipt', { no: 'R-' + m.replace('-', '').slice(2) + '-' + String(Math.floor(1000 + Math.random() * 9000)), amount: amt, method: d.method || '', date: d.date || today(), month: m, tenant: w.name, unit: u.name || '', street, city, landlord: llName(), rent, balance: Math.max(0, Math.round((rent - paidM) * 100) / 100), claim: it.id, entry: e.id });
    await setItem(it, { status: 'confirmed', data: Object.assign({}, d, { entry: e.id, receipt: rc.id }) });
    await ensureUnit(u); setTimeout(() => ensureUnit(u).catch(() => {}), 3000);
    toast(`Confirmed. ${first(w.name)} has the receipt.`);
  } catch (x) { err(x); }
  busy(btn, false); render();
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-hbtab],[data-hb]'); if (!t || !$('#v-hub') || !$('#v-hub').contains(t)) return;
  if (t.dataset.hbtab) { HB.tab = t.dataset.hbtab; render(); return; }
  const a = t.dataset.hb, id = t.dataset.id, it = id && HB.items.find(x => x.id === id);
  if (t.tagName === 'INPUT' || t.tagName === 'SELECT') return;
  try {
    if (a === 'reload') { HB.err = ''; HB.loaded = false; render(); return; }
    if (a === 'confirm' && it) return confirmPaid(it, t);
    if (a === 'notyet' && it) { const w = who(it); const msg = prompt('Message to ' + first(w.name) + ':', `Hi ${first(w.name)}, I don’t see the ${money(it.data.amount)} payment yet. Can you check that it went through?`); if (msg == null) return; busy(t, true); await setItem(it, { status: 'declined' }); if (msg.trim()) await addItem(it.unit_id, 'message', { text: msg.trim() }); toast('Sent'); render(); return; }
    if (a === 'rpst' && it) { $$(`[data-hb="rpst"][data-id="${id}"]`).forEach(b => b.setAttribute('aria-pressed', String(b === t))); return; }
    if (a === 'rpsave' && it) {
      const st = ($(`[data-hb="rpst"][data-id="${id}"][aria-pressed="true"]`) || {}).dataset?.v || (it.status === 'open' ? 'seen' : it.status), txt = val('hbr-' + id), when = val('hbw-' + id);
      const d = Object.assign({}, it.data); d.updates = (d.updates || []).concat(txt || st !== it.status ? [{ at: new Date().toISOString(), text: txt || { seen: 'Got it. I’ll be in touch.', scheduled: 'Scheduled' + (when ? ' for ' + when : '') + '.', done: 'Fixed. Let me know if anything’s still off.' }[st], st }] : []); if (when) d.when = when;
      busy(t, true); await setItem(it, { status: st, data: d }); toast('Update sent'); render(); return;
    }
    if (a === 'msgreply' && it) { const txt = val('hbr-' + id); if (!txt) { toast('Type a reply first'); return; } busy(t, true); await addItem(it.unit_id, 'message', { text: txt }); await setItem(it, { status: 'read' }); toast('Sent'); render(); return; }
    if (a === 'read' && it) { busy(t, true); await setItem(it, { status: t.dataset.v || 'read' }); render(); return; }
    if (a === 'offerOpen') { HB.open[id] = !HB.open[id]; render(); return; }
    if (a === 'offerSend' && it) { const r = N(val('hbo-r')); busy(t, true); await addItem(it.unit_id, 'offer', { rent: r || null, term: val('hbo-t'), by: val('hbo-b'), note: val('hbo-n'), leaseEnd: (who(it).u || {}).leaseEnd || '' }); await setItem(it, { status: 'read' }); HB.open[id] = false; toast('Offer sent'); render(); return; }
    if (a === 'plan' && it) { const txt = val('hbr-' + id); busy(t, true); await setItem(it, { status: t.dataset.v }); await addItem(it.unit_id, 'message', { text: txt || (t.dataset.v === 'approved' ? `Approved: ${money(it.data.now || 0)} now and the rest by ${fDay(it.data.by)}. Thanks for letting me know.` : 'I can’t do that plan this time. Let’s talk about what will work.') }); toast('Sent'); render(); return; }
    if (a === 'billOpen') { HB.bill = { pid: t.dataset.p, step: 'pick', units: new Set(t.dataset.u ? [t.dataset.u] : unitsIn(t.dataset.p).map(u => u.id)), fixedUnits: !!t.dataset.u, own: false, books: true }; HB.tab = 'homes'; render(); const c = $('#hubBody .hb-b'); if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (a === 'billCancel') { HB.bill = null; render(); return; }
    if (a === 'billShare') return billShare(t);
    if (a === 'endhome') { const u = units().find(x => x.id === t.dataset.u), hu = u && hubUnit(u); if (!hu || !confirm(`Close ${first(u.tenant) || 'this tenant'}’s access to ${u.name}? They can still see their receipts for 90 days. Your next tenant gets a fresh start.`)) return; busy(t, true); await closeHome(hu, 'ended'); HB.open['u' + u.id] = false; toast('Closed. When the new tenant is in Tenant files, tap Invite.'); render(); return; }
    if (a === 'llPhotoDel') { const h = cfg(); h.photos = {}; LR().saveProfile(); await sync(); toast('Photo removed'); render(); return; }
    if (a === 'unit') { HB.open['u' + t.dataset.u] = !HB.open['u' + t.dataset.u]; render(); return; }
    if (a === 'invite') { const u = units().find(x => x.id === t.dataset.u); busy(t, true); const hu = await ensureUnit(u, { create: true }); const row = await q(sb().from('hub_invites').insert({ code: code(), unit_id: hu.id, owner: me() }).select().single()); HB.invites.unshift(row); HB.open['u' + u.id] = true; toast('Invite link ready'); render(); return; }
    if (a === 'share') { if (navigator.share) { try { await navigator.share({ title: 'Your Larenta tenant app', text: t.dataset.t }); } catch (x) {} } else { await navigator.clipboard.writeText(t.dataset.t); toast('Copied the message'); } return; }
    if (a === 'copy') { await navigator.clipboard.writeText(t.dataset.t); toast('Link copied'); return; }
    if (a === 'kick') { if (!confirm('Remove this person from the tenant hub? They lose access to this home.')) return; await q(sb().from('hub_members').delete().eq('unit_id', t.dataset.unit).eq('user_id', t.dataset.user)); HB.members = HB.members.filter(m => !(m.unit_id === t.dataset.unit && m.user_id === t.dataset.user)); render(); return; }
    if (a === 'bill') {
      const u = units().find(x => x.id === t.dataset.u), amt = N(val('hbb-a-' + u.id).replace(/[^\d.]/g, '')), f = document.getElementById('hbb-f-' + u.id).files[0];
      if (!amt && !f) { toast('Add the amount or a photo'); return; }
      busy(t, true); const hu = await ensureUnit(u), photo = f ? await upload(await shrink(f), 'u', hu.id) : '';
      await addItem(hu.id, 'bill', { type: val('hbb-t-' + u.id), ym: val('hbb-m-' + u.id), amount: amt, photo, note: val('hbb-n-' + u.id) }); await sign(); toast('Bill shared'); render(); return;
    }
    if (a === 'market' || a === 'marketOff') { const u = t.dataset.u, h = cfg(); h.units[u] = h.units[u] || {}; h.units[u].market = a === 'marketOff' ? null : { low: N(val('hbm-l-' + u)), high: N(val('hbm-h-' + u)), note: val('hbm-n-' + u) }; LR().saveProfile(); const uu = units().find(x => x.id === u); if (uu && hubUnit(uu)) await ensureUnit(uu); toast('Saved'); render(); return; }
    if (a === 'msgOpen') { HB.open['m' + t.dataset.u] = !HB.open['m' + t.dataset.u]; render(); return; }
    if (a === 'msgSend') { const txt = val('hbm-' + t.dataset.u); if (!txt) return; busy(t, true); await addItem(t.dataset.u, 'message', { text: txt }); HB.open['m' + t.dataset.u] = false; toast('Sent'); render(); return; }
    if (a === 'boardmode') { cfg().board[t.dataset.p] = t.dataset.v; LR().saveProfile(); const p = propById(t.dataset.p); if (hubProp(p)) await ensureProp(p); render(); return; }
    if (a === 'kind') { HB.draft.kind = t.dataset.v; render(); return; }
    if (a === 'post') {
      const p = propById(HB.bp), k = HB.draft.kind, er = $('#hbErr'); let data = {}, ends = null;
      if (k === 'poll') { const opts = [0, 1, 2, 3].map(i => val('hbo' + i)).filter(Boolean); if (!val('hbq') || opts.length < 2) { er.textContent = 'Add a question and at least 2 choices.'; return; } data = { q: val('hbq'), opts, closes: val('hbc') }; }
      else { if (!val('hbt')) { er.textContent = 'Add a title.'; return; } data = { title: val('hbt'), text: val('hbx') }; if (k === 'reminder' || k === 'alert') { data.date = val('hbd'); if (k === 'reminder' && !data.date) { er.textContent = 'Pick the date.'; return; } if (k === 'reminder') data.time = val('hbtm'); if (data.date) ends = data.date + 'T23:59:59'; } }
      busy(t, true);
      const hp = await ensureProp(p);
      if (k === 'post') { const F = [...(document.getElementById('hbf').files || [])].slice(0, 4); data.photos = []; for (const f of F) data.photos.push(await upload(await shrink(f), 'p', hp.id)); }
      const row = await q(sb().from('hub_board').insert({ prop_id: hp.id, kind: k, data, author_name: llName(), pinned: k === 'post' && !!(document.getElementById('hbpin') || {}).checked, ends_at: ends }).select().single());
      HB.board.unshift(row); await sign(); toast(k === 'alert' ? 'Alert sent' : 'Posted'); render(); return;
    }
    if (a === 'bdel') { if (!confirm('Remove this from the board?')) return; await q(sb().from('hub_board').delete().eq('id', id)); HB.board = HB.board.filter(b => b.id !== id); render(); return; }
    if (a === 'saveSet') {
      const h = cfg(); h.name = val('hbs-n'); h.phone = val('hbs-p'); h.email = val('hbs-e');
      h.pay = { venmo: val('hbs-v').replace(/^@/, ''), cashapp: val('hbs-c') ? '$' + val('hbs-c').replace(/^\$/, '') : '', zelle: val('hbs-z'), paypal: val('hbs-pp').replace(/^.*paypal\.me\//i, ''), note: val('hbs-note') };
      LR().saveProfile(); busy(t, true); await sync(); busy(t, false); toast('Saved. Tenants see it next time they open the app.'); render(); return;
    }
  } catch (x) { busy(t, false); err(x); }
});
document.addEventListener('change', async e => {
  const t = e.target; if (!$('#v-hub') || !$('#v-hub').contains(t)) return;
  if (t.dataset.hb === 'bp') { HB.bp = t.value; render(); }
  if (t.dataset.hb === 'billFile' && t.files[0]) { billRead(t.files[0]); }
  if (t.dataset.hb === 'billField' && HB.bill) {
    HB.bill.d[t.dataset.k] = t.value;
    if (t.dataset.k === 'type') { render(); return; }
    const B = HB.bill, p = propById(B.pid), n = B.units.size + (B.own ? N(p.ownerUnits) : 0), a = N(String(B.d.amount).replace(/[^\d.]/g, '')), el = $('#hbBShare');
    if (el) el.innerHTML = n && a ? `Each unit’s share: <b>${money(Math.round(a / n * 100) / 100, 2)}</b>${n > 1 ? ` (${money(a, 2)} ÷ ${n})` : ''}` : '';
  }
  if (t.dataset.hb === 'billUnit' && HB.bill) { if (t.checked) HB.bill.units.add(t.dataset.u); else HB.bill.units.delete(t.dataset.u); render(); }
  if (t.dataset.hb === 'billOwn' && HB.bill) { HB.bill.own = t.checked; render(); }
  if (t.dataset.hb === 'billBooks' && HB.bill) { HB.bill.books = t.checked; }
  if (t.dataset.hb === 'llPhoto' && t.files[0]) {
    try {
      toast('Uploading your photo…'); const blob = await cropSquare(t.files[0]), h = cfg(); h.photos = {};
      for (const p of props()) { if (!hubProp(p) && !HB.units.some(x => !x.archived_at && unitOf(x) && unitOf(x).prop === p.id)) continue; const hp = await ensureProp(p); h.photos[p.id] = await upload(blob, 'p', hp.id); }
      LR().saveProfile(); await sign(); await sync(); toast('Photo saved'); render();
    } catch (x) { err(x); }
  }
  if (t.dataset.hb === 'bills') { const h = cfg(); h.units[t.dataset.u] = h.units[t.dataset.u] || {}; h.units[t.dataset.u].bills = t.checked; LR().saveProfile(); const u = units().find(x => x.id === t.dataset.u); try { if (u) await ensureUnit(u); toast(t.checked ? 'Utility costs are shared' : 'Utility costs are hidden'); } catch (x) { err(x); } }
});

/* ---------------- keep tenants up to date ---------------- */
window.__hubRender = () => { render(); load().then(() => { if (location.hash === '#hub') render(); sync(); }); };
async function tick() { if (document.hidden || window.__demo || !sb() || !LR() || !LR().S || !LR().S.loaded) return; if (HB.loaded && !HB.units.length && !HB.props.length && location.hash !== '#hub') return; if (HB.err === 'setup' && location.hash !== '#hub') return; await load(); if (!HB.err) await sync(); if (location.hash === '#hub') { const a = document.activeElement; if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && $('#v-hub').contains(a))) render(); } }
setTimeout(tick, 6000); setInterval(tick, 45000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(tick, 800); });
})();
