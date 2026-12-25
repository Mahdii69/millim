/* Screens, forms and storage */

(() => {
'use strict';
const $ = q => document.querySelector(q), KEY = 'natiga.v1', PREV = 'natiga.prev';
const h = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const now = () => { const d = new Date(); return N.mk(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const CATS = { out: ['Groceries', 'Transport', 'Housing', 'Bills', 'Health', 'Education', 'Clothes', 'Going out', 'Subscriptions', 'Gifts', 'Home', 'Other'], in: ['Salary', 'Freelance', 'Bonus', 'Certificate return', 'Gift', 'Other'] };
const FREQ = { m1: 'Every month', w1: 'Every week', w2: 'Every two weeks', m2: 'Every two months', m3: 'Every 3 months', m6: 'Every 6 months', y1: 'Every year', once: 'Once' };
let T = now(), S, view = 'today', month = N.ym(T), broken = null, waiting = null, had = false;


function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { broken = 'This browser is blocking storage. Open the app outside private browsing.'; }
  if (!raw) return N.blank();
  try { return N.clean(JSON.parse(raw)); } catch (e) { }
  try { localStorage.setItem('natiga.bad', raw); } catch (e) { }
  try { const p = N.clean(JSON.parse(localStorage.getItem(PREV))); broken = 'The last save was damaged, so an earlier copy was restored. Check your latest entries.'; return p; } catch (e) { }
  broken = 'The saved data is damaged and can’t be read. Restore your latest backup.';
  return N.blank();
}
function save() {
  if (S.acc.length) S.snap[N.ym(T)] = N.netWorth(S).net;
  try {
    const old = localStorage.getItem(KEY);
    if (old && !broken && localStorage.getItem('natiga.day') !== T) { localStorage.setItem(PREV, old); localStorage.setItem('natiga.day', T); }
    localStorage.setItem(KEY, JSON.stringify(S)); return true;
  } catch (e) { toast('Saving failed. Storage is full or blocked. Take a backup now.'); return false; }
}
const copy = o => JSON.parse(JSON.stringify(o));
function change(fn, msg) {
  const before = copy(S); fn(S); const good = save(); render();
  if (good && msg) toast(msg, () => { S = before; save(); render(); toast('Undone'); });
}


const dg = t => String(t);
const plain = v => (v < 0 ? '-' : '') + (Math.abs(v) / 100).toLocaleString('en-US', { minimumFractionDigits: v % 100 ? 2 : 0, maximumFractionDigits: 2 });
const ltr = t => `<span class="n">${t}</span>`;
const M = (v, c) => `<span class="n${c || ''}">${S.set.hide ? '••••' : dg(plain(v)).replace('-', '−')}</span>`;
const sg = v => M(v, v < 0 ? ' r' : '');
const pct = t => ltr(dg(t) + '%'), pc = (x, d) => pct((x * 100).toFixed(d || 0));
const D = (d, y) => { const [a, b, c] = N.parts(d); return dg(c) + ' ' + MON[b - 1] + (y || a !== +T.slice(0, 4) ? ' ' + dg(a) : ''); };
const Dm = (m, s) => MON[+m.slice(5, 7) - 1] + (s ? '' : ' ' + dg(m.slice(0, 4)));
const wd = d => WD[new Date(d + 'T12:00:00Z').getUTCDay()];
const cnt = (n, one, two, few, many) => n === 1 ? one : dg(n) + ' ' + many;
const days = n => cnt(n, '1 day', '2 days', 'days', 'days');
const when = d => { const n = N.diff(T, d); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? 'in ' + days(n) : days(-n) + ' ago'; };
const acc = i => S.acc.find(a => a.id === i), nameOf = i => h((acc(i) || {}).name || ''), unit = a => N.isEgp(a) ? 'EGP' : dg(a.unit);
const fmt = { money: v => dg(plain(v)), date: d => D(d, 1), mon: Dm, num: dg };


let tt;
function toast(m, undo) {
  const b = $('#toast'), dl = $('#sheet'); clearTimeout(tt);
  b.innerHTML = `<span>${h(m)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  (dl.open ? dl : document.body).append(b); b.classList.add('on');
  if (undo) b.querySelector('button').onclick = () => { b.classList.remove('on'); undo(); };
  tt = setTimeout(() => b.classList.remove('on'), undo ? 7000 : 5000);
}


const sheet = $('#sheet'); let onSend = null, dirty = false, opener = null;
const freeToast = () => { const t = $('#toast'); if (sheet.contains(t)) document.body.append(t); };
function open(title, body, send) {
  freeToast(); onSend = send || null; dirty = false;
  sheet.innerHTML = `<div class="dh"><h2 id="sheet-t">${h(title)}</h2><button type="button" class="lnk" data-a="close">Close</button></div><form class="db" novalidate>${body}</form>`;
  if (!sheet.open) { const a = document.activeElement; opener = a && a.dataset && a.dataset.a ? [a.dataset.a, a.dataset.id] : null; sheet.showModal(); }
  sheet.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; sync(); fit();
}
function close() {
  freeToast(); if (sheet.open) sheet.close(); sheet.innerHTML = ''; onSend = null; dirty = false; document.documentElement.style.overflow = ''; fit();
  if (opener) { const b = [...document.querySelectorAll(`[data-a="${opener[0]}"]`)].find(x => x.dataset.id === opener[1]); if (b) b.focus({ preventScroll: true }); opener = null; }
}

const vv = window.visualViewport;
function fit() {
  if (!vv) return; const kb = vv.scale > 1.01 ? 0 : document.documentElement.clientHeight - vv.height - vv.offsetTop, on = sheet.open && kb > 80;
  sheet.style.marginBottom = on ? kb + 'px' : ''; sheet.style.maxHeight = on ? vv.height - 8 + 'px' : ''; const a = document.activeElement; if (on && a && sheet.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) requestAnimationFrame(() => a.scrollIntoView({ block: 'center' }));
}
if (vv) ['resize', 'scroll'].forEach(t => vv.addEventListener(t, fit));
const tryClose = () => { if (!dirty || confirm('Close without saving what you typed?')) close(); };
sheet.addEventListener('cancel', e => { if (e.target !== sheet) return; e.preventDefault(); tryClose(); });
sheet.addEventListener('mousedown', e => { if (e.target !== sheet) return; const r = sheet.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) tryClose(); });

const F = (label, name, o) => {
  o = o || {}; const at = `name="${name}" id="f-${name}"${o.ph ? ` placeholder="${h(o.ph)}"` : ''}`; let c;
  if (o.opts) c = `<select ${at}>${o.opts.map(([v, t]) => `<option value="${h(v)}"${String(o.v) === String(v) ? ' selected' : ''}>${h(t)}</option>`).join('')}</select>`;
  else if (o.area) c = `<textarea ${at}>${h(o.v)}</textarea>`;
  else if (o.date) c = `<input type="date" ${at} value="${h(o.v || '')}"${o.max ? ` max="${o.max}"` : ''}>`;
  else if (o.num) c = `<input type="text" inputmode="${o.int ? 'numeric' : 'decimal'}" autocomplete="off" ${at} value="${h(o.v == null || o.v === '' ? '' : dg(o.raw ? o.v : plain(o.v)))}">`;
  else c = `<input type="text" autocomplete="off" ${at} value="${h(o.v || '')}" maxlength="${o.len || 40}">`;
  return `<label class="f${o.big ? ' amt' : ''}"${o.if ? ` data-if="${h(o.if)}"` : ''}><span>${h(label)}</span>${c}${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
};
const seg = (name, v, opts) => `<fieldset class="seg">${opts.map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}"${k === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;
const ck = (name, on, t, cond) => `<label class="ck"${cond ? ` data-if="${cond}"` : ''}><input type="checkbox" name="${name}"${on ? ' checked' : ''}><span>${t}</span></label>`;
const chips = (dir, v, cond) => {
  const used = {}; S.tx.forEach(t => { if (t.cat && t.t !== 'adj' && (dir === 'in') === (t.t === 'inc' && !t.ref)) used[t.cat] = (used[t.cat] || 0) + 1; });
  const all = [...new Set([...Object.keys(used).sort((a, b) => used[b] - used[a]), ...CATS[dir], ...(v ? [v] : [])])].filter(c => c !== N.FIN && c !== '+');
  return `<fieldset class="f" data-if="${cond}"><legend>Category</legend><div class="chips">${[...all.map(c => [c, h(c)]), ['+', 'New category']].map(([c, t]) => `<label><input type="radio" name="cat-${dir}" value="${h(c)}"${c === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>` + F('Category name', 'new-' + dir, { len: 30, if: `cat-${dir}=+&${cond}` });
};
const catOf = (f, dir) => f['cat-' + dir] === '+' ? (f['new-' + dir] || '').trim() : f['cat-' + dir] || '';
const accs = (types, keep) => S.acc.filter(a => (types.includes(a.type) && !a.off) || a.id === keep).map(a => [a.id, a.name]);
const LQ = N.LIQ, PAY = [...LQ, 'card', 'fx'];
const vals = () => { const o = {}; for (const e of sheet.querySelector('form').elements) if (e.name) { if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else o[e.name] = e.type === 'checkbox' ? e.checked : e.value; } return o; };
const lives = {};

function sync() {
  const f = sheet.querySelector('form'); if (!f) return; const v = vals();
  f.querySelectorAll('[data-if]').forEach(e => { e.hidden = !e.dataset.if.split('&').every(c => { const i = c.indexOf('='); return c.slice(i + 1).split('|').includes(String(v[c.slice(0, i)])); }); });
  const l = f.querySelector('[data-live]'); if (l) l.innerHTML = lives[l.dataset.live](v);
}
class Bad extends Error { constructor(n, m) { super(m); this.n = n; } }
const need = (f, n, m) => { const v = (f[n] || '').trim(); if (!v) throw new Bad(n, m || 'Type a name'); return v; };
const money = (f, n, o) => {
  o = o || {}; if (o.opt && !String(f[n] || '').trim()) return 0; const v = N.toP(f[n]);
  if (isNaN(v)) throw new Bad(n, 'Type a number, like 1250 or 1250.50');
  if (v < 0 || (!o.zero && !o.opt && v === 0)) throw new Bad(n, 'It has to be more than zero');
  if (v > 1e13) throw new Bad(n, 'That number is too big'); return v;
};
const whole = (f, n, lo, hi) => { const v = N.parseNum(f[n]); if (!Number.isInteger(v) || v < lo || v > hi) throw new Bad(n, `Type a whole number from ${dg(lo)} to ${dg(hi)}`); return v; };
const dateOf = (f, n, o) => {
  o = o || {}; const v = f[n]; if (!N.isDate(v)) { if (o.opt && !v) return ''; throw new Bad(n, 'Pick a date'); }
  if (o.max && v > o.max) throw new Bad(n, 'That date hasn’t come yet'); if (o.min && v < o.min) throw new Bad(n, o.why || 'Pick ' + D(o.min, 1) + ' or later'); return v;
};
const okDate = (f, n, ...ids) => { const v = dateOf(f, n, { max: T }); for (const i of ids) { const a = acc(i); if (a && v < a.od) throw new Bad(n, `The balance of "${a.name}" starts on ${D(a.od, 1)}, and anything before that is already in it`); } return v; };
sheet.addEventListener('submit', e => {
  e.preventDefault(); sheet.querySelectorAll('.err').forEach(x => { x.classList.remove('err'); x.querySelector('em').remove(); }); if (!onSend) return;
  try { onSend(vals(), e.submitter && e.submitter.value); } catch (x) {
    if (!(x instanceof Bad)) throw x;
    const i = sheet.querySelector(`[name="${x.n}"]`), w = i && i.closest('.f');
    if (w) { w.classList.add('err'); w.insertAdjacentHTML('beforeend', `<em role="alert">${h(x.message)}</em>`); i.focus({ preventScroll: true }); w.scrollIntoView({ block: 'center' }); } else toast(x.message);
  }
});
sheet.addEventListener('input', () => { dirty = true; sync(); });
const send = (t, del) => `<div class="btns send"><button class="btn">${t}</button></div>${del ? '<div class="btns">' : ''}${del ? `<button type="button" class="btn bad" data-a="${del[1]}" data-id="${del[2]}">${del[0]}</button></div>` : ''}`;
const btn = (t, a, i, c) => `<button type="button" class="btn ${c || ''}" data-a="${a}"${i ? ` data-id="${h(i)}"` : ''}>${t}</button>`;
const kv = (k, v, t) => `<div class="kv${t ? ' tot' : ''}"><span>${k}</span><span>${v}</span></div>`;
const gap = '<div style="height:14px"></div>';

/* ---------- look ---------- */
const LK = { metro: 'Metro', vault: 'Vault', ledger: 'Ledger', poster: 'Poster', note: 'Banknote' }, FO = { '': 'As designed', plex: 'IBM Plex Sans', archivo: 'Archivo', figtree: 'Figtree', spectral: 'Spectral' }, NM = ['Millim', 'Piastre', 'Bariza'];
const nb = t => `<bdi>${h(t)}</bdi>`, root = document.documentElement, night = matchMedia('(prefers-color-scheme:dark)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const mode = () => S.set.theme !== 'auto' ? S.set.theme : night.matches ? 'dark' : 'light';
function dress() {
  root.dataset.look = S.set.look; root.dataset.mode = mode(); S.set.font ? root.dataset.font = S.set.font : delete root.dataset.font;
  document.title = S.set.nm; $('meta[name=apple-mobile-web-app-title]').content = S.set.nm; $('link[rel=apple-touch-icon]').setAttribute('href', `icon-${S.set.look}-180.png`);
  $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--top').trim();
}
/* ---------- numbers on screen ---------- */
const f0 = p => { if (S.set.hide) return '••••'; const v = Math.round(p / 100); return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US'); }, fs = p => (p > 0 && !S.set.hide ? '+' : '') + f0(p), pd = v => S.set.hide ? '••••' : Math.round(v).toLocaleString('en-US');
const ds = d => { const [, m, x] = N.parts(d); return x + ' ' + MON[m - 1].slice(0, 3); }, wd3 = d => wd(d).slice(0, 3), m3 = m => MON[+m.slice(5, 7) - 1].slice(0, 3), am = (m, k) => N.ym(N.addMonths(m + '-01', k));
const say1 = e => `${nb(e.name)} <b>${fs(e.dir === 'in' ? e.amt : -e.amt)}</b>`;
let FC, Q, EV;
const calc = () => { FC = N.forecast(S, T); Q = N.safe(S, T); EV = FC.months.flatMap(m => m.ev); };
const bal = d => { const i = N.diff(T, d); return FC.days[i] ? FC.days[i][1] : 0; }, kept = () => S.goal.reduce((q, g) => q + g.saved, 0);
const st = { range: 60, day: 0, yd: 0, tool: 'buy', open: '', mt: 'worth', seg: '', px: {}, ai: 0, extra: 1000, of: [24000, 2500, 12, 1500, 24], w: null };
/* ---------- what if ---------- */
function levels() {
  const m0 = T.slice(0, 7), ms = [1, 2, 3].map(k => am(m0, -k)).filter(m => S.tx.some(t => t.t === 'exp' && !t.key && N.ym(t.date) === m)), use = ms.length ? ms : [m0], c = {};
  for (const t of S.tx) if (t.t === 'exp' && !t.key && use.includes(N.ym(t.date)) && N.isEgp(acc(t.acc))) c[t.cat] = (c[t.cat] || 0) + t.amt / use.length / 100;
  const L = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5), sum = L.reduce((q, x) => q + x[1], 0), base = Math.round(S.set.living / 100) || Math.round(Object.values(c).reduce((a, b) => a + b, 0) / 50) * 50;
  if (!base) return []; if (!L.length) return [['Daily living', base]];
  const k = sum > base ? base / sum : 1, o = L.map(x => [x[0], Math.round(x[1] * k / 50) * 50]).filter(x => x[1] > 0), rest = base - o.reduce((q, x) => q + x[1], 0);
  if (rest > 0) { const x = o.find(q => q[0] === 'Other'); x ? x[1] += rest : o.push(['Other', rest]); } else if (rest < 0 && o[0]) o[0][1] += rest; return o;
}
let LV = [];
const w0 = () => ({ price: 0, n: 12, cost: 20, when: 0, lv: LV.map(x => x[1]), sh: {}, tw: [] });
const payRec = () => S.rec.filter(r => r.dir === 'in' && (!r.end || r.end >= T) && r.freq !== 'once').sort((a, b) => (b.pay ? 1 : 0) - (a.pay ? 1 : 0) || b.amt - a.amt)[0];
const topBill = () => S.rec.filter(r => r.dir === 'out' && r.freq === 'm1' && (!r.end || r.end > N.addMonths(T, 4))).sort((a, b) => b.amt - a.amt)[0];
const pays = () => { const r = payRec(); return r ? EV.filter(e => e.src === r.id && e.date > T) : []; };
function shocks() {
  const r = payRec(), p = pays(), b = topBill(), o = [];
  if (p[0]) o.push(['late', `Next ${r.name.toLowerCase()} 2 weeks late`]); if (S.set.living) o.push(['prices', 'Living costs up 20%']);
  if (b) o.push(['rent', `${b.name} up 15% from ${MON[+am(T.slice(0, 7), 3).slice(5) - 1]}`]); if (p[1]) o.push(['gap', `No ${r.name.toLowerCase()} for 3 months from ${D(p[1].date)}`]); if (r) o.push(['raise', '10% raise']); return o;
}
const buyDate = () => { const w = st.w, p = pays(); if (w.when === 0) return T; if (w.when === 2) return N.addMonths(T, 3); if (!p[0]) return N.addMonths(T, 1); const t = w.tw.find(x => x.key === p[0].key), d = w.sh.late ? N.addDays(p[0].date, 14) : t ? t.late ? N.addDays(t.date, 7) : (p[1] || p[0]).date : p[0].date; return N.addDays(d, 1); };
function scen() {
  const w = st.w, c = copy(S), r = payRec(), sal = r && c.rec.find(x => x.id === r.id), p = pays(), b0 = topBill(), liq = accs(LQ)[0]; let k = 0;
  const once = (o, d) => c.rec.push({ ...o, id: 'zq' + ++k, freq: 'once', first: d, day: +d.slice(8), end: '' });
  let liv = w.lv.reduce((a, b) => a + b, 0) * 100; const b9 = LV.reduce((q, x) => q + x[1], 0) * 100; liv = S.set.living ? liv : liv - b9; if (S.set.living && liv === b9) liv = S.set.living; if (w.sh.prices) liv *= 1.2; c.set.living = Math.round(liv);
  if (w.sh.raise && sal) sal.amt = Math.round(sal.amt * 1.1); const gap = w.sh.gap && p[1] ? p.filter(e => e.date >= p[1].date && e.date < N.addMonths(p[1].date, 3)).map(e => e.key) : [];
  for (const t of w.tw) { c.skip[t.key] = 1; const q = c.rec.find(x => x.id === t.src); if (t.late && !gap.includes(t.key)) once({ name: t.name, dir: t.dir, acc: t.acc, cat: t.cat || '', pay: !!t.pay, amt: q ? q.amt : t.raw }, N.addDays(t.date, 7)); }
  if (w.sh.late && sal && p[0] && !c.skip[p[0].key]) { c.skip[p[0].key] = 1; once(sal, N.addDays(p[0].date, 14)); }
  for (const q of gap) c.skip[q] = 1;
  if (w.sh.rent && b0) { const x = c.rec.find(q => q.id === b0.id), f = am(T.slice(0, 7), 3), e = EV.concat(N.events(S, T, N.addMonths(T, 5))).find(q => q.src === b0.id && N.ym(q.date) >= f); if (e) { c.rec.push({ ...x, id: 'zr', first: e.date, day: +e.date.slice(8), amt: Math.round(x.amt * 1.15) }); x.end = N.addDays(e.date, -1); } }
  if (w.price > 0 && liq) { const d = buyDate(); if (w.n === 1) once({ name: 'Purchase', dir: 'out', amt: Math.round(w.price * 100), acc: liq[0], cat: '', pay: false }, d); else { const x = N.addMonths(d, 1), pr = Math.round(w.price * 100); c.plan.push({ id: 'zz', name: 'Purchase', price: pr, down: 0, fee: 0, inst: Math.round(pr * (1 + w.cost / 100) / w.n), n: w.n, paid: 0, next: x, day: +x.slice(8), freq: 'm1', acc: liq[0], kind: 'buy' }); } }
  return N.forecast(c, T);
}
/* ---------- charts ---------- */
const yOf = (all, H, t, b) => { const lo = Math.min(0, ...all), hi = Math.max(1, ...all); return v => t + (hi - v) / (hi - lo) * (H - t - b); };
const path = (a, X, Y, s) => a.map((d, i) => i ? (s ? `H${X(i).toFixed(1)}V${Y(d[1]).toFixed(1)}` : `L${X(i).toFixed(1)} ${Y(d[1]).toFixed(1)}`) : `M${X(0)} ${Y(d[1]).toFixed(1)}`).join('');
const months = (a, X, H, ev) => { let o = '', l = -99; a.forEach((d, i) => { if (d[0].endsWith('-01') && X(i) - l >= ev && X(i) < X(a.length - 1) - 24) { o += `<text x="${X(i)}" y="${H - 2}" font-size="13" fill="currentColor">${m3(d[0])}</text>`; l = X(i); } }); return o; };
const rng = () => Math.min(st.range, FC.days.length - 1);
function drawToday() {
  const el = $('#ch'); if (!el) return; const W = el.clientWidth || 340, H = 150, R = rng(), a = FC.days.slice(0, R + 1), X = i => i / (a.length - 1 || 1) * W, Y = yOf(a.map(d => d[1]), H, 14, 26), L = S.set.look, p = path(a, X, Y, L === 'ledger'), z = Y(0), i = Math.min(st.day, R);
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.style.height = H + 'px'; let o = `<line x1="0" x2="${W}" y1="${z}" y2="${z}" stroke="currentColor"/>`;
  if (L === 'poster') { const w = Math.max(.6, W / a.length * .72); o += a.map((d, k) => `<rect x="${X(k) - w / 2}" y="${Math.min(Y(d[1]), z)}" width="${w}" height="${Math.abs(z - Y(d[1]))}" fill="currentColor" fill-opacity="${k === i ? 1 : .72}"/>`).join(''); }
  else { if (L !== 'metro') o += `<path d="${p}V${z}H0Z" fill="currentColor" fill-opacity="${L === 'vault' ? .24 : L === 'note' ? .14 : .09}"/>`; o += `<path d="${p}" fill="none" stroke="currentColor" stroke-width="${L === 'metro' ? 7 : L === 'note' ? 2 : 3}" stroke-linejoin="round"/>`; }
  o += months(a, X, H, 48);
  if (L === 'metro' && R < 100) for (const e of EV) { const k = N.diff(T, e.eff); if (e.cash && k <= R) o += `<circle cx="${X(k)}" cy="${Y(a[k][1])}" r="6" fill="#fff" stroke="${e.dir === 'in' ? '#00a56c' : '#ff5a6b'}" stroke-width="4"/>`; }
  const x = X(i), y = Y(a[i][1]); el.innerHTML = o + `<line x1="${x}" x2="${x}" y1="0" y2="${z}" stroke="currentColor" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="11" fill="var(--top)" stroke="currentColor" stroke-width="4"/>`;
}
function rose(v) { const el = $('#rose'); if (!el || S.set.look !== 'note') return; const k = 7 + Math.abs(Math.round(v / 250000)) % 17, q = .25 + (Math.abs(v) / 1e5 % 10) / 30; let o = ''; for (let c = 0; c < 9; c++) { let p = ''; for (let i = 0; i <= 300; i++) { const t = i / 300 * Math.PI * 2, r = (150 - c * 7) * (1 - q * .5 + q * .5 * Math.cos(k * t + c * .35)); p += (i ? 'L' : 'M') + (165 + r * Math.cos(t)).toFixed(1) + ' ' + (165 + r * Math.sin(t)).toFixed(1); } o += `<path d="${p}Z" fill="none" stroke="${c % 2 ? 'var(--acc)' : 'var(--ti)'}" stroke-width=".8"/>`; } el.innerHTML = o; }
let cur = null, raf;
function roll(v, jump) { const el = $('#n'); if (!el) return; cancelAnimationFrame(raf); const a = cur ?? v, t0 = performance.now(); cur = v; el.classList.toggle('long', f0(v).length > 9); if (jump || calm.matches || a === v || S.set.hide) { el.textContent = f0(v); return; } const go = t => { const k = Math.min(1, (t - t0) / 380); el.textContent = f0(a + (v - a) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
/* ---------- pieces ---------- */
const bar = () => { const n = near(); return `<div class="bar"><h1${S.set.nm.length > 10 ? ' class="lg"' : ''}>${nb(S.set.nm)}</h1><div><button data-a="alerts">Alerts${n ? ` (${n})` : ''}</button><button data-a="hide">${S.set.hide ? 'Show' : 'Hide'}</button><button data-a="settings">Settings</button></div></div>`; };
const head = (x, big) => `<div class="top">${S.set.look === 'note' && big ? '<svg id="rose" viewBox="0 0 330 330" aria-hidden="true"></svg>' : ''}${bar()}${x}</div>`;
const didIt = e => e.k === 'card' ? 'Paid' : e.onCard ? 'It went on the card' : e.dir === 'in' ? 'It arrived' : 'Paid';
function more(e) {
  const can = (e.k === 'rec' || e.k === 'cert') && e.date > T; let t = e.k === 'card' ? `Statement ${e.billed ? 'closed' : 'closes'} ${ds(e.close)}. Pay all of it and there is no interest.` : e.k === 'plan' ? `Instalment ${e.idx} of ${e.of}.${e.of > e.idx ? ` ${e.of - e.idx} left after it.` : ' The last one.'}` : e.k === 'gam' ? `Payment ${e.idx} of ${e.of}.` : e.k === 'gget' ? 'Your turn in the circle.' : e.k === 'person' ? 'A loan between you two.' : e.k === 'cert' ? 'The return on your certificate.' : '';
  if (e.onCard) t += ` It goes on ${nameOf(e.acc)}, so it leaves your account with the card bill.`; if (e.late) t += ` Its date was ${ds(e.date)}.`;
  return `<div class="more">${t.trim() ? `<p>${t}</p>` : ''}<button class="btn" data-a="settle" data-id="${h(e.key)}">${didIt(e)}</button>${can ? `<button class="btn alt" data-a="tweak" data-id="late|${h(e.key)}">What if it’s a week late?</button><button class="btn alt" data-a="tweak" data-id="miss|${h(e.key)}">What if it doesn’t ${e.dir === 'in' ? 'come' : 'happen'}?</button>` : ''}</div>`;
}
const rows = (ev, o) => ev.map((e, i) => `<li><button class="ev" data-d="${e.eff}" ${o ? `data-a="ev" data-id="${h(e.key)}" aria-expanded="${st.open === e.key}"` : 'disabled'}><span>${ds(e.date)}</span><span><b>${nb(e.name)}</b>${e.onCard ? '<small>on a card</small>' : e.of ? `<small>${e.idx} of ${e.of}</small>` : ''}</span><span class="a${e.dir === 'in' ? ' g' : ''}">${fs(e.dir === 'in' ? e.amt : -e.amt)}${e.cash && !ev.slice(i + 1).some(x => x.cash && x.eff === e.eff) ? `<small>${f0(bal(e.eff))} left</small>` : ''}</span></button>${o && st.open === e.key ? more(e) : ''}</li>`).join('');
const evTap = e => `<button type="button" class="ev" data-a="settle" data-id="${h(e.key)}"><span>${ds(e.date)}</span><span><b>${nb(e.name)}</b><small>${e.onCard ? 'on a card' : e.of ? `${e.idx} of ${e.of}` : when(e.date)}</small></span><span class="a${e.dir === 'in' ? ' g' : ''}">${fs(e.dir === 'in' ? e.amt : -e.amt)}</span></button>`;
const none = t => `<p class="empty">${t}</p>`, soon = () => N.events(S, T, N.addDays(T, 45)).filter(e => e.date > T).slice(0, 18);
function notes() {
  const n = (t, b, a, i) => `<div class="note">${t} <button class="lnk" data-a="${a}"${i ? ` data-id="${i}"` : ''}>${b}</button></div>`; let o = '';
  if (broken) o += n(h(broken), 'OK', 'unbreak'); if (waiting) o += n('A newer version is ready.', 'Update', 'update');
  if (S.set.demo) return o + n('These are sample figures.', 'Clear them and use mine', 'wipe-demo');
  if (view !== 'today') return o;
  if (isIOS && !installed) o += n('This is open in Safari. What you type here won’t show in the icon on your Home Screen.', 'Put it on my Home Screen', 'install');
  const lb = S.set.lastBackup || S.set.start; if (S.tx.length > 9 && lb && N.diff(lb, T) >= 14) o += n(`${days(N.diff(lb, T))} without a backup. Your data is on this phone only.`, 'Back up', 'backup');
  const pc = pushCfg(); if (pc && pushStale(pc)) o += n('Your dates changed since you set up phone alerts.', 'Update the code', 'push');
  if (pc && N.diff(pc.on || pc.at, T) >= 50) o += n('GitHub pauses alerts after 60 days without a change in the repository. Edit any file there, even one space.', 'I did', 'kept');
  if (!S.set.living) o += n('Without your living costs, the numbers look better than they are.', 'Add them', 'settings'); return o;
}
function start() {
  return `<div class="top">${broken ? `<div class="note">${h(broken)}</div>` : ''}<div class="bar"><h1>${nb(S.set.nm)}</h1></div><p class="hello">Know what you can spend, any day of the year.</p><svg id="ch" aria-hidden="true"></svg></div><section>${isIOS && !installed ? '<div class="note">Put it on your Home Screen before you type your numbers. What you type in Safari doesn’t move to the icon. <button class="lnk" data-a="install">Show me how</button></div>' : ''}<div class="btns">${btn('Start with my numbers', 'begin')}${btn('Try it with sample figures', 'demo', 0, 'alt')}${btn('I have a backup', 'restore', 0, 'alt')}${droid && !installed ? btn('Install the app', 'install', 0, 'alt') : ''}</div><p class="sm" style="padding-top:14px">Your numbers stay on this phone. There is no server and no account.</p></section><section><h2>Pick a look</h2>${looks()}</section>`;
}
const looks = () => `<div class="pg">${Object.entries(LK).map(([k, t]) => `<button type="button" data-look="${k}" data-mode="${mode()}" data-a="set-look" data-id="${k}" aria-pressed="${S.set.look === k}"><b>37,745</b>${t}</button>`).join('')}</div>`;
/* ---------- today ---------- */
function vToday() {
  const all = N.events(S, T, N.addDays(T, 45)), due = all.filter(e => e.date <= T), L = soon(), todo = S.set.demo ? [] : [!S.rec.some(x => x.dir === 'out') && ['add-rec', 'Add rent and bills'], !payRec() && ['add-rec', 'Add your salary'], !S.acc.some(a => a.type === 'card') && S.tx.length < 30 && ['add-card', 'Add a credit card, if you have one'], !S.plan.length && S.tx.length < 30 && ['add-plan', 'Add instalments, if you have any']].filter(Boolean);
  return head(`<p class="lab" id="lab"></p><button class="big" id="n" data-a="why" aria-label="How it’s worked out"></button><p class="sub" id="sub"></p><svg id="ch" role="slider" tabindex="0" aria-label="Move through the days" aria-valuemin="0" aria-valuemax="${rng()}"></svg><div class="sg" style="margin-top:12px">${[[30, '30 days'], [60, '60 days'], [370, 'Year']].map(r => `<button data-a="range" data-id="${r[0]}" aria-pressed="${st.range === r[0]}">${r[1]}</button>`).join('')}<button id="back" data-a="now">Today</button></div>`, 1)
    + (due.length ? `<section><h2>Did these happen?</h2>${due.map(e => `<div class="ask"><span><b>${nb(e.name)}</b><small>${e.late ? `<span class="r">${when(e.date)}</span>` : when(e.date)}, ${f0(e.amt)}</small></span><button class="btn" data-a="settle" data-id="${h(e.key)}" aria-label="${didIt(e)}: ${h(e.name)}">${didIt(e)}</button></div>`).join('')}</section>` : '')
    + (todo.length ? `<section><h2>Complete the picture</h2>${todo.map(([a, t]) => `<button class="row" data-a="${a}"><span class="t">${t}</span><span class="v lnk">Add</span></button>`).join('')}</section>` : '')
    + `<section><header><h2>Coming up</h2><button class="lnk" data-a="due-all">Next 3 months</button></header><p class="sm">Drag the line above to any day. Tap a payment to record it or test it.</p><ul class="line" id="evs">${rows(L, 1) || none('Nothing scheduled. Add your salary, bills and instalments from Money.')}</ul></section>`;
}
function syncToday(jump) {
  st.day = Math.min(st.day, rng()); const d = FC.days[st.day], now = st.day === 0, v = now ? Q.left : d[1], lp = Q.latePay;
  $('#lab').innerHTML = now ? (Q.wait ? `Safe to spend until ${nb(lp.name.toLowerCase())} arrives` : Q.payday ? `Safe to spend until payday, ${D(Q.payday)}` : 'Safe to spend for 30 days') : `In hand, end of ${wd3(d[0])} ${D(d[0])}`; roll(v, jump); rose(v); $('#n').classList.toggle('neg', v < 0);
  const e = EV.filter(x => x.cash && x.eff === d[0]), parts = [[Q.due, 'due before then'], [Q.buffer, 'reserve'], [Q.kept, 'set aside for goals'], [Q.hold, 'held for tight months ahead']].filter(x => x[0] > 0).map(x => `${f0(x[0])} ${x[1]}`);
  $('#sub').innerHTML = now ? (v < 0 ? `You’re ${f0(-v)} short. ` : '') + `${f0(Q.liq)} in hand${parts.length ? ', minus ' + parts.reduce((a, x, i, l) => a + (i ? i === l.length - 1 ? ' and ' : ', ' : '') + x, '') : ''}.${lp ? ` The ${nb(lp.name.toLowerCase())} due ${D(lp.date)} isn’t counted until you confirm it.` : ''}` : e.length ? e.map(say1).join('. ') : 'Nothing due that day, only daily living costs.';
  $('#back').style.visibility = now ? 'hidden' : 'visible'; const c = $('#ch'); c.setAttribute('aria-valuenow', st.day); c.setAttribute('aria-valuetext', `${D(d[0])}, ${f0(d[1])} pounds in hand`);
  document.querySelectorAll('.ev[data-d]').forEach(r => r.classList.toggle('sel', !now && r.dataset.d === d[0])); drawToday();
}
/* ---------- year ---------- */
const vYear = () => head('<p class="lab" id="lab"></p><p class="big" id="n"></p><p class="sub" id="sub"></p>') + `<section><h2>Every day of the next year</h2><svg id="grid" role="slider" tabindex="0" aria-label="Pick a day" aria-valuemin="0" aria-valuemax="${FC.days.length - 1}"></svg><p class="sm" style="padding-top:8px">Slide your finger over the days. ${{ metro: 'Bigger', poster: 'Taller' }[S.set.look] || (mode() === 'dark' ? 'Brighter' : 'Darker')} means more money in hand. Red marks your lowest day and any day you’d run short.</p></section><section id="mon"></section>`;
function syncYear(jump) {
  const d = FC.days[Math.min(st.yd, FC.days.length - 1)], m = FC.months.find(x => x.m === d[0].slice(0, 7)), e = EV.filter(x => x.cash && x.eff === d[0]), bad = FC.days.find(x => x[1] < 0);
  $('#lab').textContent = `In hand, end of ${wd3(d[0])} ${D(d[0])}`; roll(d[1], jump); $('#n').classList.toggle('neg', d[1] < 0);
  $('#sub').innerHTML = (e.length ? e.map(say1).join('. ') + '. ' : '') + (d[0] === FC.min.date ? 'Your lowest day of the year.' : e.length ? '' : bad && st.yd === 0 ? `<b>You’d run short on ${D(bad[0])}.</b>` : 'Nothing due, only daily living costs.');
  const g = $('#grid'), W = g.clientWidth || 340, lw = 34, c = (W - lw) / 31, H = c * 12 * 1.55, hi = Math.max(1, ...FC.days.map(x => x[1])), L = S.set.look; g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.style.height = H + 'px'; let o = '';
  FC.days.forEach((x, i) => { const r = FC.months.findIndex(q => q.m === x[0].slice(0, 7)), k = +x[0].slice(8) - 1, cx = lw + k * c + c / 2, cy = (r + .5) * c * 1.55, v = Math.max(0, x[1]) / hi, low = x[0] === FC.min.date || x[1] < 0, f = low ? 'var(--bad)' : 'var(--ink)', op = low ? 1 : .1 + .9 * v ** 1.4;
    o += L === 'metro' ? `<circle cx="${cx}" cy="${cy}" r="${low ? c * .48 : c * (.14 + .34 * v)}" fill="${f}"/>` : L === 'note' ? `<ellipse cx="${cx}" cy="${cy}" rx="${c * .44}" ry="${c * .66}" fill="${f}" fill-opacity="${op}"/>` : L === 'poster' ? `<rect x="${cx - c * .42}" y="${cy + c * .7 - c * 1.4 * (low ? Math.max(v, .3) : v)}" width="${c * .84}" height="${Math.max(1.5, c * 1.4 * (low ? Math.max(v, .3) : v))}" fill="${f}"/>` : `<rect x="${cx - c * .44}" y="${cy - c * .68}" rx="${L === 'vault' ? 3 : 0}" width="${c * .88}" height="${c * 1.36}" fill="${f}" fill-opacity="${op}"/>`;
    if (i === st.yd) o += `<rect x="${cx - c * .75}" y="${cy - c * .95}" width="${c * 1.5}" height="${c * 1.9}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>`; });
  FC.months.forEach((x, r) => { o += `<text x="0" y="${(r + .5) * c * 1.55 + 5}" font-size="13" fill="currentColor" font-weight="${x === m ? 700 : 400}">${m3(x.m)}</text>`; }); g.innerHTML = o; g.setAttribute('aria-valuenow', st.yd); g.setAttribute('aria-valuetext', `${D(d[0])}, ${f0(d[1])}`);
  $('#mon').innerHTML = `<h2>${Dm(m.m)}</h2>${kv(m.m === N.ym(T) ? 'In hand today' : 'Starts with', M(m.open))}${kv('Comes in', M(m.in, ' g'))}${kv('Bills, instalments and cards', M((m.g.live || 0) - m.out))}${kv('Daily living', M(-(m.g.live || 0)))}${kv('Ends with', sg(m.close), 1)}<p class="sm" style="padding:8px 0 12px">Lowest point ${sg(m.min)} on ${D(m.minDate)}.</p><ul class="line">${rows(m.ev.filter(x => x.cash), 0)}</ul>`;
}
/* ---------- what if screens ---------- */
const TL = { buy: 'Buy something', lv: 'Spend differently', sh: 'Life happens', cmp: 'Compare offers', debt: 'Clear debts' };
const vWhat = () => head('<p class="lab verd" id="lab"></p><svg id="wc" aria-hidden="true"></svg><p class="sub" id="sub" style="padding-top:8px"></p><div class="chipr" id="on"></div>') + `<section><div class="sg four" role="group" aria-label="What to try">${Object.entries(TL).map(([k, t]) => `<button data-a="tool" data-id="${k}" aria-pressed="${st.tool === k}">${t}</button>`).join('')}</div><div id="tool"></div></section>`;
const sl = (id, t, lo, hi, step, v, u) => `<label class="sl" id="l-${id}"><span>${t} <b id="${id}-v"></b></span><input type="range" id="${id}" data-r="${id}" min="${lo}" max="${hi}" step="${step}" value="${v}"></label>${u || ''}`;
const pick = (a, l, v) => `<div class="chipr w">${l.map(([k, t]) => `<button class="chip" data-a="${a}" data-id="${k}" aria-pressed="${String(v) === String(k)}">${t}</button>`).join('')}</div>`;
const maxBuy = () => Math.max(100000, Math.ceil(Math.max(...FC.days.map(d => d[1])) / 100 * 2 / 50000) * 50000);
const tool = {
  buy() { const w = st.w, mx = maxBuy(); return `<label class="sl pr"><span>Price <input id="pricet" inputmode="decimal" autocomplete="off" aria-label="Price, typed" value="${w.price ? w.price.toLocaleString('en-US') : ''}" placeholder="0"></span><input type="range" id="price" data-r="price" aria-label="Price" min="0" max="${mx}" step="${mx > 1e6 ? 5000 : mx > 4e5 ? 1000 : 500}" value="${w.price}"></label>` + '<p class="q">Pay over</p>' + pick('w-n', [[1, 'Cash'], [6, '6 months'], [12, '12 months'], [24, '24 months'], [36, '36 months']], w.n) + (w.n > 1 ? sl('cost', 'Extra cost of instalments', 0, 100, 1, Math.min(100, Math.round(w.cost))) : '') + '<p class="q">When</p>' + pick('w-when', [[0, 'Today'], ...(pays().length ? [[1, 'After payday']] : []), [2, 'In 3 months']], w.when) + `<p id="bi" class="big1"></p><div class="btns">${btn('Work it out in detail', 'afford2', 0, 'alt')}</div>`; },
  lv() { return LV.length ? `<p id="lt" class="big1" aria-live="polite"></p><div id="fad" style="grid-template-columns:repeat(${LV.length},minmax(0,1fr))">${LV.map((l, i) => `<div class="fd"><b id="fv${i}"></b><div class="tr" data-f="${i}" role="slider" tabindex="0" aria-label="${h(l[0])} a month" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="${l[1] * 2}"><i></i><s style="bottom:50%"></s><u></u></div><span>${nb(l[0])}</span></div>`).join('')}</div><p class="sm" style="padding:12px 0">Slide each one up or down. The dashed mark is what you spend now.</p>` : `<p class="big1">Add your monthly living costs first, then come back and move them around.</p><div class="btns">${btn('Open settings', 'settings')}</div>`; },
  sh() { const L = shocks(); return L.length ? `<p class="big1">Tap anything that could happen. They add up.</p><div class="chipr col">${L.map(s => `<button class="chip" data-a="w-sh" data-id="${s[0]}" aria-pressed="${!!st.w.sh[s[0]]}">${nb(s[1])}</button>`).join('')}</div>` : `<p class="big1">Add your salary and bills first, then see what a late month does.</p><div class="btns">${btn('Add income or a bill', 'add-rec')}</div>`; },
  cmp() { const o = st.of, I = (i, l) => `<label for="o${i}">${l}</label><input id="o${i}" data-of="${i}" inputmode="decimal" autocomplete="off" value="${o[i] || ''}">`; return `<p class="big1">Two instalment offers for the same thing. See what each really costs.</p><div class="fx">${I(0, 'Cash price')}</div><div class="of"><div id="ca"><b>Offer A</b>${I(1, 'Per month')}${I(2, 'Months')}<p id="ra"></p></div><div id="cb"><b>Offer B</b>${I(3, 'Per month')}${I(4, 'Months')}<p id="rb"></p></div></div><p id="rc" class="big1"></p>`; },
  debt() { return `<p class="big1">Put extra money aside each month and close your dearest debt first.</p>${sl('extra', 'Extra each month', 0, 20000, 250, st.extra)}<div id="db"></div>`; }
};
const fpos = i => { const v = st.w.lv[i], t = $(`.tr[data-f="${i}"]`), p = v / (LV[i][1] * 2) * 100; t.querySelector('i').style.height = p + '%'; t.querySelector('u').style.bottom = p + '%'; $('#fv' + i).textContent = pd(v); t.setAttribute('aria-valuenow', v); };
function showTool() { $('#tool').innerHTML = tool[st.tool](); document.querySelectorAll('[data-a=tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === st.tool)); if (st.tool === 'lv' && LV.length) LV.forEach((_, i) => fpos(i)); if (st.tool === 'cmp') syncCmp(); if (st.tool === 'debt') syncDebt(); syncWhat(); }
function syncWhat() {
  const w = st.w, X1 = scen(), mn = X1.min, fl = S.set.buffer + kept(), e = X1.days.at(-1), b = FC.days.at(-1), bad = X1.days.find(d => d[1] < 0), dip = X1.days.find(d => d[1] < fl), liv = w.lv.reduce((a, c) => a + c, 0), base = LV.reduce((a, c) => a + c[1], 0), after = w.price > 0 && w.n > 1 ? Array.from({ length: w.n }, (_, i) => N.addMonths(buyDate(), i + 1)).filter(d => d > FC.end).length : 0;
  $('#lab').textContent = bad ? `You run out of money on ${D(bad[0])}` : dip ? `You dip into your reserve on ${D(dip[0])}` : 'You stay fine all year';
  const el = $('#wc'), W = el.clientWidth || 340, H = 150, X = i => i / (FC.days.length - 1) * W, Y = yOf([...FC.days, ...X1.days].map(d => d[1]), H, 12, 24), sy = S.set.look === 'ledger', bi = X1.days.findIndex(d => d[0] === (bad ? bad[0] : mn.date)); el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.style.height = H + 'px';
  el.innerHTML = `<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor"/><path d="${path(FC.days, X, Y, sy)}" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="1.5" stroke-dasharray="3 4"/><path d="${path(X1.days, X, Y, sy)}" fill="none" stroke="currentColor" stroke-width="${S.set.look === 'metro' ? 6 : 3.5}" stroke-linejoin="round"/><circle cx="${X(bi)}" cy="${Y(X1.days[bi][1])}" r="8" fill="var(--bad)" stroke="var(--top)" stroke-width="3"/>${months(FC.days, X, H, 58)}`;
  $('#sub').innerHTML = `Lowest point ${f0(mn.bal)} on ${ds(mn.date)}. By ${D(e[0])} you’d have ${f0(e[1])}, ${e[1] === b[1] ? 'the same as your current path' : f0(Math.abs(e[1] - b[1])) + (e[1] < b[1] ? ' less' : ' more') + ' than your current path (dashed)'}.${after ? ` Then ${after} more payment${after > 1 ? 's' : ''}, ${pd(after * w.price * (1 + w.cost / 100) / w.n)} in total.` : ''}${w.tw.some(t => !t.late && t.dir === 'out') ? ' If you missed it, you may still owe it.' : ''}`;
  $('#vs').textContent = `${$('#lab').textContent}. Lowest ${f0(mn.bal)}.`; const on = [], sh = shocks();
  if (w.price > 0) on.push(['buy', `Buy for ${pd(w.price)}${w.n > 1 ? ` over ${w.n} months` : ' in cash'}`]); if (liv !== base) on.push(['lv', `Living ${pd(liv)} a month`]); for (const s of sh) if (w.sh[s[0]]) on.push(['sh:' + s[0], s[1]]); w.tw.forEach((t, i) => on.push(['tw:' + i, `${t.name} ${t.late ? 'a week late' : 'missed'} (${ds(t.date)})`]));
  $('#on').innerHTML = on.map(x => `<button class="chip x" data-a="w-off" data-id="${x[0]}" aria-label="Remove: ${h(x[1])}">${h(x[1])} ×</button>`).join('') || '<span>Nothing added yet. Try something below.</span>';
  if (st.tool === 'buy') { if ($('#cost-v')) $('#cost-v').textContent = Math.round(w.cost) + '%'; const t = w.price * (1 + w.cost / 100), r = payRec(), inc = r && r.freq === 'm1' ? N.val(acc(r.acc), r.amt) / 100 : 0; $('#bi').innerHTML = !w.price ? 'Move the price to start.' : `${w.n > 1 ? `${pd(t / w.n)} a month for ${w.n} months, ${pd(t)} in all. ` : ''}${inc ? `That’s ${Math.round((w.n > 1 ? t : w.price) / inc * 30 * 10) / 10} days of your ${nb(r.name.toLowerCase())}.` : ''}`; }
  if (st.tool === 'lv' && LV.length) $('#lt').textContent = `${pd(liv)} a month. ${liv === base ? 'Same as now.' : `${pd(Math.abs(liv - base))} ${liv < base ? 'less' : 'more'} than now.`}`; stick();
}
function offers() { const o = st.of, mk = (m, n) => { n = Math.round(n); if (!(o[0] > 0 && m > 0 && n > 0 && n <= 240)) return null; const x = N.addMonths(T, 1), c = N.planCalc({ price: Math.round(o[0] * 100), down: 0, fee: 0, inst: Math.round(m * 100), n, paid: 0, next: x, day: +x.slice(8), freq: 'm1' }); return { n, m, tot: m * n, ex: m * n - o[0], r: c.eff }; }; return [mk(o[1], o[2]), mk(o[3], o[4])]; }
function syncCmp() {
  const [a, b] = offers(); [['ra', a], ['rb', b]].forEach(([id, x], i) => { $('#' + id).innerHTML = !x ? 'Fill in both numbers.' : x.ex < 0 ? 'The payments come to less than the cash price. Check the numbers.' : `<b>${pd(x.tot)}</b> in all<br><b>${pd(x.ex)}</b> extra<br><b>${(x.r * 100).toFixed(1)}%</b> true yearly rate<br><button class="btn alt" data-a="w-use" data-id="${i}">Try on the chart</button>`; });
  const ok = a && b && a.ex >= 0 && b.ex >= 0, w = ok && a.tot !== b.tot ? (a.tot < b.tot ? 0 : 1) : -1; $('#ca').className = w === 0 ? 'win' : ''; $('#cb').className = w === 1 ? 'win' : ''; if (!ok) { $('#rc').textContent = ''; return; }
  const c = S.acc.filter(x => x.type === 'cert' && x.rate > 0 && !x.off).sort((x, y) => y.rate - x.rate)[0], k = c ? 12 / N.PER[c.freq] : 1, ce = c ? (1 + c.rate / 100 / k) ** k - 1 : 0, W = w === 1 ? b : a, O = w === 1 ? a : b, n = [W, O].filter(x => ce && x.r > ce).length;
  $('#rc').textContent = (w < 0 ? 'Both cost the same in total.' : `Offer ${w ? 'B' : 'A'} costs ${pd(O.tot - W.tot)} less in total.${O.m < W.m ? ` Offer ${w ? 'A' : 'B'} is easier each month by ${pd(W.m - O.m)}.` : ''}`) + (n ? ` Your certificate earns about ${(ce * 100).toFixed(1)}% a year, so ${n === 2 ? 'both cost' : 'the dearer one costs'} you more than your savings make.` : '');
}
function syncDebt() {
  const r = N.payoff(S, T, Math.round(st.extra * 100)), cd = S.acc.filter(a => a.type === 'card' && !a.off).map(a => [a, N.cardState(S, a, T)]).filter(x => x[1].stmtDue); $('#extra-v').textContent = pd(st.extra);
  $('#db').innerHTML = (cd.length ? `<p class="q">First, pay the card statement in full. That avoids card interest.</p>${cd.map(([a, c]) => kv(`${nb(a.name)} <small class="s">by ${D(c.dueDate)}</small>`, M(c.stmtDue))).join('')}` : '')
    + (!r.n ? none('No instalments or loans to clear. Add them from Money.') : !r.dear.length ? none('Your instalments carry no interest, or their cash price is missing. Closing them early wouldn’t save anything we can see.') : (r.steps.length ? `<p class="q">Then close them in this order</p>${r.steps.map((x, i) => kv(`${i + 1}. ${nb(x.name)}<small class="s" style="display:block">${Dm(x.m)}, ${x.n} instalment${x.n > 1 ? 's' : ''} early</small>`, `${M(x.pay)}<small class="g" style="display:block">saves ${M(x.saves)}</small>`)).join('')}${kv('Interest saved', M(r.saved, ' g'), 1)}${kv('Done by', `${Dm(r.end)}<small class="s" style="display:block">instead of ${Dm(r.last)}</small>`)}` : `<p class="big1">That isn’t enough to close anything early. Interest still to pay is ${f0(r.was)}. Try a bigger amount.</p>`) + `<p class="sm" style="padding-top:10px">Dearest first: ${r.dear.map(x => `${nb(x.name)} ${(x.eff * 100).toFixed(1)}%`).join(', ')} a year. The amounts are what’s left without interest. Ask the bank or shop about early settlement fees before you pay.</p>`);
}
/* ---------- money ---------- */
const goalSay = g => { const l = g.target - g.saved; if (l <= 0) return 'Reached'; if (!g.by) return M(l) + ' to go'; if (g.by < T) return `The date has passed, ${M(l)} to go`; const a = N.parts(T), b = N.parts(g.by), n = Math.max(1, (b[0] - a[0]) * 12 + b[1] - a[1]); return `${M(Math.ceil(l / n / 100) * 100)} a month until ${D(g.by)}`; };
const tabs = () => `<div class="sg" role="group" aria-label="Money views" style="margin:8px 0 6px">${[['worth', 'Worth'], ['month', 'Month'], ['check', 'Check']].map(x => `<button data-a="mt" data-id="${x[0]}" aria-pressed="${st.mt === x[0]}">${x[1]}</button>`).join('')}</div>`;
const vMoney = () => ({ worth: vWorth, month: vMonth, check: vCheck })[st.mt]();
const priced = () => S.acc.filter(a => (a.type === 'gold' || a.type === 'fx') && !a.off && a.price > 0);
function vWorth() {
  const L = N.links(S), B = N.balances(S), sec = (t, a, x) => `<section><header><h2>${t}</h2>${a ? `<button class="lnk" data-a="${a}" aria-label="Add to ${t}">Add</button>` : ''}</header>${x}</section>`;
  const row = (a, i, t, sub, b, v, vs) => `<button class="row" data-a="${a}" data-id="${i}"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}${b || ''}</span><span class="v">${v}${vs ? `<small>${vs}</small>` : ''}</span></button>`, mb = (x, o) => `<span class="mb"><i class="${o ? 'o' : ''}" style="width:${Math.min(100, Math.max(0, x * 100))}%"></i></span>`, seg12 = (k, n) => n <= 24 ? `<span class="pips">${Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span>` : mb(k / n);
  const aRow = a => { const v = N.val(a, B[a.id]), ty = a.type === 'person' ? (v > 0 ? 'owes you' : v < 0 ? 'you owe' : 'settled') : E.TYPE[a.type]; return row('acc', a.id, nb(a.name), (ty.toLowerCase() === a.name.toLowerCase() ? '' : ty) + (a.dueOn && v ? ', ' + D(a.dueOn) : ''), '', sg(v), N.isEgp(a) ? '' : S.set.hide ? '••••' : `${plain(B[a.id])} ${h(a.unit)}`); };
  const cRow = a => { const c = N.cardState(S, a, T), u = a.limit ? c.used / a.limit : 0; return row('acc', a.id, nb(a.name), c.stmtDue ? `${M(c.stmtDue)} due by ${D(c.dueDate)}` : 'Nothing due', mb(u, u > .8), M(c.owed, c.owed ? ' r' : ''), M(c.avail) + ' available'); };
  const pl = S.plan.map(p => [p, N.planState(S, p, L)]), gm = S.gam.map(g => [g, N.gamState(g, L)]), off = S.acc.filter(a => a.off), pr = priced();
  const recs = S.rec.filter(r => (!r.end || r.end >= T) && !(r.freq === 'once' && (L[r.id + '#0'] || S.skip[r.id + '#0']))).sort((a, b) => (a.dir === 'in' ? 0 : 1) - (b.dir === 'in' ? 0 : 1) || b.amt - a.amt), done = [...pl.filter(x => x[1].closed).map(x => ['plan', x[0]]), ...gm.filter(x => x[1].closed).map(x => ['gam', x[0]])];
  return head(`${tabs()}<p class="lab">You’re worth</p><p class="big" id="n"></p><p class="sub" id="sub"></p><div class="stack" id="stk"></div><div id="sd"></div>`)
    + (pr.length ? `<section><h2>Move the prices</h2><p class="sm">See what they do to your total. This doesn’t change your saved prices.</p>${pr.map(a => { const lo = a.price * .5, hi = a.price * 1.7, k = 10 ** Math.max(-2, Math.floor(Math.log10(a.price)) - 2); return `<label class="sl"><span><bdi>${h(a.name)}, ${h(a.unit)}</bdi> <b id="p-${a.id}"></b></span><input type="range" data-px="${a.id}" min="${(lo / k | 0) * k}" max="${Math.ceil(hi / k) * k}" step="${k}" value="${st.px[a.id] || a.price}"></label>`; }).join('')}</section>` : '')
    + sec('Accounts', 'add-acc', S.acc.filter(a => a.type !== 'card' && !a.off).map(aRow).join('') || none('No accounts.')) + sec('Cards', 'add-card', S.acc.filter(a => a.type === 'card' && !a.off).map(cRow).join('') || none('No cards.'))
    + sec('Instalments and loans', 'add-plan', pl.filter(x => !x[1].closed).map(([p, c]) => row('plan', p.id, nb(p.name), `${c.paidN} of ${p.n} paid, next ${D(c.next.date)}`, seg12(c.paidN, p.n), M(p.inst), M(c.left) + ' left')).join('') || none('No instalments.'))
    + sec('Savings circles', 'add-gam', gm.filter(x => !x[1].closed).map(([g, c]) => row('gam', g.id, nb(g.name), `${c.paidN} of ${g.n} paid, ${c.toGet ? 'you collect ' + D(c.getDate) : 'collected'}`, seg12(c.paidN, g.n), M(g.amt), M(Math.abs(c.pos)) + (c.pos >= 0 ? ' owed to you' : ' you owe'))).join('') || none('No circles.'))
    + sec('Regular income and bills', 'add-rec', recs.map(r => row('rec', r.id, nb(r.name), FREQ[r.freq] + (r.freq[0] === 'm' ? ', day ' + r.day : ''), '', M(r.amt, r.dir === 'in' ? ' g' : ''), acc(r.acc) && !N.isEgp(acc(r.acc)) ? h(acc(r.acc).unit) : '')).join('') || none('Add your salary, rent and bills so the forecast is right.'))
    + sec('Goals', 'add-goal', S.goal.map(g => row('goal', g.id, nb(g.name), goalSay(g), mb(g.saved / g.target), M(g.saved), 'of ' + M(g.target))).join('') || none('Save for something. The amount comes off what’s safe to spend.'))
    + (done.length ? sec('Finished', '', done.map(([k, x]) => row(k, x.id, nb(x.name), '', '', '<span class="s">Done</span>')).join('')) : '') + (off.length ? sec('Hidden', '', off.map(aRow).join('')) : '');
}
const KIND = { liq: 'Bank and cash', gold: 'Gold', fx: 'Foreign currency', cert: 'Certificates', gam: 'Savings circles', person: 'Money owed to you', card: 'Card credit' };
function syncWorth(jump) {
  const s = copy(S); s.acc.forEach(a => { if (st.px[a.id]) a.price = st.px[a.id]; }); const w = N.netWorth(s), df = w.net - N.netWorth(S).net, pos = {}, up = (k, v) => { if (v > 0) pos[k] = (pos[k] || 0) + v; }, it = (s.acc.forEach(a => up(LQ.includes(a.type) ? 'liq' : a.type, N.val(a, w.bal[a.id]))), S.gam.forEach(g => up('gam', N.gamState(g, N.links(S)).pos)), Object.keys(KIND)).map(k => [k, pos[k] || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), tot = it.reduce((q, x) => q + x[1], 0);
  roll(w.net, jump); $('#n').classList.toggle('neg', w.net < 0); $('#sub').innerHTML = `${f0(w.assets)} you own, minus ${f0(w.debts)} you owe.${df ? ` That’s ${fs(df)} against today’s prices.` : ''}`; priced().forEach(a => { $('#p-' + a.id).textContent = S.set.hide ? '••••' : (st.px[a.id] || a.price).toLocaleString('en-US', { maximumFractionDigits: 2 }); });
  if (!it.length) return; if (!it.some(x => x[0] === st.seg)) st.seg = it[0][0]; $('#stk').innerHTML = it.map(x => `<button data-a="seg" data-id="${x[0]}" style="flex:${x[1] / tot * 100}" aria-label="${KIND[x[0]]}" aria-pressed="${x[0] === st.seg}"></button>`).join(''); const x = it.find(q => q[0] === st.seg); $('#sd').innerHTML = `<b>${KIND[x[0]]} ${f0(x[1])}</b><br>${Math.round(x[1] / tot * 100)}% of what you own.${it.length > 1 ? ' Tap the bar to see the rest.' : ''}`;
}
const PL = m => N.pnl(S, m + '-01', m === N.ym(T) ? T : N.eom(m + '-01'));
function vMonth() {
  const r = N.ratios(S, T), snap = Object.entries(S.snap).sort().slice(-12), six = [5, 4, 3, 2, 1, 0].map(k => am(month, -k)).map(m => [m, PL(m)]), mx = Math.max(1, ...six.flatMap(x => [x[1].tin, x[1].tex]));
  return head(`${tabs()}<p class="lab" id="lab"></p><p class="big" id="n"></p><p class="sub" id="sub"></p><div class="sg" style="margin-top:12px"><button data-a="mm" data-id="-1">Earlier</button><button data-a="mm" data-id="1">Later</button></div>`)
    + `<section><header><h2>Where it went</h2><button class="lnk" data-a="budget">Budget</button></header><p class="sm">The small bars show the months up to this one.</p><div id="cats"></div><button class="row" data-a="txs"><span class="t">Entries this month</span><span class="v lnk">${S.tx.filter(t => N.ym(t.date) === month).length || 'None'}</span></button></section>
  <section><h2>In and out</h2><div class="io" role="img" aria-label="${six.map(x => `${Dm(x[0])}: in ${f0(x[1].tin)}, out ${f0(x[1].tex)}`).join('; ')}">${six.map(([m, p]) => `<div><span><i style="height:${Math.max(1, p.tin / mx * 100)}%"></i><i class="ho" style="height:${Math.max(1, Math.max(0, p.tex) / mx * 100)}%"></i></span>${m3(m)}</div>`).join('')}</div><p class="sm">Solid bars are income, outlined bars are spending.</p><div id="cash"></div></section>
  <section><h2>Where you stand</h2>${kv('Instalments next month', M(r.inst))}${kv('Their share of regular income', r.dsr == null ? 'Add your income' : pc(r.dsr))}${kv('Left to pay on instalments', M(r.left))}${kv('Last instalment', r.free ? D(r.free, 1) : 'None')}${kv('Your money covers', r.months == null ? 'Add your monthly costs' : Math.max(0, r.months).toFixed(1) + ' months')}</section>
  ${snap.length > 1 ? `<section><h2>Net worth by month</h2>${snap.map(([m, v], i) => { const c = i ? v - snap[i - 1][1] : 0; return kv(`${Dm(m)}${i ? ` <small class="${c >= 0 ? 'g' : 'r'}">${c >= 0 ? 'up' : 'down'} ${M(Math.abs(c))}</small>` : ''}`, `<b>${sg(v)}</b>`); }).reverse().join('')}</section>` : ''}
  <section><h2>Take a report</h2><div class="btns two">${btn('PDF', 'pdf')}${btn('Excel', 'xlsx')}${btn('Dates for my calendar', 'ics', 0, 'alt')}</div></section>`;
}
function syncMonth(jump) {
  const q = PL(month), part = month === N.ym(T), first = N.ym(S.tx.reduce((a, t) => t.date < a ? t.date : a, T)), p1 = am(month, -1), has = p1 >= first, pv = has ? PL(p1) : null, mn = Dm(month, 1), c = N.cash(S, month + '-01', N.eom(month + '-01'));
  $('#lab').textContent = part ? `${mn} so far, spent` : q.net >= 0 ? `${mn}, income left after spending` : `${mn}, spent more than came in`; roll(part ? q.tex : q.net, jump); $('#n').classList.toggle('neg', !part && q.net < 0);
  $('#sub').innerHTML = `${f0(q.tin)} in${part ? ' so far' : `, ${f0(q.tex)} spent`}.${!part && q.tin > 0 && q.net > 0 ? ` You kept ${Math.round(q.net / q.tin * 100)}%.` : ''}${c.principal > 0 ? ` ${f0(c.principal)} went to paying off debt.` : ''}`;
  document.querySelectorAll('[data-a=mm]').forEach(b => { b.disabled = b.dataset.id < 0 ? !has : part; });
  const ms = []; for (let k = 5; k >= 0; k--) { const m = am(month, -k); if (m >= first) ms.push(PL(m)); } const keys = [...new Set([...Object.keys(q.exp), ...Object.keys(S.bud)])].sort((a, b) => (q.exp[b] || 0) - (q.exp[a] || 0));
  $('#cats').innerHTML = keys.map(k => { const v = q.exp[k] || 0, H = ms.map(x => Math.max(0, x.exp[k] || 0)), mx = Math.max(1, ...H), b = S.bud[k], d = pv ? v - (pv.exp[k] || 0) : 0; return `<div class="ct"><span>${nb(k)}<small${b && v > b ? ' class="r"' : ''}>${b ? `${f0(Math.abs(b - v))} ${b >= v ? 'left of' : 'over'} ${f0(b)}` : part || !pv ? '' : Math.abs(d) < 100 ? 'Same as before' : `${f0(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than ${m3(p1)}`}</small></span><span class="sp" aria-hidden="true">${H.map(x => `<i style="height:${Math.max(4, x / mx * 100)}%"></i>`).join('')}</span><span>${M(v)}</span></div>`; }).join('') + (keys.length ? kv('Total spent', M(q.tex), 1) : none('Nothing spent this month.'));
  $('#cash').innerHTML = (c.gam ? kv(c.gam > 0 ? 'Collected from circles' : 'Paid into circles', M(Math.abs(c.gam))) : '') + (c.delta ? kv(c.delta > 0 ? 'Bank and cash went up' : 'Bank and cash went down', M(Math.abs(c.delta), c.delta > 0 ? ' g' : ' r')) : '');
}
const ckA = () => S.acc.filter(a => [...LQ, 'card', 'fx'].includes(a.type) && !a.off);
function vCheck() {
  const L = ckA(), B = N.balances(S), ok = L.filter(a => a.rec && N.ym(a.rec) === N.ym(T));
  return head(`${tabs()}<p class="lab verd">${!L.length ? 'Nothing to check' : ok.length === L.length ? 'Everything is checked' : ok.length ? `${ok.length} of ${L.length} checked this month` : 'Check the app against your bank'}</p><p class="sub">Two minutes a month, and you can trust every number here.</p>`)
    + `<section><h2>Does it match?</h2><p class="sm">Open your bank app, then tap each account and type what it shows.</p>${L.map(a => `<div class="ask"><span><b>${nb(a.name)}</b><small>${a.type === 'card' ? 'You owe ' + M(-B[a.id]) : N.isEgp(a) ? M(B[a.id]) : (S.set.hide ? '••••' : plain(B[a.id])) + ' ' + h(a.unit)}<br>${a.rec ? (N.ym(a.rec) === N.ym(T) ? '<span class="g">Checked ' : '<span>Last checked ') + D(a.rec) + '</span>' : 'Never checked'}</small></span><button class="btn${ok.includes(a) ? ' alt' : ''}" data-a="recon" data-id="${a.id}" aria-label="Check ${h(a.name)}">Check</button></div>`).join('')}</section>`;
}
/* ---------- alerts ---------- */
const AT = '08:15';
function alerts(n) {
  const A1 = S.set.al, o = [], hd = A1.hide || S.set.hide, v = p => { const x = Math.round(p / 100); return Math.abs(x).toLocaleString('en-US'); }, add = (d, t, hh, b, x, b0) => { if (d >= T) o.push({ d, t, h: hh, b, x, b0 }); }, end = N.addDays(T, n || 45), Ev = N.events(S, T, end);
  if (A1.budget && !n) { const q = PL(N.ym(T)).exp, left = N.diff(T, N.eom(T)); for (const c in S.bud) { const x = q[c] || 0, p = x / S.bud[c]; if (p >= .8) add(T, AT, `${c}: ${Math.round(p * 100)}% of the budget used`, hd ? 'Open the app to see the rest.' : p > 1 ? `${v(x - S.bud[c])} over, with ${days(left)} to go.` : `${v(S.bud[c] - x)} left for ${days(left)}.`); } }
  for (const e of Ev) { if (!e.cash) continue;
    if (e.dir === 'out' && A1.bills) { const b0 = N.addDays(e.date, -A1.days); let d = N.addDays(b0, S.set.sn[e.key] || 0); if (d < T) d = T; if (d > e.date && e.date >= T) d = e.date; const k = N.diff(d, e.date); add(d, AT, `${e.name} ${k < 0 ? 'is overdue' : k === 0 ? 'today' : k === 1 ? 'tomorrow' : `in ${k} days`}`, hd ? 'Open the app for details.' : `${v(e.amt)}${e.k === 'card' ? '. Pay all of it and there is no interest.' : ''}`, e, b0); }
    if (e.dir === 'in' && (e.pay ? A1.pay : A1.debt && (e.k === 'gget' || e.k === 'person'))) { const b0 = e.pay ? N.addDays(e.date, 1) : e.date, d0 = N.addDays(b0, S.set.sn[e.key] || 0), d = d0 < T ? T : d0, late = d > e.date; add(d, AT, e.pay ? `Did your ${e.name.toLowerCase()} arrive?` : e.k === 'gget' ? `Your turn: ${e.name}` : `${e.name} is due back`, hd ? 'Tap to confirm.' : `${v(e.amt)} ${late ? 'was due ' + D(e.date) : 'expected today'}. Tap to confirm.`, e, b0); }
    if (e.k === 'plan' && A1.debt && e.of - e.idx <= 3 && e.date >= T) { const k = e.of - e.idx; add(e.date, AT, k ? `${e.name}: ${k} instalment${k === 1 ? '' : 's'} to go` : `${e.name}: last instalment`, hd ? 'Almost done.' : `After that, ${v(e.amt)} is yours again.`); } }
  const bad = FC.days.find(d => d[1] < 0); if (bad && !n) add(T, AT, `You’d run short on ${D(bad[0])}`, 'Open What if and see what fixes it.');
  if (A1.week) for (let i = 1; i <= N.diff(T, end); i++) { const d = N.addDays(T, i); if (wd(d) === 'Friday') add(d, AT, 'Friday check', 'Two minutes: compare the app with your bank.'); }
  return o.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
const near = () => alerts().filter(a => N.diff(T, a.d) <= 7).length;
function vAlerts() {
  const L = alerts(); st.ai = Math.max(0, Math.min(st.ai, L.length - 1)); const a = L[st.ai], same = a ? [a, ...L.filter(x => x.d === a.d && x !== a)].slice(0, 3) : [], sw = (k, t, u) => `<button class="sw" role="switch" aria-checked="${!!S.set.al[k]}" data-a="al" data-id="${k}"><span>${t}<small>${u}</small></span></button>`, e = a && a.x, on = pushCfg();
  return head(`<div id="lock" aria-live="polite">${a ? `<span>${wd3(a.d)}, ${D(a.d)}</span><time>${a.t}</time>${same.map(x => `<div class="push"><i>${h([...S.set.nm][0])}</i><div><b>${nb(x.h)}</b>${h(x.b)}</div></div>`).join('')}` : '<p>No alerts are on.</p>'}</div>`)
    + `<section><div class="btns two"><button class="btn alt" data-a="an" data-id="-1"${st.ai ? '' : ' disabled'}>Previous</button><button class="btn" data-a="an" data-id="1"${st.ai < L.length - 1 ? '' : ' disabled'}>Next alert</button></div>${e ? `<div class="more"><button class="btn alt" data-a="settle" data-id="${h(e.key)}">${didIt(e)}</button>${e.dir === 'out' && a.d >= e.date ? '' : `<button class="btn alt" data-a="snooze" data-id="${h(e.key)}">Remind me a day later</button>`}</div>` : ''}<p class="sm" style="padding-top:10px">This is how each alert would look on your phone over the next 45 days.</p></section>
  <section><h2>Send them to my phone</h2><p>${on ? `Set up on ${D(on.at)}. If your dates change, make a new code.` : 'They can reach your lock screen for free, sent by your own GitHub page. It takes about five minutes, once. You need to own the app’s GitHub repository. If someone sent you the app, use the calendar instead.'}</p><div class="btns">${btn(on ? 'Phone alerts' : 'Set it up', 'push')}${btn('Or put the dates in my calendar', 'ics', 0, 'alt')}</div></section>
  <section><h2>What to tell me</h2>${sw('bills', 'Bills and card payments', 'Before anything leaves your account')}${sl('days', 'How early', 0, 7, 1, S.set.al.days)}${sw('pay', 'Salary', 'Asks you to confirm it arrived')}${sw('budget', 'Budgets', 'In the app, when you pass 80%')}${sw('debt', 'Debts and savings circles', 'Your turn, last instalments, money owed to you')}${sw('week', 'Friday check', 'A two-minute look at the week')}${sw('hide', 'Hide amounts on the lock screen', 'Shows the reminder without the numbers')}</section>
  <section><h2>Next 45 days</h2><ul>${L.map((x, i) => `<li><button class="ev two${i === st.ai ? ' sel' : ''}" data-a="ag" data-id="${i}"><span>${ds(x.d)}</span><span><b>${nb(x.h)}</b><small>${wd(x.d)} morning</small></span></button></li>`).join('') || none('Nothing in the next 45 days.')}</ul></section>`;
}
const syncAlerts = () => { const v = $('#days-v'); if (v) v.textContent = S.set.al.days === 0 ? 'Same day' : days(S.set.al.days); };
/* ---------- phone alerts through GitHub ---------- */
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pushCfg = () => { try { return JSON.parse(localStorage.getItem('natiga.push')); } catch (e) { return null; } }, pushItems = () => alerts(366).map(a => [a.d, a.h, a.b]);
const pushSig = () => pushItems().map(x => x[0] + x[1]), win = l => { const a = N.addDays(T, 1), b = N.addDays(T, 45); return l.filter(x => x.slice(0, 10) > a && x.slice(0, 10) <= b).sort().join('|'); }, pushStale = c => !Array.isArray(c.sig) || win(c.sig) !== win(pushSig());
/* ---------- render ---------- */
const NAV = [['today', 'Today'], ['year', 'Year'], 0, ['what', 'What if'], ['money', 'Money']];
function stick() { const l = $('#lab'), v = $('#vs'); v.hidden = view !== 'what' || !l || l.getBoundingClientRect().bottom > 8; }
function render() {
  dress(); root.classList.toggle('onsite', onSite()); if (onSite()) { $('#nav').hidden = true; $('#vs').hidden = true; $('#view').innerHTML = landing(); return; }
  if (!S.acc.length) { $('#nav').hidden = true; $('#vs').hidden = true; $('#view').innerHTML = start(); const el = $('#ch'), W = el.clientWidth || 340, a = Array.from({ length: 13 }, (_, i) => [0, 40 + i * 6 + (i % 2 ? -16 : 16)]), X = i => i / 12 * W, Y = v => 130 - v; el.setAttribute('viewBox', `0 0 ${W} 140`); el.style.height = '140px'; el.innerHTML = `<path d="${path(a, X, Y, S.set.look === 'ledger')}" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>`; return; }
  calc(); const nl = levels(); if (!st.w || JSON.stringify(nl) !== JSON.stringify(LV)) { LV = nl; const o = st.w; st.w = w0(); if (o) Object.assign(st.w, { price: o.price, n: o.n, cost: o.cost, when: o.when, sh: o.sh, tw: o.tw.filter(t => EV.some(e => e.key === t.key)) }); }
  const nv = $('#nav'); nv.hidden = false; nv.innerHTML = NAV.map(x => x ? `<button data-a="go" data-id="${x[0]}"${view === x[0] ? ' aria-current="page"' : ''}>${x[1]}</button>` : '<button id="add" data-a="say">Add</button>').join('');
  $('#view').innerHTML = notes() + { today: vToday, year: vYear, what: vWhat, money: vMoney, alerts: vAlerts }[view](); refresh(false); stick();
}
function refresh(j) { if (!S.acc.length) return; ({ today: syncToday, year: syncYear, what: showTool, money: () => ({ worth: syncWorth, month: syncMonth, check: () => { } })[st.mt](j), alerts: syncAlerts })[view](j); }
const same = () => { const y = scrollY, f = document.activeElement, k = f && f.dataset && f.dataset.a && [f.dataset.a, f.dataset.id]; render(); scrollTo(0, y); if (k) { const b = [...document.querySelectorAll(`[data-a="${k[0]}"]`)].find(x => x.dataset.id === k[1]); if (b) b.focus({ preventScroll: true }); } };


const top0 = () => scrollTo(0, 0);
const A = {
  close: tryClose,
  unbreak: () => { broken = null; render(); }, update: () => { had = true; if (waiting) waiting.postMessage('go'); },
  'wipe-demo': () => { if (confirm('Clear the sample figures?')) reset(); },
  wipe: () => { if (confirm('This deletes every account and entry on this phone. Only a backup can bring them back.') && confirm('Are you sure you want to delete everything?')) reset(); },
  install: () => open('Put it on your Home Screen', '<ol class="steps"><li>Open this page in Safari.</li><li>Tap Share, the square with an arrow. If you don’t see it, tap the three dots first.</li><li>Scroll down and choose Add to Home Screen. If you see Open as Web App leave it on.</li><li>Open it from the new icon and start typing your numbers there.</li></ol><p style="margin-top:16px">If you already typed numbers here, take a backup from Settings and restore it inside the icon.</p>'),
  begin() {
    open('Start', F('How much is in the bank now?', 'bank', { num: 1 }) + F('How much cash do you have?', 'cash', { num: 1 }) + F('Your monthly take-home salary', 'pay', { num: 1, hint: 'Leave it empty if your income varies' }) + F('Next payday', 'next', { date: 1, v: N.addMonths(T.slice(0, 8) + '01', 1) }) + F('How much do you spend a month on living?', 'living', { num: 1, hint: 'Food, transport and going out, without rent, bills and instalments' }) + send('Open the app'), f => {
      const b = money(f, 'bank', { opt: 1 }), c = money(f, 'cash', { opt: 1 }), p = money(f, 'pay', { opt: 1 }), n = p ? dateOf(f, 'next', { min: N.addDays(T, 1), why: 'Pick the next payday, from tomorrow on' }) : '', l = money(f, 'living', { opt: 1 });
      const bk = { id: id(), type: 'bank', name: 'Bank', open: b, od: T }, cs = { id: id(), type: 'cash', name: 'Cash', open: c, od: T };
      S = { ...N.blank(), set: { ...S.set, living: l, start: T, demo: false } }; S.acc = [bk, cs]; broken = null;
      if (p) S.rec.push({ id: id(), name: 'Salary', dir: 'in', amt: p, freq: 'm1', first: n, day: +n.slice(8), end: '', acc: bk.id, cat: 'Salary', pay: true });
      save(); close(); view = 'today'; render(); top0(); toast('Add your cards, instalments and bills from Money');
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
    });
  },
  why() {
    const q = N.safe(S, T);
    open('How it’s worked out', kv('In hand: bank, cash and wallets', sg(q.liq)) + q.items.map(e => kv(`${h(e.name)} <small class="s">${D(e.date)}</small>`, M(-e.amt))).join('') + (q.buffer ? kv('Reserve you don’t touch', M(-q.buffer)) : '') + (q.kept ? kv('Set aside for goals', M(-q.kept)) : '') + (q.hold ? kv('Held for the months ahead', M(-q.hold)) : '') + kv(q.wait ? 'Safe to spend until your salary arrives' : q.payday ? 'Safe to spend until ' + D(q.payday) : `Safe to spend for ${dg(30)} days`, sg(q.left), 1)
      + `<p class="sm" style="margin-top:12px">${q.latePay ? `Salary ${D(q.latePay.date)} hasn’t been confirmed yet, so it isn’t counted. ` : ''}Food and transport come out of this amount. Income that hasn’t arrived isn’t counted.</p>`);
  },
  'due-all': () => open('All dates', N.events(S, T, N.addMonths(T, 3)).map(evTap).join('') || none('Nothing scheduled.')),

  
  settle(key) {
    const e = N.events(S, T, N.addMonths(T, 13)).find(x => x.key === key); if (!e) return toast('That date is too far away, or it’s already recorded');
    const a = acc(e.acc), fx = e.k === 'rec' && a && !N.isEgp(a), src = acc(e.src);
    const list = fx ? [] : e.dir === 'in' || ['card', 'person'].includes(e.k) || e.k === 'gam' ? LQ : [...LQ, 'card'], d0 = e.date > T ? T : e.date, od = [a, src].filter(Boolean).reduce((m, x) => x.od > m ? x.od : m, d0);
    open(e.name, `<p style="margin-bottom:12px">${e.of ? `${e.k === 'gam' ? 'Payment' : 'Instalment'} ${dg(e.idx)} of ${dg(e.of)}. ` : ''}Due ${D(e.date, 1)}${e.date > T ? ', and you can record it if it happened early' : ''}.</p>` + F('Amount in ' + (fx ? a.unit : 'EGP'), 'amt', { num: 1, big: 1, v: e.raw, hint: e.k === 'card' ? 'You can pay part of it. The rest stays due.' : ['plan', 'gam'].includes(e.k) ? 'If you paid part of it, the rest stays due' : '' }) + F(e.dir === 'in' ? 'Into' : 'From', 'acc', { opts: accs(list, e.acc), v: e.acc }) + F('Date', 'date', { date: 1, v: od, max: T })
      + `<div class="btns"><button class="btn">${e.k === 'card' ? 'Record the payment' : e.onCard ? 'It went on the card' : didIt(e)}</button>${['rec', 'cert'].includes(e.k) ? '<button class="btn alt" value="skip">Not this time</button>' : ''}</div>`, (f, b) => {
      if (b === 'skip') { change(s => { s.skip[key] = 1; }, 'Skipped this time only'); return close(); }
      if (!f.acc) throw new Bad('acc', 'Add a bank account or cash first'); const v = money(f, 'amt'), ac = acc(f.acc);
      if (['plan', 'gam', 'gget', 'person', 'mat'].includes(e.k) && v > e.raw) throw new Bad('amt', `More than what’s due (${dg(plain(e.raw))}). Record the extra as a separate expense.`);
      const t = { id: id(), date: okDate(f, 'date', f.acc, src && src.id), acc: f.acc, amt: v, cat: '', note: '' }, X = (o, from, to, note) => Object.assign(o, { t: 'xfer', acc: from, to, note });
      if (e.k === 'rec') Object.assign(t, { t: e.dir === 'in' ? 'inc' : 'exp', cat: e.cat || 'Other', note: e.name, key }, N.isEgp(ac) ? {} : { rate: ac.price });
      if (e.k === 'cert') Object.assign(t, { t: 'inc', cat: e.cat, note: e.name, key });
      if (e.k === 'plan') Object.assign(t, { t: 'pay', src: e.src, key }); if (e.k === 'gam') Object.assign(t, { t: 'gpay', src: e.src, key }); if (e.k === 'gget') Object.assign(t, { t: 'gget', src: e.src, key });
      if (e.k === 'card') X(t, f.acc, e.src, 'Card payment'); if (e.k === 'mat') X(t, e.src, f.acc, e.name); if (e.k === 'person') e.dir === 'in' ? X(t, e.src, f.acc, 'Loan repayment') : X(t, f.acc, e.src, 'Loan repayment');
      change(s => { s.tx.push(t); }, 'Recorded'); close();
    });
  },

  
  tx(i) {
    const o = i ? S.tx.find(t => t.id === i) : null; if (o && !['exp', 'inc', 'xfer'].includes(o.t)) return fixed(o); if (!accs(PAY).length) return A['add-acc']();
    const last = [...S.tx].reverse().find(t => t.t === 'exp' && acc(t.acc) && !acc(t.acc).off), dir = o ? { exp: 'out', inc: 'in', xfer: 'x' }[o.t] : 'out', any = [...LQ, 'card', 'fx', 'gold', 'person'], a0 = o ? o.acc : last ? last.acc : accs(PAY)[0][0], b0 = o && o.to || (accs(any).find(x => x[0] !== a0) || [''])[0];
    lives.tx = v => { const a = acc(v.dir === 'x' ? v.from : v.acc), b = acc(v.to), w = sheet.querySelector('#f-amt2').closest('.f'); w.hidden = !(v.dir === 'x' && a && b && (!N.isEgp(a) || !N.isEgp(b))); if (!a) return ''; if (!w.hidden) { w.querySelector('span').textContent = `How much arrived in ${unit(b)}?`; return `Amount sent is in ${h(unit(a))}.`; } if (v.dir === 'x') return b && b.type === 'card' && a.type !== 'card' ? 'Paying the card isn’t spending. The purchase was counted when you made it.' : ''; return N.isEgp(a) ? '' : `Amount in ${h(a.unit)}. Saved price: ${dg(a.price)} EGP.`; };
    open(o ? 'Edit entry' : 'Record', (o ? '' : F('Type it like you’d say it', 'quick', { ph: 'lunch 120 card', len: 120 }) + '<p id="qk" class="sm" role="status"></p><div style="margin:0 0 12px"><button type="button" class="lnk" data-a="sms">Or paste a bank message</button></div>') + seg('dir', dir, [['out', 'Spent'], ['in', 'Income'], ['x', 'Transfer']]) + F('Amount', 'amt', { num: 1, big: 1, v: o ? o.amt : '' }) + F('Account', 'acc', { opts: accs(PAY, o && o.acc), v: a0, if: 'dir=out|in' }) + F('From', 'from', { opts: accs([...any, 'cert'], o && o.acc), v: a0, if: 'dir=x' }) + F('To', 'to', { opts: accs(any, o && o.to), v: b0, if: 'dir=x' }) + F('How much arrived?', 'amt2', { num: 1, v: o && o.amt2 != null ? o.amt2 : '' }) + '<p class="sm s" data-live="tx" style="margin:-4px 0 12px"></p>' + ck('ref', o && o.ref, 'It’s a refund for something I bought, take it off my spending', 'dir=in') + chips('out', o && (o.t === 'exp' || o.ref) ? o.cat : '', 'dir=out') + chips('in', o && o.t === 'inc' && !o.ref ? o.cat : '', 'dir=in') + F('Date', 'date', { date: 1, v: o ? o.date : T, max: T }) + F('Note', 'note', { v: o ? o.note : '', len: 120 }) + send(o ? 'Save changes' : 'Record', o && ['Delete entry', 'del-tx', o.id]), f => {
      const t = { id: o ? o.id : id(), amt: money(f, 'amt'), note: f.note.trim() }; if (o && o.key) t.key = o.key;
      if (f.dir === 'x') {
        if (!f.from || !f.to || f.from === f.to) throw new Bad('to', 'Pick two different accounts'); Object.assign(t, { t: 'xfer', acc: f.from, to: f.to, cat: '' });
        if (!N.isEgp(acc(f.from)) || !N.isEgp(acc(f.to))) t.amt2 = money(f, 'amt2'); t.date = okDate(f, 'date', f.from, f.to); if (o && o.t !== 'xfer') delete t.key;
      } else {
        if (!f.acc) throw new Bad('acc', 'Pick the account'); const a = acc(f.acc), ref = f.dir === 'in' && f.ref, d = f.dir; let c = catOf(f, ref ? 'out' : d);
        if (!c) throw new Bad(f['cat-' + (ref ? 'out' : d)] === '+' ? 'new-' + (ref ? 'out' : d) : 'cat-' + (ref ? 'out' : d), 'Pick a category');
        if (d === 'in' && a.type === 'card' && !ref) throw new Bad('acc', 'Money into a card is a refund or a payment. Tick refund, or record it as a transfer.');
        Object.assign(t, { t: d === 'in' ? 'inc' : 'exp', acc: f.acc, cat: c, date: okDate(f, 'date', f.acc) }); if (ref) t.ref = true; if (!N.isEgp(a)) t.rate = o && o.rate && o.acc === f.acc ? o.rate : a.price; if (o && o.t !== t.t) delete t.key;
      }
      change(s => { if (o) s.tx[s.tx.findIndex(x => x.id === o.id)] = t; else s.tx.push(t); }, o ? 'Changed' : 'Recorded'); close();
    });
    
    const sw = () => { const v = vals(), r = v.dir === 'in' && v.ref; sheet.querySelectorAll('[data-if]').forEach(e => { const c = e.dataset.if0 || (e.dataset.if0 = e.dataset.if); if (c === 'dir=out' && e.tagName === 'FIELDSET') e.dataset.if = r ? 'dir=in' : c; if (c === 'dir=in' && e.tagName === 'FIELDSET') e.dataset.if = r ? 'dir=none' : c; if (c.startsWith('cat-out')) e.dataset.if = r ? 'cat-out=+&dir=in' : c; if (c.startsWith('cat-in')) e.dataset.if = r ? 'dir=none' : c; }); sync(); };
    sheet.querySelector('form').addEventListener('change', sw); sw(); if (!o) sheet.querySelector('#f-quick').focus({ preventScroll: true });
  },
  'del-tx': i => { change(s => { s.tx = s.tx.filter(t => t.id !== i); }, 'Deleted'); close(); },
  sms() {
    open('Bank message', F('Paste the message', 'txt', { area: 1, hint: 'The amount and place are read on your phone. Check them before you save.' }) + send('Read it'), f => {
      const r = N.readSms(need(f, 'txt', 'Paste the message here')); if (!r.amt) throw new Bad('txt', 'No amount found in that message. Type it in yourself.');
      A.tx(); const q = n => sheet.querySelector(`[name="${n}"]`); sheet.querySelector(`[name=dir][value=${r.dir}]`).checked = true; q('amt').value = dg(plain(r.amt)); q('note').value = r.note.slice(0, 120);
      if (r.dm) { const y = r.dm.y || +T.slice(0, 4); let d = N.mk(y, r.dm.m, r.dm.d); if (!r.dm.y && N.isDate(d) && d > T) d = N.mk(y - 1, r.dm.m, r.dm.d); if (N.isDate(d) && d <= T) q('date').value = d; }
      const cat = CW.find(c => c[1].test(r.note)), cd = /credit card|visa credit|بطاقة ائتمان|الائتمانية|كريدت/i.test(f.txt) ? 'card' : /debit|account|حساب|بطاقة الخصم/i.test(f.txt) ? 'bank' : '', ac = cd && S.acc.find(a => a.type === cd && !a.off); if (ac) q('acc').value = ac.id; const ch = cat && r.dir === 'out' && [...sheet.querySelectorAll('[name=cat-out]')].find(x => x.value === cat[0]); if (ch) ch.checked = true;
      sheet.querySelector('form').dispatchEvent(new Event('change')); dirty = true; $('#qk').textContent = ac ? '' : 'Check the account below. The message didn’t say which one.';
    });
  },
  txs() {
    const L = S.tx.filter(t => N.ym(t.date) === month).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0), src = t => ([...S.plan, ...S.gam].find(x => x.id === t.src) || {}).name;
    open('Entries in ' + Dm(month), L.map(t => { const c = acc(t.acc), up = ['inc', 'gget', 'draw'].includes(t.t) || (t.t === 'adj' && t.amt > 0); return `<button type="button" class="row" data-a="tx" data-id="${t.id}"><span class="t">${h(t.note || src(t) || t.cat || E.TX[t.t])}<small>${D(t.date)}, ${E.TX[t.t]}, ${nameOf(t.acc)}${t.t === 'xfer' ? ' to ' + nameOf(t.to) : ''}</small></span><span class="v">${M(Math.abs(t.amt), up ? ' g' : '')}${N.isEgp(c) ? '' : `<small>${h(c.unit)}</small>`}</span></button>`; }).join('') || none('No entries this month.'));
  },

  
  acc(i) {
    const a = acc(i), b = N.balances(S)[i], eg = N.isEgp(a), sm = t => ` <small class="s">${t}</small>`; let o;
    if (a.type === 'card') { const c = N.cardState(S, a, T); o = kv('You owe now', M(c.owed)) + kv('Due on the statement' + (c.dueDate ? sm('by ' + D(c.dueDate)) : ''), M(c.stmtDue)) + kv('Minimum, roughly', M(c.min)) + kv('Not on a statement yet', M(c.unbilled)) + (c.onPlans ? kv('Instalments left on the card', M(c.onPlans)) : '') + kv('Limit', M(a.limit)) + kv('Available, roughly', sg(c.avail)) + kv('Next statement', D(c.nextClose)) + (c.credit ? kv('The card owes you', M(c.credit)) : ''); }
    else { o = kv('Balance', eg ? sg(b) : `${ltr(dg(plain(b)))} ${h(dg(a.unit))}`); if (!eg) o += kv('Price' + (a.pdate ? sm(D(a.pdate)) : ''), ltr(dg(a.price)) + ' EGP') + kv('Value', M(N.val(a, b))); if (a.type === 'cert') o += kv('Yearly return', pct(a.rate)) + (a.mat ? kv('Matures', D(a.mat, 1)) : ''); }
    if (a.rec) o += kv('Last checked', D(a.rec, 1));
    open(a.name, o + `<div class="btns">${a.type === 'person' ? (b ? btn('Record a repayment', 'repay', i) : '') : btn('Check the balance', 'recon', i)}${eg ? '' : btn('Update the price', 'price', i, 'alt')}${btn('Edit', 'edit-acc', i, 'alt')}</div>`);
  },
  recon(i) {
    const a = acc(i), card = a.type === 'card', b = N.balances(S)[i];
    lives.rc = v => { const x = N.toP(v.real); if (isNaN(x)) return ''; const d = (card || v.neg ? -x : x) - b; return d ? `<b class="r">Difference: ${ltr(dg(plain(Math.abs(d))))}, ${d < 0 ? (card ? 'you owe more' : 'less') : (card ? 'you owe less' : 'more')}.</b> Look for an entry you forgot first. If you can’t find it, accept, and the difference is recorded for you.` : '<b class="g">It matches</b>'; };
    open('Check ' + a.name, kv(card ? 'Owed here' : 'Balance here', `${ltr(dg(plain(card ? -b : b)))} ${h(unit(a))}`) + gap + F(card ? 'What does the bank app say you owe?' : 'What is the real balance?', 'real', { num: 1, big: 1 }) + (a.type === 'bank' ? ck('neg', b < 0, 'The balance is negative (overdraft)') : '') + '<p data-live="rc" style="margin-bottom:12px"></p>' + send('Accept this balance'), f => { const x = money(f, 'real', { zero: 1 }), d = (card || f.neg ? -x : x) - b; change(s => { acc(i).rec = T; if (d) s.tx.push({ id: id(), t: 'adj', date: T, acc: i, amt: d, cat: N.ADJ, note: 'Check of ' + a.name, ...(N.isEgp(a) ? {} : { rate: a.price }) }); }, d ? 'Balance corrected and the difference recorded' : 'It matches'); close(); });
  },
  price(i) { const a = acc(i); open('Price of ' + dg(a.unit), F('Price in EGP', 'price', { num: 1, raw: 1, big: 1, v: a.price }) + send('Save price'), f => { const p = N.parseNum(f.price); if (!(p > 0)) throw new Bad('price', 'Type a price above zero'); change(() => { acc(i).price = p; acc(i).pdate = T; }, 'Price updated'); close(); }); },
  repay(i) { const a = acc(i), b = N.balances(S)[i]; open(b > 0 ? 'They paid you back' : 'You paid them back', F('Amount', 'amt', { num: 1, big: 1, v: Math.abs(b) }) + F(b > 0 ? 'Into' : 'From', 'acc', { opts: accs(LQ), v: a.to }) + F('Date', 'date', { date: 1, v: T, max: T }) + send('Record'), f => { const v = money(f, 'amt'); if (v > Math.abs(b)) throw new Bad('amt', 'More than what’s left: ' + dg(plain(Math.abs(b)))); if (!f.acc) throw new Bad('acc', 'Add an account first'); const t = { id: id(), t: 'xfer', date: okDate(f, 'date', i, f.acc), amt: v, cat: '', note: 'Loan repayment', ...(b > 0 ? { acc: i, to: f.acc } : { acc: f.acc, to: i }) }; change(s => { s.tx.push(t); }, 'Repayment recorded'); close(); }); },
  'add-acc': () => open('Add an account', [['bank', 'Bank account', 'Current or savings'], ['cash', 'Cash', 'In your pocket or at home'], ['wallet', 'Mobile wallet', 'Vodafone Cash and similar'], ['card', 'Credit card', 'With a statement and a due date'], ['cert', 'Certificate or deposit', 'With a return and a maturity date'], ['gold', 'Gold', 'By the gram, with its price'], ['fx', 'Foreign currency', 'Dollars, riyals or other'], ['person', 'Loan between people', 'Someone owes you, or you owe them']].map(x => `<button type="button" class="row" data-a="new-acc" data-id="${x[0]}"><span class="t">${x[1]}<small>${x[2]}</small></span></button>`).join('')),
  'add-card': () => accForm('card'), 'new-acc': t => accForm(t), 'edit-acc': i => accForm(acc(i).type, acc(i)),
  'off-acc': i => { const a = acc(i); if (!a.off && N.balances(S)[i]) return toast('Bring its balance to zero first, so it isn’t counted while hidden'); if (!a.off && usedBy(i)) return toast('Some dates are linked to it. Move them to another account first.'); change(() => { acc(i).off = !acc(i).off; }, a.off ? 'Back on the list' : 'Hidden'); close(); },
  'del-acc': i => { if (S.tx.some(t => t.acc === i || t.to === i) || usedBy(i)) return toast('It has entries or dates, so it can’t be deleted. Bring it to zero and hide it.'); change(s => { s.acc = s.acc.filter(a => a.id !== i); }, 'Deleted'); close(); },

  
  'add-plan': () => planForm(), 'edit-plan': i => planForm(S.plan.find(p => p.id === i)),
  plan(i) {
    const p = S.plan.find(x => x.id === i), c = N.planState(S, p);
    open(p.name, `<p style="margin-bottom:8px">${!c.known ? 'Add the cash price under Edit to see what the instalments really cost.' : c.r ? `These instalments cost you ${M(c.cost)} above the cash price, a true ${pc(c.eff, 1)} a year.` : 'These instalments cost nothing extra over the cash price.'}</p>` + kv('Instalment', `${M(p.inst)}, ${FREQ[p.freq].toLowerCase()}`) + kv('Paid', `${dg(c.paidN)} of ${dg(p.n)}`) + kv('Left to pay', M(c.left)) + kv('Left without interest', M(c.liab)) + kv('Paid from', nameOf(p.acc)) + kv('Last instalment', D(c.rows[p.n - 1].date, 1))
      + `<details><summary>Instalment schedule</summary>${c.rows.map(w => kv(`${D(w.date, 1)}<small class="s" style="display:block">Principal ${M(w.pr)}, interest ${M(w.int)}</small>`, M(w.due) + `<small style="display:block" class="${w.left && !c.closed ? 's' : 'g'}">${c.closed || !w.left ? 'Paid' : w.got ? 'Left: ' + M(w.left) : 'Not yet'}</small>`)).join('')}</details><div class="btns">${c.closed ? '' : btn('Record the next one', 'settle', p.id + '#' + c.next.i) + btn('Settle early', 'early', i, 'alt')}${btn('Edit', 'edit-plan', i, 'alt')}${btn('Delete', 'del-plan', i, 'bad')}</div>`);
  },
  early(i) {
    const p = S.plan.find(x => x.id === i), c = N.planState(S, p); lives.er = v => { const x = N.toP(v.amt); return isNaN(x) ? '' : x <= c.left ? `You’d save ${M(c.left - x)} compared with paying every instalment.` : `That’s more than the instalments left, by ${M(x - c.left)}.`; };
    open('Settle early', kv('Instalments left', M(c.left)) + kv('Left without interest', M(c.liab)) + gap + F('How much to close it?', 'amt', { num: 1, big: 1, hint: 'Ask the bank or shop for the final amount with fees' }) + '<p data-live="er" style="margin-bottom:12px"></p>' + F('From', 'acc', { opts: accs(LQ), v: p.acc }) + F('Date', 'date', { date: 1, v: T, max: T }) + send('Close it'), f => { if (!f.acc) throw new Bad('acc', 'Add a bank account or cash first'); const t = { id: id(), t: 'settle', amt: money(f, 'amt'), acc: f.acc, date: okDate(f, 'date', f.acc), cat: '', note: '', src: i, key: i + '#s' }; change(s => { s.tx.push(t); }, 'Closed'); close(); });
  },
  'del-plan': i => delSrc('plan', i), 'del-gam': i => delSrc('gam', i),

  
  'add-gam': () => gamForm(), 'edit-gam': i => gamForm(S.gam.find(g => g.id === i)),
  gam(i) { const g = S.gam.find(x => x.id === i), c = N.gamState(g, N.links(S)); open(g.name, kv('Instalment', `${M(g.amt)}, ${FREQ[g.freq].toLowerCase()}`) + kv('You collect', M(c.pot)) + kv('Your turn', `${dg(g.turn)} of ${dg(g.n)}, ${D(c.getDate, 1)}`) + kv('You’ve paid', M(c.paid)) + kv('You’ve collected', M(c.got)) + kv(c.pos >= 0 ? 'They owe you' : 'You owe them', M(Math.abs(c.pos)), 1) + `<div class="btns">${c.next ? btn('Record the next payment', 'settle', i + '#' + c.next.i) : ''}${c.toGet ? btn('I collected it', 'settle', i + '#g', c.next ? 'alt' : '') : ''}${btn('Edit', 'edit-gam', i, 'alt')}${btn('Delete', 'del-gam', i, 'bad')}</div>`); },

  'add-rec': () => recForm(), rec: i => recForm(S.rec.find(r => r.id === i)), 'del-rec': i => { change(s => { s.rec = s.rec.filter(r => r.id !== i); }, 'Deleted. Entries already recorded from it stay.'); close(); },
  'add-goal': () => goalForm(), goal: i => goalForm(S.goal.find(g => g.id === i)), 'del-goal': i => { change(s => { s.goal = s.goal.filter(g => g.id !== i); }, 'Deleted'); close(); },
  budget() { const c = [...new Set([...Object.keys(S.bud), ...S.tx.filter(t => t.t === 'exp').map(t => t.cat), ...CATS.out])].filter(Boolean); open('Monthly budget', '<p class="s" style="margin-bottom:12px">Set a monthly limit only for what matters to you. Leave the rest empty.</p>' + c.map((x, i) => F(x, 'b' + i, { num: 1, v: S.bud[x] || '' })).join('') + send('Save budget'), f => { const b = {}; c.forEach((x, i) => { const v = money(f, 'b' + i, { opt: 1 }); if (v) b[x] = v; }); change(s => { s.bud = b; }, 'Budget saved'); close(); }); },

  
  afford() {
    const a0 = (accs(LQ)[0] || [''])[0];
    open('Can I afford it?', F('What are you buying?', 'name') + F('Cash price', 'price', { num: 1, big: 1 }) + seg('mode', 'cash', [['cash', 'Once'], ['inst', 'Instalments']]) + F('Down payment', 'down', { num: 1, if: 'mode=inst', hint: 'Leave it empty if there isn’t one' }) + `<div class="two" data-if="mode=inst">${F('Per month', 'inst', { num: 1 })}${F('Months', 'n', { num: 1, int: 1 })}</div>` + F('Admin fee', 'fee', { num: 1, if: 'mode=inst', hint: 'Paid once with the first instalment' }) + F('First instalment', 'first', { date: 1, v: N.addMonths(T, 1), if: 'mode=inst' }) + F('Pay from', 'acc', { opts: accs([...LQ, 'card']), v: a0 }) + F('When would you buy it?', 'date', { date: 1, v: T }) + send('Work it out'), f => {
      const q = { name: f.name.trim(), mode: f.mode, price: money(f, 'price') };
      if (q.mode === 'inst') { q.down = money(f, 'down', { opt: 1 }); if (q.down >= q.price) throw new Bad('down', 'The down payment has to be less than the price'); q.inst = money(f, 'inst'); q.n = whole(f, 'n', 1, 480); q.fee = money(f, 'fee', { opt: 1 }); if (q.inst * q.n + q.fee < q.price - q.down) throw new Bad('inst', 'The instalments add up to less than the cash price. Check the numbers.'); }
      q.acc = f.acc; if (!q.acc) throw new Bad('acc', 'Add an account first'); q.date = dateOf(f, 'date', { min: T }); if (q.date > N.addMonths(T, 11)) throw new Bad('date', 'Pick a date in the next 11 months');
      if (q.mode === 'inst') { q.first = dateOf(f, 'first', { min: q.date, why: 'The first instalment has to come after the purchase' }); q.downAcc = acc(q.acc).type === 'card' ? a0 || q.acc : q.acc; }
      verdict(q);
    });
  },

  
  backup() { give('Backup', 'millim-backup-' + T + '.json', 'application/json', new TextEncoder().encode(JSON.stringify(S)), 'Save it in Files or iCloud Drive. Anyone with this file can read your numbers.', () => { S.set.lastBackup = T; save(); render(); }); },
  restore() {
    open('Restore a backup', `<label class="f"><span>Backup file</span><input type="file" name="file" accept=".json,application/json"><small>The name starts with millim-backup or natiga-backup</small></label>${S.acc.length ? '<p class="r">It replaces everything here now.</p>' : ''}` + send('Restore'), () => {
      const f = sheet.querySelector('[name=file]').files[0]; if (!f) throw new Bad('file', 'Pick the file'); if (f.size > 2e7) throw new Bad('file', 'This file is too big to be a backup of this app');
      f.text().then(t => { let n; try { n = N.clean(JSON.parse(t)); } catch (e) { return toast(e instanceof SyntaxError ? 'This file isn’t a backup of this app' : e.message); } const old = S; S = n; if (!save()) { S = old; return; } broken = null; close(); view = 'today'; month = N.ym(T); render(); top0(); toast(`Restored ${cnt(n.acc.length, '1 account', '2 accounts', 'accounts', 'accounts')} and ${cnt(n.tx.length, '1 entry', '2 entries', 'Entries in', 'entries')}`, old.acc.length ? () => { S = old; save(); render(); } : null); }).catch(() => toast('That file couldn’t be read. Try again.'));
    });
  },

  
  async pdf() {
    open('PDF report', none('One moment...'));
    try { const [text, bold] = await Promise.all(['text', 'bold'].map(n => fetch(n + '.ttf').then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }))); if (sheet.open) give('PDF report', 'millim-' + T + '.pdf', 'application/pdf', E.pdf(S, T, month, { text, bold }, fmt), 'Your position, the next ' + dg(12) + ' months, and spending in ' + Dm(month) + '.'); }
    catch (e) { console.error(e); close(); toast('The report wasn’t made. Open the app once while online and try again.'); }
  },
  xlsx() { try { give('Excel file', 'millim-' + T + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', E.xlsx(S, T), `${dg(9)} sheets with live formulas. The last one checks the rest.`); } catch (e) { console.error(e); toast('The file wasn’t made. Try again.'); } },
  ics() { const c = E.ics(S, T, 6, fmt); if (!c.n) return toast('There are no dates to put in the calendar'); give('Calendar dates', 'millim-' + T + '.ics', 'text/calendar', new TextEncoder().encode(c.text), `${cnt(c.n, '1 date', '2 dates', 'dates', 'dates')} in ${dg(6)} months. Each one reminds you the day before at ${dg(9)} in the morning. Open the file with Calendar. If your dates changed, delete the old ones from Calendar first.`); }
};
function reset() { const k = keepLook(); S = N.blank(); Object.assign(S.set, k); const had1 = pushCfg(); if (had1 && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.pushManager.getSubscription()).then(x => x && x.unsubscribe()).catch(() => { }); try { for (const x of [KEY, PREV, 'natiga.bad', 'natiga.day', 'natiga.push', 'natiga.vapid']) localStorage.removeItem(x); } catch (e) { } save(); if (sheet.open) close(); view = 'today'; st.w = null; st.px = {}; render(); top0(); if (had1) toast('Phone alerts are off. Delete the ALERTS secret on GitHub too.'); }
const usedBy = i => [...S.rec, ...S.plan, ...S.gam].some(x => x.acc === i) || S.acc.some(a => a.to === i);
function fixed(o) { const src = [...S.plan, ...S.gam].find(x => x.id === o.src); open(E.TX[o.t], kv('Amount', M(o.amt)) + kv('Account', nameOf(o.acc)) + (src ? kv('Item', h(src.name)) : '') + kv('Date', D(o.date, 1)) + `<p class="sm s" style="margin-top:12px">If it’s wrong, delete it and record it again.</p><div class="btns">${btn('Delete entry', 'del-tx', o.id, 'bad')}</div>`); }
function verdict(q) {
  const r = N.afford(S, T, q), b = r.floor, c = r.calc, V = { yes: ['Yes, you can', 'g'], edge: ['Just barely', 'r'], no: ['No, you’d run short', 'r'], limit: ['The card limit isn’t enough', 'r'] }[r.verdict];
  const why = { no: () => r.wasBad ? 'You’re already heading for a shortage without it, and this makes it worse.' : `Your balance goes below zero on ${D(r.when, 1)}.`, edge: () => `You won’t run out, but you’d eat into your reserve or goals on ${D(r.when, 1)}.`, limit: () => `You need ${M(r.over)} more than the card has available.`, yes: () => `Your lowest balance stays ${b ? 'above your reserve and goals' : 'positive'} for all ${dg(12)} months.` }[r.verdict]();
  open(q.name || 'Can I afford it?', `<p class="verdict ${V[1]}">${V[0]}</p>${c && c.cost > 0 ? `<p><b>But you’ll pay ${M(c.cost)} more than the cash price.</b></p>` : ''}<p style="margin-bottom:12px">${why}</p>` + kv('Lowest balance without it', sg(r.before.min.bal)) + kv('Lowest balance with it', sg(r.after.min.bal)) + kv(`Balance after ${dg(12)} months if you buy it`, sg(r.after.months[11].close)) + (c ? kv('You pay in the end', M(c.total + q.down)) + kv('Extra over cash', M(c.cost)) + (c.r ? kv('True yearly rate', pc(c.eff, 1)) : '') : '') + (r.waitIn ? `<p class="sm" style="margin-top:12px">Not counting ${M(r.waitIn)} that was due and hasn’t been confirmed.</p>` : '') + (c && q.date > T ? '<p class="sm s" style="margin-top:12px">Add it from Money on the day you buy it.</p>' : '') + (c && q.n > 11 ? `<p class="sm s" style="margin-top:12px">This covers ${dg(12)} months. The instalments go on until ${D(c.rows[q.n - 1].date, 1)}.</p>` : '') + (S.set.living ? '' : '<p class="sm r" style="margin-top:12px">This leaves out living costs. Add them in Settings to make it more accurate.</p>') + `<div class="btns">${c && q.date === T ? '<button class="btn">Add it to my instalments</button>' : ''}${btn('Try something else', 'afford', 0, 'alt')}</div>`, () => { if (c && q.date === T) planForm(null, q); });
}
function give(title, name, type, bytes, note, done) {
  const file = new File([bytes], name, { type }), can = !!(navigator.canShare && navigator.canShare({ files: [file] })), url = URL.createObjectURL(file), only = can && installed && isIOS;
  open(title, `<p style="margin-bottom:6px">${h(note)}</p><p class="s sm">${ltr(h(name))}</p><div class="btns">${can ? '<button type="button" class="btn" id="g-share">Save or send</button>' : ''}${only ? '' : `<a class="btn${can ? ' alt' : ''}" id="g-dl" href="${url}" download="${h(name)}">Download</a>`}${done ? '<button type="button" class="btn alt" id="g-ok" hidden>I saved it</button>' : ''}</div>`);
  const sent = () => { if (!done) return; const x = $('#g-ok'); if (x) x.hidden = false; };
  if (!only) $('#g-dl').onclick = sent;
  if (can) $('#g-share').onclick = () => navigator.share({ files: [file] }).then(() => { done ? sent() : close(); }, e => { if (e.name !== 'AbortError') toast('Sharing didn’t work. Try again.'); });
  if (done) $('#g-ok').onclick = () => { done(); close(); toast('Good. You’ll get a reminder in two weeks.'); };
  setTimeout(() => URL.revokeObjectURL(url), 6e5);
}
function delSrc(k, i) {
  const n = S.tx.filter(t => t.src === i).length; if (!confirm(n ? `This also deletes ${cnt(n, '1 entry', '2 entries', 'Entries in', 'entries')} recorded on it, and those amounts go back to your accounts. If it simply finished, leave it.` : 'Delete it?')) return;
  change(s => { s[k] = s[k].filter(x => x.id !== i); s.tx = s.tx.filter(t => t.src !== i); }, 'Deleted'); close();
}


const goCash = () => { if (view !== 'money' || st.mt !== 'worth') { st.mt = 'worth'; A.go('money'); }; };
const TITLE = { bank: 'Bank account', cash: 'Cash', wallet: 'Mobile wallet', card: 'Credit card', fx: 'Foreign currency', gold: 'Gold', cert: 'Certificate', person: 'Loan between people' };
function accForm(type, a) {
  const n = !a; a = a || {}; const op = a.open || 0, P = type === 'person', used = !n && S.tx.some(t => t.acc === a.id || t.to === a.id);
  const extra = {
    card: () => F('How much of it is on the last statement and unpaid?', 'billed', { num: 1, v: a.billed || '', hint: 'The rest counts on the next statement' }) + F('Card limit', 'limit', { num: 1, v: a.limit || '' }) + `<div class="two">${F('Statement day', 'stmt', { num: 1, int: 1, raw: 1, v: a.stmt })}${F('Due day', 'due', { num: 1, int: 1, raw: 1, v: a.due })}</div>` + F('Minimum payment %', 'minPct', { num: 1, raw: 1, v: a.minPct || 5, hint: 'It’s on your card statement' }),
    fx: () => F('Currency', 'unit', { v: a.unit || 'USD', len: 12 }) + F('Its price in EGP', 'price', { num: 1, raw: 1, v: a.price, hint: 'You type it and update it whenever you like' }) + ck('liq', a.liq, 'Count it as money I can spend'),
    gold: () => F('Purity', 'unit', { opts: [24, 21, 18].map(x => ['g ' + x + 'k', x + ' karat']), v: a.unit || 'g 21k' }) + F('Price per gram if you sold it', 'price', { num: 1, raw: 1, v: a.price, hint: 'Without workmanship' }),
    cert: () => F('Yearly return %', 'rate', { num: 1, raw: 1, v: a.rate }) + F('Paid', 'freq', { opts: ['m1', 'm3', 'm6', 'y1'].map(k => [k, dg(FREQ[k])]), v: a.freq || 'm1' }) + F('Next return on', 'next', { date: 1, v: n || !a.next ? '' : nextOf(a) }) + F('Matures', 'mat', { date: 1, v: a.mat || '', hint: 'Optional' }) + F('Paid into', 'to', { opts: accs(LQ, a.to), v: a.to }),
    person: () => F('Repayment date', 'dueOn', { date: 1, v: a.dueOn || '', hint: 'Optional. Without it, it isn’t in the forecast.' }) + F('Repaid from or into', 'to', { opts: accs(LQ, a.to), v: a.to }) + (n ? ck('fresh', false, 'The money moved today, move it in this account') : ''), bank: () => ck('neg', op < 0, 'The balance is negative (overdraft)')
  }[type];
  const label = { bank: 'Balance', cash: 'Amount', wallet: 'Balance', card: 'How much do you owe now?', fx: 'How much do you have?', gold: 'How many grams?', cert: 'Certificate amount', person: 'Amount' }[type];
  open(n ? TITLE[type] : 'Edit ' + a.name, F(P ? 'Person’s name' : 'Name', 'name', { v: a.name, ph: { bank: 'Like: Salary account', card: 'Like: Gold card', cash: 'Like: Cash at home' }[type] }) + (P ? seg('side', op < 0 ? 'me' : 'him', [['him', 'They owe me'], ['me', 'I owe them']]) : '') + F(n ? label : 'Balance on ' + D(a.od, 1), 'open', { num: 1, big: n, v: n ? '' : Math.abs(op), hint: used ? 'This is the balance before any entries. If today’s balance is wrong, use "Check the balance".' : '' }) + (extra ? extra() : '') + send(n ? 'Add' : 'Save changes') + (n ? '' : `<div class="btns" style="margin-top:10px">${btn(a.off ? 'Put it back on the list' : 'Hide it', 'off-acc', a.id, 'alt')}${btn('Delete', 'del-acc', a.id, 'bad')}</div>`), f => {
    const o = { ...a, id: a.id || id(), type, name: need(f, 'name'), od: a.od || T }; let v = money(f, 'open', { opt: n && type !== 'person' && type !== 'cert', zero: !n });
    if (type === 'card' || (P && f.side === 'me') || (type === 'bank' && f.neg)) v = -v; o.open = v || 0;
    const rate = (k, lo, m) => { const x = N.parseNum(f[k]); if (!(x > lo) || (m && x > m)) throw new Bad(k, m ? `Type a percentage up to ${dg(m)}` : 'Type a price above zero'); return x; };
    if (type === 'card') { o.billed = money(f, 'billed', { opt: 1 }); if (o.billed > -o.open) throw new Bad('billed', 'More than the total you owe'); o.limit = money(f, 'limit'); o.stmt = whole(f, 'stmt', 1, 31); o.due = whole(f, 'due', 1, 31); o.minPct = rate('minPct', 0, 100); }
    if (type === 'fx' || type === 'gold') { o.unit = need(f, 'unit', 'Type the currency'); o.price = rate('price', 0); if (o.price !== a.price) o.pdate = T; if (type === 'fx') o.liq = !!f.liq; }
    let shift = false;
    if (type === 'cert') { o.rate = rate('rate', -1e-9, 100); o.freq = f.freq; const nx = dateOf(f, 'next', { opt: !o.rate }); if (n && nx && nx < N.addMonths(T, -2)) throw new Bad('next', 'Type the next return date'); o.mat = dateOf(f, 'mat', { opt: 1 }); if (o.mat && nx > o.mat && (n || nx !== nextOf(a) || o.mat !== a.mat)) throw new Bad('next', 'The next return is after maturity'); if (!f.to) throw new Bad('to', 'Add a bank account or cash first'); o.to = f.to; shift = !n && (nx !== (a.next ? nextOf(a) : '') || o.freq !== a.freq); if (n || shift) { o.next = nx; o.day = nx ? +nx.slice(8) : 1; } }
    if (P) { o.dueOn = dateOf(f, 'dueOn', { opt: 1 }); o.to = f.to || ''; if ((o.dueOn || f.fresh) && !o.to) throw new Bad('to', 'Add a bank account or cash first'); }
    let mv = null; if (P && f.fresh) { mv = { id: id(), t: 'xfer', date: T, amt: Math.abs(v), cat: '', note: 'Loan between people ' + o.name, ...(v > 0 ? { acc: f.to, to: o.id } : { acc: o.id, to: f.to }) }; o.open = 0; }
    
    change(s => { if (n) s.acc.push(o); else s.acc[s.acc.findIndex(x => x.id === a.id)] = o; if (mv) s.tx.push(mv); if (shift) { s.tx.forEach(t => { if (t.key && t.key.startsWith(a.id + '#') && !t.key.endsWith('#m')) delete t.key; }); for (const k in s.skip) if (k.startsWith(a.id + '#')) delete s.skip[k]; } }, n ? 'Added' : 'Changed'); close(); if (n) goCash();
  });
}

function nextOf(r) { const L = N.links(S), f = r.first || r.next; for (let i = 0; i < 3000; i++) { const k = r.id + '#' + i; if (!L[k] && !S.skip[k]) return N.step(f, i, r.freq, r.day); if (r.freq === 'once') break; } return f; }

function planForm(p, q) {
  const n = !p, c = p && N.planState(S, p); p = p || {}; const linked = !n && S.tx.some(t => t.src === p.id && t.t !== 'buy' && t.t !== 'draw'), v = q || p, fresh = !!q && q.date === T;
  lives.pl = f => { const i = N.toP(f.inst), k = N.parseNum(f.n), pr = N.toP(f.price), dn = f.kind === 'loan' ? 0 : N.toP(f.down) || 0, fe = N.toP(f.fee) || 0; if (!(i > 0) || !Number.isInteger(k) || k < 1 || k > 480) return ''; const tot = i * k + fe; let t = `Instalments total ${M(tot)}.`; if (pr > dn && tot >= pr - dn) { const r = N.planCalc({ price: pr, down: dn, fee: fe, inst: i, n: k, paid: 0, next: T, day: 1, freq: f.freq }); t += r.r ? ` Costs you ${M(r.cost)} extra, a true <b class="r">${pc(r.eff, 1)}</b> a year.` : ' Nothing extra over the cash price.'; } return t; };
  open(n ? 'Instalment plan or loan' : 'Edit ' + p.name, F('Name', 'name', { v: v.name, ph: 'Like: Fridge' }) + seg('kind', p.kind || 'buy', [['buy', 'Something I bought'], ['loan', 'Cash loan']]) + `<div class="two">${F('Instalment', 'inst', { num: 1, v: v.inst || '' })}${F('Number of instalments', 'n', { num: 1, int: 1, raw: 1, v: v.n })}</div>` + F('Paid', 'freq', { opts: ['m1', 'm2', 'm3', 'm6', 'y1'].map(k => [k, dg(FREQ[k])]), v: p.freq || 'm1' }) + (linked ? '' : F('How many are already paid?', 'paid', { num: 1, int: 1, raw: 1, v: p.paid || 0 })) + (linked && c.closed ? '' : F('Next instalment on', 'next', { date: 1, v: c && c.next ? c.next.date : q ? q.first : '' })) + F('Paid from', 'acc', { opts: accs([...LQ, 'card'], p.acc), v: v.acc, hint: 'If it’s on a credit card, pick the card and it joins the statement by itself' }) + F('Cash price or loan amount', 'price', { num: 1, v: v.price || '', hint: 'Optional, but without it you won’t see the true interest' }) + F('Down payment', 'down', { num: 1, v: v.down || '', if: 'kind=buy' }) + F('Admin fee', 'fee', { num: 1, v: v.fee || '', hint: 'Paid once with the first instalment' }) + '<p data-live="pl" style="margin-bottom:14px"></p>'
    + (n ? ck('fresh', fresh, 'Bought it or took the loan today? Record that too') + `<div data-if="fresh=true">${F('Account that paid the down payment or received the loan', 'cashacc', { opts: accs(LQ), v: q && q.downAcc })}${F('Purchase category', 'pcat', { opts: CATS.out.map(x => [x, x]), v: 'Home', if: 'kind=buy' })}</div>` : '') + send(n ? 'Add' : 'Save changes'), f => {
    const o = { id: p.id || id(), name: need(f, 'name'), kind: f.kind, inst: money(f, 'inst'), n: whole(f, 'n', 1, 480), freq: f.freq, acc: f.acc }; o.paid = linked ? p.paid : whole(f, 'paid', 0, o.n); const top = linked ? Math.max(p.paid, ...c.rows.filter(w => w.got > 0).map(w => w.i + 1)) : 0; if (o.n < top) throw new Bad('n', `Instalment number ${dg(top)} is recorded as paid`);
    const nx = f.next === undefined ? '' : dateOf(f, 'next', { opt: o.paid === o.n }); if (!o.acc) throw new Bad('acc', 'Add an account first'); o.price = money(f, 'price', { opt: 1 }); o.down = f.kind === 'loan' ? 0 : money(f, 'down', { opt: 1 }); o.fee = money(f, 'fee', { opt: 1 });
    if (o.price && o.down >= o.price) throw new Bad('down', 'The down payment has to be less than the price'); if (o.price && o.inst * o.n + o.fee < o.price - o.down) throw new Bad('inst', 'The instalments add up to less than the amount financed. Check the instalment and the number.'); if (f.fresh && o.paid) throw new Bad('paid', 'If it happened today, nothing is paid yet');
    if (!n && c.next && nx === c.next.date && o.freq === p.freq && o.paid === p.paid) { o.next = p.next; o.day = p.day; } else if (nx) { o.day = +nx.slice(8); o.next = linked && c.next ? N.step(nx, o.paid - c.next.i, o.freq, o.day) : nx; } else { o.next = p.next || T; o.day = p.day || +T.slice(8); }
    
    if (p.was) o.was = p.was; if (linked && c.next && o.inst !== p.inst) o.was = [...(p.was || []), [c.next.i, p.inst]].filter(w => w[0] > 0);
    const ex = []; if (f.fresh) { if (!f.cashacc) throw new Bad('cashacc', 'Add a bank account or cash first'); const b = { id: id(), date: T, acc: f.cashacc, note: o.name, src: o.id }; if (!o.price) o.price = o.inst * o.n + o.down; ex.push(o.kind === 'buy' ? { ...b, t: 'buy', amt: o.price, down: o.down, cat: f.pcat } : { ...b, t: 'draw', amt: o.price, cat: '' }); }
    change(s => { if (n) s.plan.push(o); else { s.plan[s.plan.findIndex(x => x.id === o.id)] = o; const t = s.tx.find(x => x.src === o.id && (x.t === 'buy' || x.t === 'draw')); if (t) { if (!o.price) o.price = t.amt; t.amt = o.price; if (t.t === 'buy') t.down = o.down; } } s.tx.push(...ex); }, n ? 'Added' : 'Changed'); close(); goCash();
  });
}
function gamForm(g) {
  const n = !g, c = g && N.gamState(g, N.links(S)); g = g || {}; const linked = !n && S.tx.some(t => t.src === g.id);
  lives.gm = f => { const a = N.toP(f.amt), k = N.parseNum(f.n), t = N.parseNum(f.turn), pd = linked ? (c.next ? c.next.i : 0) : N.parseNum(f.paid) || 0; return a > 0 && Number.isInteger(k) && k > 1 && k <= 200 ? `You’ll collect ${M(a * k)}${Number.isInteger(t) && t >= 1 && t <= k && N.isDate(f.next) ? ' on ' + D(N.gamDate({ next: f.next, day: +f.next.slice(8), freq: f.freq, paid: pd }, t - 1), 1) : ''}.` : ''; };
  open(n ? 'Savings circle' : 'Edit ' + g.name, F('Name', 'name', { v: g.name, ph: 'Like: Work circle' }) + F('How much each time?', 'amt', { num: 1, v: g.amt || '' }) + F('Paid', 'freq', { opts: ['m1', 'w2', 'w1'].map(k => [k, FREQ[k]]), v: g.freq || 'm1' }) + `<div class="two">${F('Number of turns', 'n', { num: 1, int: 1, raw: 1, v: g.n })}${F('Your turn', 'turn', { num: 1, int: 1, raw: 1, v: g.turn })}</div>` + (linked ? '' : F('How many times have you paid?', 'paid', { num: 1, int: 1, raw: 1, v: g.paid || 0 }) + ck('got', g.got, 'I already collected it')) + (c && !c.next ? '' : F('Next payment on', 'next', { date: 1, v: c ? c.next.date : '' })) + F('Account for paying and collecting', 'acc', { opts: accs(LQ, g.acc), v: g.acc }) + '<p data-live="gm" style="margin-bottom:12px"></p>' + send(n ? 'Add' : 'Save changes'), f => {
    const o = { id: g.id || id(), name: need(f, 'name'), amt: money(f, 'amt'), n: whole(f, 'n', 2, 200), turn: 0, freq: f.freq, acc: f.acc }; o.turn = whole(f, 'turn', 1, o.n); o.paid = linked ? g.paid : whole(f, 'paid', 0, o.n); o.got = linked ? g.got : !!f.got; if (linked && (o.amt !== g.amt || o.n !== g.n)) throw new Bad(o.amt !== g.amt ? 'amt' : 'n', 'This can’t change after payments are recorded. Delete the circle and add it again.');
    const nx = f.next === undefined ? '' : dateOf(f, 'next', { opt: o.paid === o.n && o.got }); if (!o.acc) throw new Bad('acc', 'Add an account first'); if (!n && c.next && nx === c.next.date && o.freq === g.freq && o.paid === g.paid) { o.next = g.next; o.day = g.day; } else if (nx) { o.day = +nx.slice(8); o.next = linked && c.next ? N.step(nx, o.paid - c.next.i, o.freq, o.day) : nx; } else { o.next = g.next || T; o.day = g.day || +T.slice(8); }
    change(s => { if (n) s.gam.push(o); else s.gam[s.gam.findIndex(x => x.id === o.id)] = o; }, n ? 'Added' : 'Changed'); close(); goCash();
  });
}
function recForm(r) {
  const n = !r; r = r || {}; const nx = n ? '' : nextOf(r);
  open(n ? 'Regular income or bill' : 'Edit ' + r.name, seg('dir', r.dir || 'out', [['out', 'You pay it'], ['in', 'You receive it']]) + F('Name', 'name', { v: r.name, ph: 'Like: Rent' }) + F('Amount', 'amt', { num: 1, v: r.amt || '', hint: 'If it changes, type the average and correct it when you confirm' }) + F('Repeats', 'freq', { opts: Object.entries(FREQ).map(([k, t]) => [k, dg(t)]), v: r.freq || 'm1' }) + F('Next date', 'first', { date: 1, v: nx }) + F('Stops on', 'end', { date: 1, v: r.end || '', hint: 'Optional' }) + F('Account', 'acc', { opts: accs(PAY, r.acc), v: r.acc }) + ck('pay', n ? !S.rec.some(x => x.pay) : r.pay, 'This is the main payday my month depends on', 'dir=in') + chips('out', r.dir !== 'in' ? r.cat : '', 'dir=out') + chips('in', r.dir === 'in' ? r.cat : '', 'dir=in') + send(n ? 'Add' : 'Save changes', n ? null : ['Delete', 'del-rec', r.id]), f => {
    const o = { id: r.id || id(), dir: f.dir, name: need(f, 'name'), amt: money(f, 'amt'), freq: f.freq, acc: f.acc, pay: f.dir === 'in' && !!f.pay }, d = dateOf(f, 'first'); if (n && d < N.addMonths(T, -2)) throw new Bad('first', 'Type the next date, not the first one ever');
    o.end = dateOf(f, 'end', { opt: 1 }); if (o.end && o.end < d) throw new Bad('end', 'It stops before the next date'); if (!o.acc) throw new Bad('acc', 'Add an account first'); if (o.dir === 'in' && acc(o.acc).type === 'card') throw new Bad('acc', 'Income goes into an account, not a card');
    o.cat = catOf(f, f.dir) || (f.dir === 'in' ? 'Other' : 'Bills'); const mv = n || d !== nx || f.freq !== r.freq; o.first = mv ? d : r.first; o.day = mv ? +d.slice(8) : r.day; if (mv && !n) o.id = id();
    change(s => { if (n) s.rec.push(o); else s.rec[s.rec.findIndex(x => x.id === r.id)] = o; }, n ? 'Added' : 'Changed'); close(); goCash();
  });
}
function goalForm(g) {
  const n = !g; g = g || {};
  open(n ? 'Goal' : g.name, F('Name', 'name', { v: g.name, ph: 'Like: Summer trip' }) + F('How much do you need?', 'target', { num: 1, v: g.target || '' }) + F('How much is set aside now?', 'saved', { num: 1, v: g.saved || '', hint: 'The money stays in your account, but it’s taken off what’s safe to spend' }) + F('When do you want it?', 'by', { date: 1, v: g.by || '', hint: 'Optional' }) + send(n ? 'Add' : 'Save', n ? null : ['Delete', 'del-goal', g.id]), f => { const o = { id: g.id || id(), name: need(f, 'name'), target: money(f, 'target'), saved: money(f, 'saved', { opt: 1 }), by: dateOf(f, 'by', { opt: 1 }) }; change(s => { if (n) s.goal.push(o); else s.goal[s.goal.findIndex(x => x.id === o.id)] = o; }, n ? 'Added' : 'Saved'); close(); goCash(); });
}


/* ---------- screen actions ---------- */
const keepLook = () => { const { look, font, nm, theme, al } = S.set; return { look, font, nm, theme, al }; };
Object.assign(A, {
  go: v => { view = v; st.day = 0; st.yd = 0; cur = null; render(); top0(); $('#view').focus({ preventScroll: true }); }, hide: () => { S.set.hide = !S.set.hide; save(); same(); },
  demo: () => { const k = keepLook(); S = N.demo(T); Object.assign(S.set, k, { demo: true }); save(); view = 'today'; cur = null; render(); top0(); },
  alerts: () => { st.ai = 0; A.go('alerts'); }, range: r => { st.range = +r; same(); }, now: () => { st.day = 0; syncToday(); },
  ev: k => { st.open = st.open === k ? '' : k; $('#evs').innerHTML = rows(soon(), 1); const b = [...document.querySelectorAll('[data-a=ev]')].find(x => x.dataset.id === k); if (b) b.focus({ preventScroll: true }); syncToday(true); },
  tweak: v => { const [m, k] = v.split('|'), e = EV.concat(N.events(S, T, N.addDays(T, 45))).find(x => x.key === k); if (!e) return; st.w = { ...w0(), tw: [{ key: k, src: e.src, late: m === 'late', name: e.name, date: e.date, raw: e.raw, dir: e.dir, acc: e.acc, cat: e.cat, pay: e.pay }] }; st.tool = 'sh'; A.go('what'); },
  tool: t => { st.tool = t; showTool(); }, 'w-n': n => { st.w.n = +n; showTool(); }, 'w-when': n => { st.w.when = +n; showTool(); }, 'w-sh': k => { const p = pays()[0]; if (k === 'late' && p) st.w.tw = st.w.tw.filter(t => t.key !== p.key); st.w.sh[k] = !st.w.sh[k]; showTool(); },
  'w-off': v => { const [a, k] = v.split(':'); if (a === 'buy') st.w.price = 0; if (a === 'lv') st.w.lv = LV.map(x => x[1]); if (a === 'sh') delete st.w.sh[k]; if (a === 'tw') st.w.tw.splice(+k, 1); showTool(); },
  'w-use': i => { const x = offers()[i]; if (!x || x.ex < 0) return; Object.assign(st.w, x.n === 1 ? { price: x.tot, n: 1, cost: 0 } : { price: st.of[0], n: x.n, cost: x.ex / st.of[0] * 100 }); syncWhat(); top0(); },
  mt: k => { st.mt = k; cur = null; render(); top0(); }, mm: k => { month = am(month, +k); same(); }, seg: k => { st.seg = k; syncWorth(true); },
  al: k => { S.set.al[k] = S.set.al[k] ? 0 : 1; save(); same(); }, an: k => { st.ai += +k; same(); }, ag: i => { st.ai = +i; render(); top0(); },
  kept: () => { const c = pushCfg(); localStorage.setItem('natiga.push', JSON.stringify({ ...c, on: T })); same(); }, afford2: () => { const w = st.w; A.afford(); if (!w.price) return; const q = n => sheet.querySelector(`[name="${n}"]`); q('price').value = plain(Math.round(w.price * 100)); if (w.n > 1) { sheet.querySelector('[name=mode][value=inst]').checked = true; q('inst').value = plain(Math.round(w.price * (1 + w.cost / 100) / w.n * 100)); q('n').value = w.n; } const d = buyDate(); q('date').value = d; q('first').value = N.addMonths(d, 1); sync(); },
  snooze: k => { const it = alerts().find(a => a.x && a.x.key === k); if (!it) return; S.set.sn[k] = Math.max(1, Math.min(30, N.diff(it.b0 || it.x.date, it.d) + 1)); save(); const i = alerts().findIndex(a => a.x && a.x.key === k); if (i >= 0) st.ai = i; same(); toast('Moved a day later'); },
  /* look */
  look() {
    const b = (a, l, v, f) => l.map(([k, t]) => `<button type="button" data-a="${a}" data-id="${k}" aria-pressed="${v === k}"${f && k ? ` style="font-family:'${t}'"` : ''}><b${f && k ? ` style="font-family:'${t}'"` : ''}>37,745</b>${t}</button>`).join('');
    open('Look', `${looks()}<h2>Font</h2><div class="pg t">${b('set-font', Object.entries(FO), S.set.font, 1)}</div><h2>Light or dark</h2><div class="chipr w">${[['auto', 'Same as phone'], ['light', 'Light'], ['dark', 'Dark']].map(([k, t]) => `<button type="button" class="chip" data-a="set-theme" data-id="${k}" aria-pressed="${S.set.theme === k}">${t}</button>`).join('')}</div><h2 style="margin-top:18px">Name</h2><div class="chipr w">${NM.map(n => `<button type="button" class="chip" data-a="set-nm" data-id="${n}" aria-pressed="${S.set.nm === n}">${n}</button>`).join('')}</div>${F('Or your own name', 'nm', { v: NM.includes(S.set.nm) ? '' : S.set.nm, len: 16 })}${isIOS && installed ? '<p class="sm" style="padding-bottom:12px">The icon and name on your Home Screen stay as they were on the day you added it.</p>' : ''}${send('Done')}`, f => { const n = f.nm.trim(); if (n && n !== S.set.nm) { S.set.nm = n; save(); } render(); close(); });
  },
  settings() {
    const m3x = [1, 2, 3].map(k => N.ym(N.addMonths(T.slice(0, 8) + '01', -k))), sp = m3x.map(m => S.tx.filter(t => t.t === 'exp' && !t.key && N.ym(t.date) === m).reduce((a, t) => a + (N.isEgp(acc(t.acc)) ? t.amt : Math.round(t.amt * (t.rate || 1))), 0)).filter(Boolean), av = sp.length ? Math.round(sp.reduce((a, b) => a + b, 0) / sp.length / 100) * 100 : 0;
    open('Settings', `<button type="button" class="row" data-a="look"><span class="t">Look, font and name<small>${LK[S.set.look]}, ${FO[S.set.font].toLowerCase() === 'as designed' ? 'as designed' : FO[S.set.font]}, ${nb(S.set.nm)}</small></span><span class="v lnk">Change</span></button><button type="button" class="row" data-a="alerts2"><span class="t">Alerts<small>What to tell you, and when</small></span><span class="v lnk">Open</span></button><button type="button" class="row" data-a="pin"><span class="t">PIN lock<small>${hasPin() ? 'On' : 'Off'}</small></span><span class="v lnk">${hasPin() ? 'Change' : 'Set'}</span></button><div style="height:16px"></div>`
      + F('Living costs a month', 'living', { num: 1, v: S.set.living || '', hint: 'Food, transport and going out, without bills and instalments.' + (av ? ` Your average ${sp.length === 1 ? 'in one recent month' : `over ${sp.length} recent months`}: ${M(av)}.` : '') }) + F('Reserve you don’t touch', 'buffer', { num: 1, v: S.set.buffer || '', hint: 'Taken off what’s safe to spend' }) + F('Your name on reports', 'name', { v: S.set.name, len: 30 }) + send('Save')
      + `<button type="button" class="row" data-a="share-app"><span class="t">Send the app to a friend<small>They get the link, not your numbers</small></span><span class="v lnk">Share</span></button><h2 style="margin:26px 0 4px">Your data</h2><p class="sm">Stored on this phone only. If you delete the icon or lose the phone, only a backup brings it back.${S.set.lastBackup ? ' Last backup ' + D(S.set.lastBackup, 1) + '.' : ' No backup yet.'}</p><div class="btns">${btn('Back up', 'backup', 0, 'alt')}${btn('Restore a backup', 'restore', 0, 'alt')}${(isIOS || droid) && !installed ? btn('Put it on my Home Screen', 'install', 0, 'alt') : ''}${btn('Delete everything', 'wipe', 0, 'bad')}</div>`, f => { const v = { living: money(f, 'living', { opt: 1 }), buffer: money(f, 'buffer', { opt: 1 }), name: f.name.trim() }; change(s => { Object.assign(s.set, v); }, 'Settings saved'); close(); });
  },
  alerts2: () => { close(); A.alerts(); }
});
const paint = (k, v, a) => { S.set[k] = v; save(); if (!S.acc.length) return same(); render(); document.querySelectorAll(`#sheet [data-a=${a}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === v)); document.querySelectorAll('#sheet [data-look]').forEach(b => { b.dataset.mode = mode(); }); };
A['set-look'] = v => paint('look', v, 'set-look'); A['set-font'] = v => paint('font', v, 'set-font'); A['set-theme'] = v => paint('theme', v, 'set-theme'); A['set-nm'] = v => { paint('nm', v, 'set-nm'); const i = $('#sheet [name=nm]'); if (i) i.value = ''; };

/* ---------- type it in your own words ---------- */
const W0 = l => new RegExp('(^|[^a-z])(' + l + ')', 'i'), CW = [['Going out', W0('lunch|dinner|breakfast|coffee|cafe|restaurant|cinema|drink|pizza|قهوة|غدا|عشا|فطار|مطعم|كافيه')], ['Groceries', W0('groc|supermarket|food|bread|milk|fruit|veg|carrefour|سوبر|خضار|أكل|اكل|عيش')], ['Transport', W0('uber|taxi|careem|metro|bus\\b|fuel|petrol|gas\\b|parking|train|أوبر|اوبر|تاكسي|مترو|بنزين|مواصلات')], ['Health', W0('pharmacy|doctor|medicine|dentist|gym|صيدلية|دكتور|دوا')], ['Clothes', W0('clothes|shoes|shirt|jacket|jeans|هدوم|جزمة')], ['Subscriptions', W0('netflix|spotify|subscription|icloud|اشتراك')], ['Bills', W0('internet|electricity|water|phone bill|bill\\b|recharge|كهربا|نت\\b|فاتورة|شحن')], ['Gifts', W0('gift|هدية')], ['Education', W0('course|book|exam|كورس|كتاب')], ['Housing', W0('rent\\b|إيجار|ايجار')]];
function quick(raw) {
  let t = String(raw).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/٫/g, '.').replace(/(\d)\s*[,٬،](?=\d{3}(?!\d))/g, '$1').replace(/(\d)[,،](?=\d{1,2}(?!\d))/g, '$1.'); const dm = t.match(/(^|\s)(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?(?!\d)/); if (dm) t = t.replace(dm[0], ' '); const ago = t.match(/(\d+)\s+days?\s+ago/i); if (ago) t = t.replace(ago[0], ' ');
  const v = Math.max(0, ...[...t.matchAll(/(\d+(?:\.\d+)?)\s*(k|m|egp|le|pounds?|جنيه|ج|ألف|الف)?(?![a-z\d\u0621-\u064a])/gi)].map(m => +m[1] * ({ k: 1e3, m: 1e6, 'ألف': 1e3, 'الف': 1e3 }[(m[2] || '').toLowerCase()] || 1))); if (!(v > 0 && v < 1e10)) return null;
  const low = t.toLowerCase(), words = low.match(/[a-z\u0621-\u064a]{3,}/g) || [], skip = new Set(['card', 'cash', 'bank', 'wallet', 'yesterday', 'today', 'got', 'paid', 'from', 'the', 'for', 'egp', 'امبارح', 'كاش', 'كارت']), w = words.filter(x => !skip.has(x)), ref = /refund|مرتجع/i.test(low), known = CW.find(c => c[1].test(low));
  const past = !ref && w.length ? [...S.tx].reverse().find(x => (x.t === 'exp' || x.t === 'inc') && x.note && w.some(q => x.note.toLowerCase().split(/\s+/).includes(q))) : null;
  const inc = !ref && !/(^|[^a-z])paid\b.*\bto\b/.test(low) && (/(^|[^a-z])(received|bonus|salary|income|paid me)\b/.test(low) || /مرتب|قبضت|مكافأة/.test(low) || (/(^|[^a-z])got\b/.test(low) && !known) || (past && past.t === 'inc' && !known && !past.key));
  const act = S.acc.filter(a => !a.off && PAY.includes(a.type)), byName = act.filter(a => a.name.toLowerCase().split(/\s+/).some(q => q.length > 2 && !['account', 'card'].includes(q) && low.split(/\s+/).includes(q)))[0], ty = /(^|[^a-z])(card|credit|visa)\b|كارت|كريدت|فيزا/.test(low) ? 'card' : /(^|[^a-z])wallet\b|محفظة/.test(low) ? 'wallet' : /(^|[^a-z])(bank|transfer)\b|بنك/.test(low) ? 'bank' : /(^|[^a-z])cash\b|كاش/.test(low) ? 'cash' : '';
  const a = byName || (ty && act.find(x => x.type === (inc && ty === 'card' ? 'bank' : ty))) || null, d = ago ? N.addDays(T, -Math.min(400, +ago[1])) : /(^|[^a-z])yesterday\b|امبارح/.test(low) ? N.addDays(T, -1) : dm ? (() => { const y = dm[4] ? (+dm[4] < 100 ? 2000 + +dm[4] : +dm[4]) : +T.slice(0, 4); let x = N.mk(y, +dm[3], +dm[2]); if (!dm[4] && N.isDate(x) && x > T) x = N.mk(y - 1, +dm[3], +dm[2]); return N.isDate(x) && x <= T ? x : T; })() : T;
  const cat = past && past.cat ? past.cat : inc ? (/bonus|مكافأة/.test(low) ? 'Bonus' : /salary|مرتب/.test(low) ? 'Salary' : 'Other') : known ? known[0] : '';
  const ev = N.events(S, T, N.addDays(T, 31)).find(e => e.k !== 'card' && w.some(q => e.name.toLowerCase().split(/\s+/).includes(q)) && !['circle', 'loan'].includes(e.name.toLowerCase()));
  const note = t.replace(/(\d+(?:\.\d+)?)\s*(k|m|egp|le|pounds?)?(?![a-z\d])/gi, ' ').replace(/(^|\s)(yesterday|today|cash|card|wallet|bank|امبارح|كاش|كارت)(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim();
  return { amt: Math.round(v * 100), dir: inc || ref ? 'in' : 'out', ref, acc: a && a.id, date: d, cat, note: note.slice(0, 120), ev };
}
function fillQuick(t) {
  const r = quick(t), f = sheet.querySelector('form'), q = n => f.querySelector(`[name="${n}"]`), o = $('#qk'); if (!r) { o.textContent = t.trim() ? 'Add an amount, like “coffee 60”.' : ''; return; }
  f.querySelector(`[name=dir][value=${r.dir}]`).checked = true; q('ref').checked = r.ref; q('amt').value = plain(r.amt); if (r.acc && [...q('acc').options].some(x => x.value === r.acc)) q('acc').value = r.acc; q('date').value = r.date; q('note').value = r.note;
  f.querySelectorAll('[name=cat-out],[name=cat-in]').forEach(x => { x.checked = false; }); const c = [...f.querySelectorAll(`[name=cat-${r.dir === 'in' && !r.ref ? 'in' : 'out'}]`)].find(x => x.value === r.cat); if (c) c.checked = true; f.dispatchEvent(new Event('change'));
  o.innerHTML = r.ev ? `Is this ${nb(r.ev.name.toLowerCase())}, due ${D(r.ev.date)}? <button type="button" class="lnk" data-a="settle" data-id="${h(r.ev.key)}">Yes, record that one</button>` : c ? '' : 'Pick a category below. Next time it’s remembered.';
}

/* ---------- PIN ---------- */
const PK = 'natiga.pin', hasPin = () => { try { return !!localStorage.getItem(PK); } catch (e) { return false; } };
const hash = async (p, s) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveBits']); return b64u(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb(s), iterations: 150000 }, k, 256)); };
let locked = false, tries = 0, left = 0; const gate = $('#gate');
function lock() {
  if (!hasPin() || locked) return; locked = true; dress(); let p = '';
  gate.innerHTML = `<div><h1>${nb(S.set.nm)}</h1><p id="gm" role="status">Type your PIN</p><p id="gd" aria-hidden="true"></p><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button type="button" data-k="${k}"${k === '⌫' ? ' aria-label="Delete"' : ''}>${k}</button>`).join('')}</div><button type="button" class="lnk" data-k="x">Forgot it?</button></div>`;
  const c = JSON.parse(localStorage.getItem(PK)), dots = () => { $('#gd').innerHTML = Array.from({ length: c.n }, (_, i) => `<i class="${i < p.length ? 'on' : ''}"></i>`).join(''); }; dots(); let busy = false; const tk = 'natiga.try'; try { const o = JSON.parse(localStorage.getItem(tk)); if (o) { tries = o.n; if (tries > 4 && Date.now() - o.t < 3e4) { busy = true; $('#gm').textContent = 'Too many tries. Wait 30 seconds.'; setTimeout(() => { busy = false; if (locked) $('#gm').textContent = 'Type your PIN'; }, 3e4 - (Date.now() - o.t)); } } } catch (e) { }
  const key = async k => { if (busy) return; if (k === 'x') { if (confirm('Without the PIN, the only way in is to delete everything on this phone and restore a backup. Do you have one, and do you want to delete?') && confirm('Delete everything on this phone now?')) { localStorage.removeItem(PK); reset(); open1(); } return; } if (k === '⌫') p = p.slice(0, -1); else if (p.length < c.n) p += k; dots(); if (p.length < c.n) return; busy = true;
    if (await hash(p, c.s) === c.h) { tries = 0; localStorage.removeItem(tk); open1(); } else { tries++; localStorage.setItem(tk, JSON.stringify({ n: tries, t: Date.now() })); p = ''; const w = tries > 4 ? 30 : 0; $('#gm').textContent = w ? 'Too many tries. Wait 30 seconds.' : 'That’s not it. Try again.'; dots(); if (w) await new Promise(r => setTimeout(r, w * 1000)); if (w && locked) $('#gm').textContent = 'Type your PIN'; } busy = false; };
  const open1 = () => { locked = false; gate.onclick = null; gate.onkeydown = null; gate.close(); };
  gate.onclick = e => { const b = e.target.closest('[data-k]'); if (b) key(b.dataset.k); }; gate.onkeydown = e => { if (/^\d$/.test(e.key)) key(e.key); if (e.key === 'Backspace') key('⌫'); };
  if (gate.open) gate.close(); gate.showModal();
}
gate.addEventListener('cancel', e => e.preventDefault()); gate.addEventListener('close', () => { if (locked) gate.showModal(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > 6e4) lock(); });
A.pin = () => open('PIN lock', `<p style="padding-bottom:12px">Asked when you open the app and after a minute away. It stops someone holding your phone from looking. It doesn’t encrypt the data, and if you forget it only a backup gets you back in.</p>` + F(hasPin() ? 'New PIN' : 'PIN', 'p1', { hint: '4 to 6 digits' }) + F('Again', 'p2') + send('Turn it on') + (hasPin() ? `<div class="btns">${btn('Turn it off', 'pin-off', 0, 'bad')}</div>` : ''), f => {
  const a = f.p1.trim(), s = b64u(crypto.getRandomValues(new Uint8Array(16))); if (!/^\d{4,6}$/.test(a)) throw new Bad('p1', 'Use 4 to 6 digits'); if (a !== f.p2.trim()) throw new Bad('p2', 'The two don’t match');
  hash(a, s).then(x => { localStorage.setItem(PK, JSON.stringify({ s, h: x, n: a.length })); close(); toast('PIN lock is on'); }, () => toast('That didn’t work on this browser'));
}) || document.querySelectorAll('#f-p1,#f-p2').forEach(x => { x.type = 'password'; x.inputMode = 'numeric'; x.maxLength = 6; });
A['pin-off'] = () => { localStorage.removeItem(PK); close(); toast('PIN lock is off'); };

/* ---------- alerts on the lock screen ---------- */
A.push = () => {
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, cfg = pushCfg();
  if (!can || (isIOS && !installed)) return open('Phone alerts', `<p>${isIOS && !installed ? 'On iPhone, alerts work only from the icon on your Home Screen. Put it there first, open it from the icon, then come back here.' : 'This browser can’t receive alerts. On iPhone you need iOS 16.4 or later.'}</p><div class="btns">${isIOS && !installed ? btn('Put it on my Home Screen', 'install') : ''}${btn('Put the dates in my calendar instead', 'ics', 0, 'alt')}</div>`);
  if (Notification.permission === 'denied') return open('Phone alerts', '<p>Alerts are blocked for this app. Turn them on in your phone’s Settings, under Notifications, then come back.</p>');
  open('Phone alerts', `<p>Your phone makes a code that holds the dates and wording of your alerts for a year${S.set.al.hide ? ', without amounts' : ', with amounts'}. You store it as a secret in your GitHub repository, and GitHub sends each morning’s alerts from there.</p><ol class="steps"><li>Tap the button below and allow notifications.</li><li>In your repository on GitHub, open Settings, then Secrets and variables, then Actions.</li><li>Choose New repository secret${cfg ? ', or edit the one you have' : ''}. Name it <b>ALERTS</b> and paste the code.</li><li>Open the Actions tab, pick Alerts, then Run workflow. A test alert should reach you within a minute or two.</li></ol><div class="btns"><button type="button" class="btn" id="pcode">${cfg ? 'Make a new code' : 'Allow and make the code'}</button></div><p id="pmsg" role="status" class="sm" style="padding-top:10px"></p>`);
  $('#pcode').onclick = async () => {
    const m = $('#pmsg'), b = $('#pcode'); b.disabled = true;
    try {
      if (await Notification.requestPermission() !== 'granted') { m.textContent = 'You didn’t allow notifications, so there is nothing to set up.'; b.disabled = false; return; }
      let v = null; try { v = JSON.parse(localStorage.getItem('natiga.vapid')); } catch (e) { }
      if (!v) { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); v = { p: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), d: (await crypto.subtle.exportKey('jwk', k.privateKey)).d }; localStorage.setItem('natiga.vapid', JSON.stringify(v)); }
      const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription(); if (s && !pushCfg()) { await s.unsubscribe(); s = null; } if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb(v.p) });
      const code = JSON.stringify({ v: 1, z: Intl.DateTimeFormat().resolvedOptions().timeZone, s: s.toJSON(), k: v, n: S.set.nm, t: pushItems() });
      localStorage.setItem('natiga.push', JSON.stringify({ at: T, sig: pushSig() }));
      const ta = document.createElement('textarea'); ta.readOnly = true; ta.value = code; ta.setAttribute('aria-label', 'Code'); ta.style.height = '90px'; const c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.textContent = 'Copy the code'; c.onclick = () => navigator.clipboard.writeText(code).then(() => { c.textContent = 'Copied'; }, () => { ta.select(); m.textContent = 'Select the text above and copy it.'; });
      const w = document.createElement('div'); w.className = 'f'; w.append(ta); b.parentNode.replaceWith(w, c); m.textContent = 'Treat it like a password. Paste it only into the GitHub secret, never into a file.';
    } catch (e) { console.error(e); m.textContent = 'That didn’t work. Check your connection and try again.'; b.disabled = false; }
  };
};
/* ---------- fingers, sliders and keys ---------- */
const setDay = i => { if (view === 'today') { const n = Math.max(0, Math.min(rng(), i)); if (n !== st.day) { st.day = n; syncToday(true); } } else { const n = Math.max(0, Math.min(FC.days.length - 1, i)); if (n !== st.yd) { st.yd = n; syncYear(true); } } };
const setF = (i, v) => { const m = LV[i][1] * 2; st.w.lv[i] = Math.max(0, Math.min(m, Math.round(v / 50) * 50)); fpos(i); syncWhat(); };
let drag = null, sx = 0, sy = 0, live = false;
const mv = e => { const r = drag.getBoundingClientRect(); if (drag.id === 'ch') setDay(Math.round((e.clientX - r.left) / r.width * rng())); else if (drag.id === 'grid') { const c = (r.width - 34) / 31, k = Math.max(0, Math.min(FC.months.length - 1, Math.floor((e.clientY - r.top) / (c * 1.55)))), [y, m] = N.parts(FC.months[k].m + '-01'), d = Math.max(1, Math.min(N.dim(y, m), Math.floor((e.clientX - r.left - 34) / c) + 1)); setDay(N.diff(T, N.mk(y, m, d))); } else setF(+drag.dataset.f, (1 - (e.clientY - r.top) / r.height) * LV[+drag.dataset.f][1] * 2); };
document.addEventListener('pointerdown', e => { const t = S.acc.length && e.target.closest('#ch,#grid,.tr'); if (!t) return; drag = t; sx = e.clientX; sy = e.clientY; live = !!t.dataset.f || e.pointerType === 'mouse'; if (live) { try { t.setPointerCapture(e.pointerId); } catch (x) { } mv(e); } });
document.addEventListener('pointermove', e => { if (!drag) return; if (!live) { const a = Math.abs(e.clientX - sx), b = Math.abs(e.clientY - sy); if (a < 8 || a < b) return; live = true; } mv(e); });
document.addEventListener('pointerup', e => { if (drag && !live && Math.hypot(e.clientX - sx, e.clientY - sy) < 8) mv(e); drag = null; }); document.addEventListener('pointercancel', () => { drag = null; });
document.addEventListener('keydown', e => { const t = e.target.closest && e.target.closest('#ch,#grid,.tr'); if (!t || !S.acc.length) return; const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7 }[e.key]; if (!k) return; e.preventDefault(); if (t.dataset.f) setF(+t.dataset.f, st.w.lv[t.dataset.f] + k * 50); else setDay((t.id === 'ch' ? st.day : st.yd) + (t.id === 'grid' && /^Arrow(Up|Down)$/.test(e.key) ? -k * 30 : k)); });
document.addEventListener('input', e => { const t = e.target, d = t.dataset; if (d.r === 'price' || d.r === 'cost') { st.w[d.r] = +t.value; syncWhat(); } if (d.r === 'extra') { st.extra = +t.value; syncDebt(); } if (d.r === 'days') { S.set.al.days = +t.value; syncAlerts(); } if (d.px) { +t.value === acc(d.px).price ? delete st.px[d.px] : st.px[d.px] = +t.value; syncWorth(true); } if (d.of) { const v = N.parseNum(t.value); st.of[d.of] = v > 0 ? v : 0; syncCmp(); } if (t.name === 'quick') fillQuick(t.value); if (t.id === 'pricet') { const v = N.parseNum(t.value); st.w.price = v > 0 && v < 1e9 ? v : 0; $('#price').value = st.w.price; syncWhat(); } if (t.id === 'price') $('#pricet').value = st.w.price ? st.w.price.toLocaleString('en-US') : ''; });
document.addEventListener('change', e => { if (e.target.dataset.r === 'days') { save(); st.ai = 0; same(); } });
addEventListener('scroll', stick, { passive: true }); let rw = innerWidth; addEventListener('resize', () => { if (rw !== innerWidth) { rw = innerWidth; if (!sheet.open) same(); } });

/* ---------- the website: shown at the same link until the app is installed ---------- */
const UA = navigator.userAgent, inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|Snapchat|TikTok|musical_ly|; wv\)/i.test(UA) || (/iPhone|iPad/.test(UA) && !/Safari\//.test(UA) && !installed), droid = /Android/i.test(UA), here = location.origin + location.pathname;
let stay = location.hash === '#app', ask = null, got = false;
const onSite = () => !installed && !stay && !S.acc.length && !broken;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (onSite() && !sheet.open) same(); });
addEventListener('appinstalled', () => { got = true; ask = null; if (sheet.open) close(); if (onSite()) same(); toast(droid || isIOS ? 'Installed. Open it from your Home Screen.' : 'Installed. Open it like any other app.'); });
const shareI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 6.5L12 2.8L16 6.5M7 10H5V21H19V10H17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>', plusI = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8V16M8 12H16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>', dotI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v.01M12 12v.01M12 19v.01" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
function howTo() {
  const li = a => `<ol class="how">${a.map(([i, t, u]) => `<li><i>${i}</i><span><b>${t}</b>${u ? `<small>${u}</small>` : ''}</span></li>`).join('')}</ol>`, me = `<img src="icon-${S.set.look}-180.png" alt="" width="40" height="40">`;
  if (inApp) return `<p>You opened this inside another app, and installing doesn’t work from there. Copy the link and open it in ${droid ? 'Chrome' : 'Safari'}.</p><p class="url">${h(here.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</p>${li([['1', 'Copy the link'], ['2', `Open ${droid ? 'Chrome' : 'Safari'} and paste it`], ['3', 'Tap Install app again']])}<div class="btns">${btn('Copy the link', 'copy-link')}</div>`;
  if (isIOS) return li([[shareI, 'Tap Share', /CriOS/.test(UA) ? 'In the address bar, at the top.' : 'In Safari’s bar. If you don’t see it, tap the three dots first.'], [plusI, 'Choose Add to Home Screen', 'Scroll down the list to find it, then tap Add.'], [me, `Open ${nb(S.set.nm)} from your Home Screen`, 'Type your numbers there, not in the browser.']]);
  if (droid) return li([[dotI, 'Open Chrome’s menu', 'The three dots at the top.'], [plusI, 'Choose Install app or Add to Home screen'], [me, `Open ${nb(S.set.nm)} from your Home Screen`]]);
  return `<p>Open this link on your phone, and get the app from there.</p><p class="url">${h(here.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</p><div class="btns">${btn('Copy the link', 'copy-link')}${btn('Use it in this browser', 'use-here', 0, 'alt')}</div>`;
}
function landing() {
  const L = S.set.look, get = c => `<button class="btn get ${c || ''}" data-a="get">${got ? 'Installed' : 'Install app'}</button>`, pic = (n, a) => `<div class="phone"><img src="pics/${n}.webp" alt="${a}" width="585" height="1200"></div>`;
  return `<div class="site"><div class="hero"><div class="in"><div class="say"><p class="brand"><img src="icon-${L}-180.png" alt="" width="44" height="44">${nb(S.set.nm)}</p><h1>Know what you can spend, any day of the year.</h1><p class="lead">Your salary, bills, cards and instalments in one place, worked out 12 months ahead.</p>${get()}<p class="fine">Free, for iPhone and Android. No account needed.</p></div>${pic('today-' + L, 'The Today screen with the amount that is safe to spend until payday')}</div></div>
  <div class="in band"><h2>Pick the look you like</h2><p>Five looks, five fonts, light and dark. Tap one and see it above.</p><div class="pills">${Object.entries(LK).map(([k, t]) => `<button data-look="${k}" data-mode="light" data-a="set-look" data-id="${k}" aria-pressed="${L === k}">${t}</button>`).join('')}</div></div>
  <div class="in band duo">${pic('say', 'The Add screen listing three entries from one Arabic sentence')}<div><h2>Say it once, in Arabic or English</h2><p>“Paid 120 for lunch by card, 50 coffee cash, and yesterday 85 for an Uber.” You get three entries to check, change if needed, and save together. A photo of a receipt or a bank message works too.</p></div></div>
  <div class="in band duo flip"><div><h2>See the tight days before they come</h2><p>Every day of the next year is on one screen. Slide your finger over it to see what you’d have in hand, and which day is your lowest.</p></div>${pic('year', 'The Year screen, one dot for each day')}</div>
  <div class="in band duo">${pic('what', 'The What if screen testing a purchase over 12 months')}<div><h2>Try it before you buy it</h2><p>Set a price and the number of months, and watch your year change. Add a late salary or higher rent on top. Compare two instalment offers and see the true yearly rate of each.</p></div></div>
  <div class="in band duo flip"><div><h2>Check it, then take it with you</h2><p>See where each month went, match your balances with the bank, and save a PDF or an Excel file with working formulas.</p></div>${pic('month', 'The Month screen with spending by category')}</div>
  <div class="hero" id="how"><div class="in slim"><h2>Get it on your phone</h2>${got ? `<p>It’s installed. Open it ${droid || isIOS ? 'from your Home Screen' : 'like any other app'}.</p>` : howTo()}</div></div>
  <div class="in band"><h2>Your numbers stay with you</h2><p>They’re stored on your phone, not on a server. Nobody running this page can see them. If you add things by voice, your phone’s own speech service turns the words into text. Take a backup now and then, because a lost phone can’t be recovered without one.</p><p class="fine">The figures in the pictures are samples.</p>${btn('Look around first, in this browser', 'use-here', 0, 'alt')}</div></div>`;
}
matchMedia('(display-mode: standalone)').addEventListener('change', e => { if (e.matches && !installed) { installed = true; if (!sheet.open) render(); } });
Object.assign(A, {
  install: async () => { if (ask) { const p = ask; ask = null; p.prompt(); await p.userChoice.catch(() => null); return; } open('Put it on your Home Screen', howTo() + (S.acc.length ? '<p style="margin-top:16px">If you already typed numbers here, back up from Settings and restore the backup inside the icon.</p>' : '')); },
  'use-here': () => { if (sheet.open) close(); stay = true; if (location.hash !== '#app') history.replaceState(null, '', '#app'); render(); top0(); },
  get: async () => { if (ask) { const p = ask; ask = null; p.prompt(); const r = await p.userChoice.catch(() => null); if (r && r.outcome === 'accepted') return; } if (got) return; open('Install ' + S.set.nm, howTo()); },
  'copy-link': () => navigator.clipboard.writeText(here).then(() => toast('Link copied'), () => toast('Copy the address from the bar at the top')),
  'share-app': () => navigator.share ? navigator.share({ title: S.set.nm, url: here }).catch(() => { }) : A['copy-link']()
});

/* ---------- say it, type it or show it: many entries at once ---------- */
const nrm = s => String(s).toLowerCase().replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0).replace(/[\u064b-\u065f\u0670\u0640\u200e\u200f]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ئ/g, 'ي').replace(/ڤ/g, 'ف').replace(/٫/g, '.').replace(/٬/g, ',');
const AW = (() => { const m = {}, a = (v, l) => l.split(' ').forEach(w => { m[nrm(w)] = v; });
  a(1, 'واحد واحدة one'); a(2, 'اتنين اثنين إتنين two'); a(3, 'تلاتة ثلاثة تلات ثلاث تلت three'); a(4, 'أربعة أربع four'); a(5, 'خمسة خمس five'); a(6, 'ستة ست six'); a(7, 'سبعة سبع seven'); a(8, 'تمنية تمانية ثمانية تمن تمان ثمان eight'); a(9, 'تسعة تسع nine'); a(10, 'عشرة عشر ten');
  a(11, 'حداشر eleven'); a(12, 'اتناشر twelve'); a(13, 'تلتاشر thirteen'); a(14, 'أربعتاشر fourteen'); a(15, 'خمستاشر fifteen'); a(16, 'ستاشر sixteen'); a(17, 'سبعتاشر seventeen'); a(18, 'تمنتاشر eighteen'); a(19, 'تسعتاشر nineteen');
  a(20, 'عشرين twenty'); a(30, 'تلاتين ثلاثين thirty'); a(40, 'أربعين forty'); a(50, 'خمسين fifty'); a(60, 'ستين sixty'); a(70, 'سبعين seventy'); a(80, 'تمانين ثمانين eighty'); a(90, 'تسعين ninety');
  a(100, 'مية ميت مئة مائة'); a(200, 'ميتين مئتين متين مائتين مئتان مائتان'); a(300, 'تلتمية ثلاثمية ثلاثمئة تلاتمية تلتميت تلاتميت'); a(400, 'ربعمية أربعمية اربعمئة ربعميت'); a(500, 'خمسمية خمسمئة خمسميت'); a(600, 'ستمية ستمئة ستميت'); a(700, 'سبعمية سبعمئة سبعميت'); a(800, 'تمنمية تمانمية ثمانمئة تمنميت'); a(900, 'تسعمية تسعمئة تسعميت'); a(2000, 'ألفين'); 'تلت اربع خمس ست سبع تمن تسع عشر'.split(' ').forEach((w, i) => a((i + 3) * 1e3, `${w}تلاف ${w}تالاف`)); a(2e6, 'مليونين'); return m; })();
const MUL = { hundred: 100, thousand: 1e3, grand: 1e3, million: 1e6 }; for (const w of ['ألف', 'آلاف', 'تلاف', 'الاف', 'ألاف']) MUL[nrm(w)] = 1e3; for (const w of ['مليون', 'ملايين']) MUL[nrm(w)] = 1e6;
const WATER = /^(ازازه|ازايز|زجاجه|كرتونه|فاتوره|كيس|شرب|شربت|جركن|علبه)$/;
/* number words become digits: "مية وخمسين" is 150, "ألف ونص" is 1500 */
function digits(t) {
  const T1 = String(t).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0).replace(/(\d)\s*[,،٬](?=\d{3}(?!\d))/g, '$1').replace(/([^\s\d.,٫٬\/:-])(?=\d)/g, '$1 ').replace(/([\u0660-\u0669]+)/g, m => nrm(m)).replace(/(\d)[٫,،](?=\d{1,2}(?!\d))/g, '$1.').split(/\s+/).filter(Boolean), out = [];
  const val = w => { const n = nrm(w).replace(/[،,.؛;:!؟?]+$/, ''); return { n, v: AW[n], m: MUL[n], d: /^\d+(\.\d+)?$/.test(n) ? +n : null, tail: (w.match(/[،,؛;.!؟?]+$/) || [''])[0] }; };
  for (let i = 0; i < T1.length;) {
    let w = T1[i], pre = '', x = val(w);
    if (x.v == null && !x.m && x.d == null) { const n = nrm(w); for (const p of ['وب', 'و', 'ب']) if (n.startsWith(p) && n.length > p.length + 1) { const y = val(w.slice(p.length)); if (y.v != null || y.m) { pre = p === 'وب' ? 'و ب ' : p + ' '; x = y; break; } } }
    const nx = T1[i + 1] ? val(T1[i + 1]) : {};
    if (x.v == null && !x.m && x.d == null && !(x.n === 'نص' || x.n === 'ربع')) { out.push(w); i++; continue; }
    if (x.v === 100 && /^(ميه|مايه)$/.test(x.n) && (/^(معدني|ساقع|سبيل|غازي)/.test(nx.n || '') || (out.length && WATER.test(nrm(out[out.length - 1]))) || nx.d != null || /^ب$/.test(nx.n || ''))) { out.push(w); i++; continue; }
    if (x.n === 'نص' || x.n === 'ربع') { if (nx.m) { out.push(pre + (x.n === 'نص' ? .5 : .25) * nx.m + nx.tail); i += 2; } else { out.push(w); i++; } continue; }
    let tot = 0, cur = x.m ? x.m : x.v != null ? x.v : x.d, last = cur, tail = x.tail, word = x.d == null, big = x.m && x.m >= 1000 ? x.m : 0, k = i + 1; if (big || cur >= 1000 && word) { tot = cur; big = big || 1000; cur = 0; }
    while (k < T1.length && !tail) {
      let u = T1[k], y = val(u), and = false; if (nrm(u) === 'و' || nrm(u) === 'and') { if (!T1[k + 1]) break; u = T1[k + 1]; y = val(u); and = true; } else if (nrm(u).startsWith('و') && y.v == null && !y.m && y.d == null) { const z = val(u.slice(1)); if (z.v != null || z.m || z.d != null || z.n === 'نص' || z.n === 'ربع') { y = z; and = true; } }
      const step = nrm(T1[k]) === 'و' || nrm(T1[k]) === 'and' ? 2 : 1, en = /[a-z]/.test(y.n || '');
      if (y.m && !and) { if (y.m === 100) cur = (cur || 1) * 100; else { tot += (cur || (tot ? 0 : 1)) * y.m; cur = 0; big = y.m; } last = y.m; word = true; }
      else if (and && (y.n === 'نص' || y.n === 'ربع')) { const f = y.n === 'نص' ? .5 : .25; if (big && !cur) tot += big * f; else if (cur === 100) cur += 100 * f; else if (word) cur += f; else break; tail = y.tail; k += step; break; }
      else if ((y.v != null || (y.d != null && word)) && (and || (en && word))) { const v = y.v != null ? y.v : y.d, room = !cur && big ? big : last < 10 && word && v >= 20 && v < 100 && !en ? 100 : last >= 100 ? last >= 1000 ? 1000 : 100 : last >= 20 && last < 100 && en ? 10 : 0; if (!room || v >= room || (y.d != null && !big)) break; cur += v; last = v >= 100 ? 100 : v < 10 && !en ? v : v; if (v < 10 && !en) last = v; word = true; }
      else break; tail = y.tail; k += step;
    }
    out.push(pre + Math.round((tot + cur) * 100) / 100 + tail); i = k;
  }
  return out.join(' ');
}
const ab = '(^|[^a-z\\u0621-\\u064a])', AR = (en, ar) => new RegExp(`${ab}((?:${en})|(?:و?(?:ال|لل|بال|ب|ل)?(?:${ar})))`, 'i');
const CW2 = [['Going out', AR('lunch|dinner|breakfast|coffee|cafe|restaurant|cinema|drink|pizza|burger|tea\\b|juice', 'قهو|غدا|اتغدي|عشا|اتعشي|فطار|فطرت|مطعم|كافيه|كشري|بيتزا|برجر|شاي|عصير|سينما|سندوتش|شاورما|خروج')], ['Groceries', AR('groc|supermarket|market|food|bread|milk|cheese|fruit|veg|chicken|meat|carrefour|water\\b', 'سوبر|ماركت|بقال|خضار|فاكه|اكل|عيش|لبن|جبن|لحم|فراخ|كارفور|بيض|ميه|مايه|طلبات')], ['Transport', AR('uber|taxi|cab\\b|careem|didi|metro|bus\\b|fuel|petrol|gas\\b|parking|train|swvl', 'اوبر|تاكسي|مترو|بنزين|مواصلات|ميكروباص|اتوبيس|جراج|ركنه|توكتوك|قطر|سويفل|ديدي')], ['Health', AR('pharmacy|doctor|medicine|dentist|gym|clinic|lab\\b', 'صيدلي|دكتور|دوا|علاج|تحاليل|كشف|جيم|اسنان')], ['Clothes', AR('clothes|shoes|shirt|jacket|jeans|trousers', 'هدوم|لبس|جزمه|قميص|جاكيت|بنطلون|تيشرت|كوتشي')], ['Subscriptions', AR('netflix|spotify|subscription|icloud|youtube|shahid', 'اشتراك|نتفليكس|شاهد')], ['Bills', AR('internet|electricity|phone bill|bill\\b|recharge|credit top', 'كهربا|نت(?![\\u0621-\\u064a])|انترنت|فاتور|شحن|رصيد|غاز|باقه')], ['Gifts', AR('gift', 'هديه|هدايا|عيديه')], ['Education', AR('course|book|exam|school|acca', 'كورس|كتاب|كتب|امتحان|مدرسه|درس')], ['Housing', AR('rent\\b', 'ايجار')], ['Home', AR('furniture|plumber|repair|cleaning', 'سباك|كهربايي|نجار|تصليح|صيانه|منظف|عفش|فرش')]];
const SY = { اهلي: 'nbe', فودافون: 'vodafone', فاليو: 'valu', انستاباي: 'instapay', انستا: 'instapay', اورنج: 'orange', اتصالات: 'etisalat', فوري: 'fawry', ايجار: 'rent', مرتب: 'salary', نت: 'internet', انترنت: 'internet', كهربا: 'electricity', كهرباء: 'electricity', جيم: 'gym', جمعيه: 'circle', تلاجه: 'fridge', موبايل: 'phone', تليفون: 'phone', غاز: 'gas', عربيه: 'car', شهاده: 'certificate' };
const toks = t => (nrm(t).match(/[a-z]{2,}|[\u0621-\u064a]{2,}/g) || []).flatMap(w => { const b = [w, w.replace(/^(وال|بال|لل|ال|و|ب|ل)(?=.{2,})/, '')]; return [...new Set(b.flatMap(x => [x, SY[x]]).filter(Boolean))]; });
const DULL = new Set(['card', 'loan', 'work', 'bill', 'account', 'to', 'on', 'return', 'matures', 'my', 'the', 'year', 'شغل', 'حساب', 'سلفه', 'from']);
const evOf = (t, v) => { const w = new Set(toks(t)), M = N.events(S, T, N.addDays(T, 31)).filter(e => e.k !== 'card' && e.k !== 'person' && toks(e.name).some(x => !DULL.has(x) && w.has(x))); return v ? M.sort((a, b) => Math.abs(a.raw - v) - Math.abs(b.raw - v))[0] : M[0]; };
/* which account does the text name? the longest name wins, then the kind of account */
function accIn(t) {
  t = nrm(t).replace(/كارت (?:ال)?(مترو|شحن|موبايل|نت|هديه)|(metro|gift|sim) card/g, ' '); const n = t, L = S.acc.filter(a => !a.off && [...PAY, 'person'].includes(a.type)), w = new Set(toks(t)), GEN = ['account', 'card', 'cash', 'bank', 'mobile', 'wallet', 'salary', 'loan', 'to', 'dollars', 'حساب', 'سلفه', 'كاش', 'بنك', 'مرتب', 'credit', 'فيزا', 'كارت', 'كريدت', 'محفظه', 'visa'];
  const k = AR('wallet|vodafone|instapay wallet', 'محفظ|فودافون').test(n) ? 'wallet' : AR('credit|visa|mastercard|card\\b', 'كارت|كريدت|فيزا|ماستر').test(n) ? 'card' : AR('bank|instapay|transfer\\b|debit', 'بنك|حساب|انستا|تحويل بنكي').test(n) ? 'bank' : AR('cash', 'كاش|نقدي').test(n) ? 'cash' : ''; const best = L.map(a => { const x = [...new Set(toks(a.name))].filter(q => q.length > 2 && !GEN.includes(q) && w.has(q)).length; return { a, v: x ? x + (a.type === k ? .5 : 0) + (a.type === 'card' && /(فيزا|كارت|كريدت|visa|card)/.test(n) ? .3 : 0) : 0 }; }).sort((p, q) => q.v - p.v)[0]; if (best && best.v) return best.a; accIn.asked = !!k;
  return k ? L.find(a => a.type === k) || null : null;
}
const WDN = [['sunday', 'الاحد|الحد'], ['monday', 'الاتنين|الاثنين'], ['tuesday', 'التلات|الثلاثاء'], ['wednesday', 'الاربع'], ['thursday', 'الخميس'], ['friday', 'الجمعه'], ['saturday', 'السبت']], MNA = ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو', 'يوليو', 'اغسطس', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'];
/* a date in the text, and the text without it */
function dateIn(t) {
  let n = nrm(t), m, d = null, cut = r => { const x = n.match(r); if (x) { t = cutAt(t, x.index, x[0].length); n = nrm(t); } return x; };
  const cutAt = (s, i, l) => s.length === n.length ? s.slice(0, i) + ' ' + s.slice(i + l) : nrm(s).slice(0, i) + ' ' + nrm(s).slice(i + l), ok = (y, mo, dd, had) => { let x = N.mk(y, mo, dd); if (!had && N.isDate(x) && x > T) x = N.mk(y - 1, mo, dd); return N.isDate(x) && x <= T ? x : null; }, y0 = +T.slice(0, 4);
  /* a four digit number after the month is a year only when there is another number left to be the amount */
  const many = (n.match(/\d+(?:[.,]\d+)*/g) || []).length > 2, yr = many ? '(?:\\s+(20\\d\\d))?(?!\\d)' : '', yr2 = many ? '(?:\\s*,?\\s+(20\\d\\d))?' : '';
  const last = '(?:\\s+(?:اللي\\s+)?فاتت?)';
  if ((m = cut(/(\d+)\s*days?\s+ago|و?من\s+(\d+)\s*(?:يوم|ايام)(?![\u0621-\u064a])/)) && +(m[1] || m[2]) < 4000) d = N.addDays(T, -(m[1] || m[2]));
  else if (cut(/و?من يومين(?![\u0621-\u064a])/)) d = N.addDays(T, -2); else if (cut(/و?من (?:اسبوعين)(?![\u0621-\u064a])|(?:2|two) weeks ago/)) d = N.addDays(T, -14); else if (cut(/و?من (?:اسبوع|جمعه)(?![\u0621-\u064a])|و?الاسبوع (?:اللي )?فات|(?:a|1|one) week ago|last week/)) d = N.addDays(T, -7); else if (cut(/و?من شهر(?![\u0621-\u064a])|و?الشهر (?:اللي )?فات|(?:a|1|one) month ago|last month/)) d = N.addMonths(T, -1);
  else if (cut(/و?اول امبارح|و?اول امس|day before yesterday/)) d = N.addDays(T, -2); else if (cut(/(^|\s)(yesterday|و?امبارح|و?امس|و?البارح)(?![a-z\u0621-\u064a])/)) d = N.addDays(T, -1); else if (cut(/(^|\s)(today|و?النهارده|و?انهارده|و?اليوم)(?![a-z\u0621-\u064a])/)) d = T;
  else if (m = cut(/(\d{4})-(\d{1,2})-(\d{1,2})/)) d = ok(+m[1], +m[2], +m[3], 1);
  else if (m = cut(/(?:^|\s)(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?(?!\d)/)) d = ok(m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : y0, +m[2], +m[1], m[3]);
  else if (m = cut(new RegExp(`(?:يوم\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|${MNA.join('|')})[a-z]*${yr}`))) { const i = MNA.indexOf(m[2]); d = ok(m[3] ? +m[3] : y0, (i < 0 ? 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2]) / 3 : i) + 1, +m[1], m[3]); }
  else if (m = cut(new RegExp('(?:^|\\s)(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?' + yr2 + '(?!\\d)'))) d = ok(m[3] ? +m[3] : y0, 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1]) / 3 + 1, +m[2], m[3]);
  else if ((m = cut(/(?:و?يوم|on the)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(?:في\s+)?(?:ال)?شهر(?:\s+ده)?)?(?![\d.]|\s*[\/-])/)) && +m[1] >= 1 && +m[1] <= 31) { const p0 = T.slice(0, 7) + '-' + String(m[1]).padStart(2, '0'); d = p0 <= T && N.isDate(p0) ? p0 : (q => { const a = q.slice(0, 7) + '-' + String(m[1]).padStart(2, '0'); return N.isDate(a) ? a : null; })(N.addMonths(T.slice(0, 7) + '-01', -1)); }
  else for (let i = 0; i < 7; i++) { const ar = i === 1 ? `و?يوم\\s+(?:${WDN[i][1]})(${last})?|و?(?:${WDN[i][1]})(${last})` : `و?(?:يوم\\s+)?(?:${WDN[i][1]})(${last})?`, x = cut(new RegExp(`(?:^|\\s)(?:(?:on\\s+)?(last\\s+)?${WDN[i][0]}|${ar})(?![a-z\\u0621-\\u064a])`)); if (x) { let k = x.slice(1).some(Boolean) ? 1 : 0; while (new Date(N.addDays(T, -k) + 'T12:00:00Z').getUTCDay() !== i) k++; d = N.addDays(T, -k); break; } }
  return { d, t };
}
const vr = (x, f) => new RegExp(x.replace(/ا/g, '[اأإآ]').replace(/ه/g, '[هة]').replace(/ي/g, '[يىئ]'), f || 'gi'), N1 = '(\\d+(?:\\.\\d+)?)(?!\\d)', END = '(?![a-z\\u0621-\\u064a\\d])', r2 = v => Math.round(v * 100) / 100;
/* what people say around the numbers: corrections, piastres, "each", discounts, totals */
const before = t => String(t).replace(/\b(\w+) point (\w+)\b/gi, (m, a, b) => { const x = AW[a.toLowerCase()] ?? +a, y = AW[b.toLowerCase()] ?? +b; return x >= 0 && y >= 0 && y < 100 ? x + '.' + y : m; }).replace(/\bhalf an? (million|thousand)\b/gi, (m, a) => a[0].toLowerCase() === 'm' ? '500000' : '500').replace(/\b(?:a|one) (thousand|million) and a half\b/gi, (m, a) => a[0].toLowerCase() === 'm' ? '1500000' : '1500').replace(vr('(^|\\s)نص\\s+جنيه' + END), '$1 0.5 جنيه').replace(vr('كل واحده?' + END), 'each');
function tidy(d, notes) {
  const R = (x, f) => { d = d.replace(vr(x), f); }, C = '(?:جنيه|egp|pounds?|le)', gap = '((?:[^\\d\\s،,]+\\s+){1,4}?)', out = (v, w) => { notes.push(`Left out ${v}, ${w}.`); };
  R('(\\d{1,2})\\s*\\/\\s*(\\d{1,2})(?!\\d)', '$1/$2');
  R('(^|\\s)لـ?\\s+(?=[a-z\\u0621-\\u064a])', '$1ل'); R(N1 + `(\\s*${C})\\s+ونص` + END, (m, a, c) => r2(+a + .5) + c); R('(^|\\s)جنيه\\s+ونص' + END, '$1 1.5 جنيه'); R(N1 + `\\s*${C}?\\s*و?\\s*` + N1 + '\\s*(?:قرش|قروش|piast\\w*)', (m, a, b) => +b < 100 ? r2(+a + b / 100) + ' جنيه' : m); R(N1 + '\\s*(?:قرش|قروش|piast\\w*)', (m, a) => r2(a / 100) + ' جنيه');
  R(N1 + '((?:[^\\d\\n])*?)[\\s،,]+(?:لا\\s+(?:قصدي|خليها|اقصد)|قصدي|اقصد|خليها|لا|i mean|sorry|no make it|make it)\\s+(?:ب\\s*)?' + N1, '$3$2');
  R('(?:بعد\\s+)?(?:خصم|discount|off)?\\s*\\d+(?:\\.\\d+)?\\s*%\\s*(?:خصم|off|discount)?', ' '); R('بعد\\s+خصم\\s+' + N1, ' '); R(N1 + '([^\\d\\n]{0,20}?)\\s(?:ناقص|minus|less|بخصم|خصم)\\s+(?:ب\\s*)?' + N1 + '(?:\\s*(?:خصم|discount|off))?', (m, a, b, c) => +c < +a ? r2(a - c) + b : m);
  R('(^|\\s)(\\d{1,3})\\s+' + gap + '(?:each|الواحده?)\\s+(?:ب\\s*)?' + N1, (m, s, q, w, p) => `${s}${w}ب ${r2(q * p)}`); R('(^|\\s)(\\d{1,3})\\s+' + gap + '(?:(?:ب|for|at)\\s*)?' + N1 + `\\s*${C}?\\s*(?:للواحده?|الواحده?|each|apiece)`, (m, s, q, w, p) => `${s}${w}ب ${r2(q * p)}`);
  R(N1 + `(\\s*${C})?\\s*(?:مرتين|twice)`, (m, a, c) => r2(a * 2) + (c || '')); R(N1 + `(\\s*${C})?\\s*(\\d{1,2})\\s*(?:مرات|times)`, (m, a, c, k) => r2(a * k) + (c || ''));
  R(`(^|\\s)(?:معايا|كان معايا|i had)\\s+${N1}(\\s*${C})?(?=[^\\n]*\\d)`, (m, s, a) => (out(a, 'what you had'), ' '));  R(N1 + `(\\s*${C})?([^\\d\\n]*?)\\s(?:منهم|منها|of which)\\s+(?=[^\\n]*\\d)`, (m, a) => (out(a, 'the total'), ' ')); 
  d = d.split('\n').map(l => { const m = l.match(vr(`(?:^|\\s)(?:كله|كلهم|الاجمالي|المجموع|يعني كله|in total|total|all together)\\s+(?:ب\\s*)?${N1}(\\s*${C})?\\s*$`, 'i')); if (m && /\d/.test(l.slice(0, m.index))) { out(m[1], 'the total'); return l.slice(0, m.index); } return l; }).join('\n');
  R('(^|\\s)\\d+\\s+(?:حاجات|معاملات|things)(?=\\s)', ' '); R('(^|\\s)(?:رقم|number)\\s+\\d{1,2}(?=\\s+[^\\d\\s])', '\n');
  R('(?:قسمناه|قسمناها|اتقسمت|split)\\s+(?:علي|by|between)\\s+\\d+(?:\\s+(?:افراد|people))?', ' '); return d;
}
const CUR = '(?:egp|l\\.?e\\.?|le|pounds?|جنيهات|جنيها|جنيه|ج\\.م|ج)', NUM = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(k|m)?(?![a-z\\d])(\\s*${CUR}(?![a-z\\u0621-\\u064a]))?`, 'gi');
const accWord = /(كاش|نقدي|كارت|فيزا|كريدت|البنك|المحفظه|(?:^|\s)(?:cash|card|visa|bank|wallet)(?:\s|$))/, PAYT = /^(?:\s*(?:و?(?:بال|ب|من ال|من )?(?:كاش|نقدي|كارت|فيزا|كريدت|فودافون كاش|انستاباي|بنك|محفظه)|(?:by|in|with|on|from)?\s*(?:the |my )?(?:cash|card|credit card|visa|bank|wallet))(?![a-z\u0621-\u064a]))+/;
/* money amounts only: "2 coffees 60" has one, "iphone 15 45000" has one */
function amounts(t) { const n = nrm(t), L = [...n.matchAll(NUM)].map(m => ({ v: +m[1] * ({ k: 1e3, m: 1e6 }[m[2]] || 1), i: m.index, l: m[0].length, c: !!m[3] })).filter(a => a.v > 0 && a.v < 1e10); if (L.length < 2) return L;
  return L.filter((a, k) => { const b = L[k + 1], gapN = b ? n.slice(a.i + a.l, b.i).trim() : null; if (a.c || !b) return true; if (gapN === '' ) return false; return !(a.v <= 12 && b.v > a.v && Number.isInteger(a.v) && !/[و,،]$/.test(gapN) && gapN.split(/\s+/).length <= 3 && !/(^|\s)(و|and)(\s|$)/.test(gapN)) && !(/(^|\s)(ب|for|at)$/.test(gapN) && (gapN.split(/\s+/).length > 1 || /[a-z\u0621-\u064a]\s*$/.test(n.slice(0, a.i))) && a.v <= 100 && gapN.split(/\s+/).length <= 5 && !/(^|\s)(ب|for)\s*$/.test(n.slice(0, a.i)) && !/(^|\s)(و|and)(\s|$)|[,،]/.test(gapN) && !accWord.test(gapN)); }).filter((a, k, z) => z.length < 2 || a.c || !(a.v <= 12 && k && /(^|\s)(ل|for|علي)\s*$/.test(n.slice(0, a.i)))); }
const PAIDW = /(^|[^a-z\u0621-\u064a])(paid|pay|settled|arrived|received|collected|و?(?:دفعت|سددت|وصل|نزل|قبضت|جالي|جه))(?![a-z\u0621-\u064a])/;
const bankMsg = t => /\*{2,}\s?\d{3,4}|ending (?:in |with )?\d{4}|(purchase|debited|credited|تم خصم|تم اضاف|تم إضاف|عمليه شراء)/i.test(nrm(t)) && N.readSms(t).amt;
function split(text, notes = []) {
  const out = [];
  for (const para of String(text).split(/\n+/)) { if (!para.trim()) continue; if (bankMsg(para)) { out.push({ t: para.trim(), msg: 1 }); continue; }
    const d = tidy(digits(before(para)), notes).replace(/(^|\s)(\d{1,2})\s*[).:-](?=\s+[^\d\s])/g, '\n').replace(/(^|\s)(?:اولا|أولا|ثانيا|ثالثا|رابعا|خامسا|firstly|secondly|thirdly)(?=\s)/gi, '\n').replace(/[.؛;!؟?](?=\s|$)/g, '\n').replace(/\s(?:وبعدين|بعدين|وبعد كده|بعد كده|وبعد كدا|بعد كدا|ثم|وكمان|كمان|then|also|after that)(?=\s)/gi, '\n'); for (const x of d.split('\n')) if (x.trim()) out.push({ t: x.trim() }); }
  const res = [];
  for (const o of out) { if (o.msg) { res.push(o); continue; }
    const p = o.t.split(/(\s*[,،]\s*|\s+and\s+|\s+و\s+|\s+و(?=(?!جب[هة]|جبات|رق|رد|قود|اتس|صل|ش(?![\u0621-\u064a])|حد|لاد|لد|الد|اي ف|كال|رش|زار|سط|راء|لا)[\u0621-\u064a\d]))/i); let b = '';
    for (let i = 0; i < p.length; i += 2) { const x = p[i], s = i ? p[i - 1] : '', full = y => amounts(dateIn(y).t).length > 0 || (PAIDW.test(nrm(y)) && evOf(y)); if (b && full(b) && (full(x) || (/\d\s*(?:جنيه|egp|pounds?)?\s*$/i.test(b) && p.slice(i + 2).some((y, k) => k % 2 === 0 && full(y))))) { res.push({ t: b, soft: 1 }); b = x; } else b += (b ? s : '') + x; } if (b.trim()) res.push({ t: b }); }
  return res.flatMap(o => { if (o.msg) return [o]; const { t } = dateIn(o.t), L = amounts(t); if (L.length < 2) return [o]; const n = nrm(t); if (n.length !== t.length) return [o]; const lead = n.slice(0, L[0].i).replace(/(^|\s)(paid|spent|bought|دفعت|صرفت|جبت|اشتريت|i|ب)(?=\s|$)/g, '').trim(), cuts = lead ? L.slice(0, -1).map(a => { const e = a.i + a.l, x = n.slice(e).match(PAYT); return e + (x ? x[0].length : 0); }) : L.slice(1).map(a => a.i), pre = o.t.slice(0, 0); let a = 0; return [...cuts, t.length].map(c => { const x = t.slice(a, c); a = c; return { t: pre + x.trim(), dd: dateIn(o.t).d }; }).filter(x => x.t); });
}
const DROP = new RegExp(`(^|\\s)(?:i|have|had|paid|pay|spent|bought|got|for|on|at|with|by|from|in|my|the|a|an|of|to|using|cash|card|credit|visa|bank|wallet|دفعت|صرفت|جبت|اشتريت|شريت|اخدت|حطيت|انا|على|علي|من|في|ب|عن|بـ|كاش|بالكارت|بالفيزا|بالكريدت|كارت|الكارت|فيزا|البنك|بنك|من البنك|المحفظه|كله|كلهم|حصل|حاجه|و|and)(?=\\s|$)`, 'gi');
function parseSay(text) {
  const items = [], miss = [], notes = [], used = new Set(), all = nrm(digits(text)), whole = /(كله|كلهم|كل ده|all of (?:it|them)|all (?:on|by|in|from))/.test(all) ? accIn((all.match(/(?:كله|كلهم|كل ده|all of (?:it|them)|all)(.*)$/) || ['', ''])[1]) : null; let day = null; const seen = {}, last = [...S.tx].reverse().find(t => t.t === 'exp' && acc(t.acc) && !acc(t.acc).off), A0 = (last ? acc(last.acc) : null) || acc((accs(PAY)[0] || [''])[0]), first = ty => S.acc.find(a => a.type === ty && !a.off);
  for (const s of split(text, notes)) {
    const id = s.t + '#' + (seen[s.t] = (seen[s.t] || 0) + 1);
    if (s.msg) { const r = N.readSms(s.t), n = nrm(s.t), a = AR('credit card|visa', 'بطاقه ايتمان|ايتمانيه|كريدت').test(n) ? first('card') : AR('debit|account', 'حساب|بطاقه الخصم').test(n) ? first('bank') : accIn(s.t); let d = T; if (r.dm) { const y = r.dm.y || +T.slice(0, 4); d = N.mk(y, r.dm.m, r.dm.d); if (!r.dm.y && N.isDate(d) && d > T) d = N.mk(y - 1, r.dm.m, r.dm.d); if (!N.isDate(d) || d > T) d = T; } const c = CW2.find(x => x[1].test(nrm(r.note))); items.push({ id, dir: r.dir, amt: r.amt, acc: (a || A0 || {}).id, date: d, cat: r.dir === 'in' ? 'Other' : c ? c[0] : 'Other', note: r.note, ask: !a ? 'acc' : r.dir === 'out' && !c ? 'cat' : '' }); continue; }
    const dt = dateIn(s.t); if (dt.d || s.dd) day = dt.d || s.dd; const t = dt.t, n = nrm(t), L = amounts(t), ev0 = evOf(t, L.length ? Math.round(Math.max(...L.map(a => a.v)) * 100) : 0), said = PAIDW.test(n); if (!L.length && !(ev0 && said)) { const w = n.replace(DROP, ' ').trim(); if (w && w.length > 1 && !(whole && /كله|كلهم|كل ده|^all/.test(n))) miss.push(s.t); continue; }
    const amt = L.length ? Math.round(Math.max(...L.map(a => a.v)) * 100) : ev0.raw, big = L.find(a => Math.round(a.v * 100) === amt), near1 = ev0 && (!L.length || Math.abs(ev0.raw - amt) <= ev0.raw * .3) && N.diff(T, ev0.date) <= 20 ? ev0 : null;
    const it = { id, amt, date: day || T, dir: 'out', cat: '', ask: '' }, ac = accIn(t), has = (en, ar) => AR(en, ar).test(n);
    let note = big && n.length === t.length ? (t.slice(0, big.i) + ' ' + t.slice(big.i + big.l)) : t; for (let k = 0; k < 3; k++) note = note.replace(/\s+/g, ' ').replace(DROP, ' ').replace(/\s*[،,]+\s*$/, ''); note = note.replace(new RegExp(`(^|\\s)${CUR}(?=\\s|$)`, 'gi'), ' ').replace(/\s+/g, ' ').trim().slice(0, 120); it.note = note;
    const own = [...n.matchAll(/(?:من|from)\s+(?:ال)?(\S+(?:\s+(?!لل|الي|to|ل)\S+)?)|(?:الي|to|لل|ل(?=\s*[a-z\u0621-\u064a]))\s*(?:ال)?(\S+(?:\s+(?!من|from)\S+)?)/g)], fr = own.map(m => m[1] && accIn(m[1])).find(Boolean), to = own.map(m => m[2] && accIn(m[2])).find(Boolean);
    const paidCard = has('paid (?:off )?(?:the |my )?(?:credit card|card|visa)|card (?:bill|payment)', '\\u0000') || !/كارت (?:ال)?(مترو|شحن|موبايل|هديه)/.test(n) && (/(سددت|سداد|سدد)\s+(?:\d+(?:\.\d+)?\s+)?(?:جنيه\s+)?(?:(?:من|في)\s+)?(?:(?:ال)?(?:مديونيه|فاتوره)\s+)?(?:ال|لل)?(كارت|كريدت|فيزا|بطاقه)/.test(n) || /(دفعت|حولت)\s+(?:\d+(?:\.\d+)?\s+)?(?:جنيه\s+)?(?:مديونيه\s+|فاتوره\s+|لل|ل|ال(?=كريدت|بطاقه))(?:ال)?(كارت|كريدت|فيزا|بطاقه)/.test(n) || /(كارت|كريدت|فيزا|بطاقه)\s+(?:اتسدد|اتدفع)/.test(n) || /\b(?:paid|pay|sent|transferred)\b.*\bto (?:the |my )?(?:credit card|card|visa)\b/.test(n)), wd1 = has('withdrew|withdraw|atm\\b', 'سحبت'), dep = has('deposit', 'اودعت|ايداع'), gotIn = has('gave me|sent me|won\\b|cashback', 'ادتني|اداني|ادوني|بعتلي|بعتولي|حولولي|حولتلي|اتحول|حولي(?![\\u0621-\\u064a])|نزلي|كاش باك|كسبت|اخدت سلفه|عيديه(?=.*\\sمن\\s)|جاتلي|جالي'), mvd = !gotIn && has('transfer|transferred|moved|put|topped up|sent', 'حولت|نقلت|حطيت|شحنت|بعت'), lent = has('lent', 'سلفت'), bor = has('borrowed', 'استلفت'), pers = S.acc.find(a => a.type === 'person' && !a.off && toks(a.name).some(x => !DULL.has(x) && x.length > 2 && new Set(toks(t)).has(x)));
    const X = (a, b) => { if (a && b && a.id !== b.id) { Object.assign(it, { dir: 'x', acc: a.id, to: b.id, cat: '' }); return true; } return false; };
    const own2 = (n.match(/(?:سددت|سداد|paid|pay|دفعت فاتوره)\s+(?:\d+(?:\.\d+)?\s+)?(?:جنيه\s+)?(?:to\s+)?((?!by|with|for|في|علي)\S+(?:\s+(?!من|from|by)\S+)?)/) || [])[1], cd = own2 && accIn(own2), cardTo = cd && cd.type === 'card' ? cd : paidCard ? (ac && ac.type === 'card' ? ac : first('card')) : null, dm = [...n.matchAll(/(?:^|\s)(?:علي|في|الي|into|to|on|لحساب|لل|ل(?=\s*[a-z\u0621-\u064a]))\s*(?:ال)?(?:my |the )?(\S+(?:\s+(?!من|from)\S+)?)/g)].map(m => accIn(m[1])).find(Boolean) || (/شحنت\s+(?:ال)?(محفظ|فودافون)/.test(n) ? first('wallet') : null), who = n.match(/\sل(?!ل|حساب|كاش|بنك|محفظ)([\u0621-\u064a]{2,}(?:\s+(?!من|علي|في|\d)\S+)?)/), other = !!who && !accIn(who[1]), dest = mvd && !other && dm && LQ.includes(dm.type) ? dm : null, src0 = dest && (fr && fr.id !== dest.id ? fr : dest.type === 'bank' ? first('cash') : first('bank') || first('cash'));
    const own1 = near1 && CW2.find(c => c[1].test(n) && !c[1].test(nrm(near1.name))), firm = near1 && !/(^|\s)(bought|got|اشتريت|شريت|جبت)(\s|$)/.test(n) && (/قسط|instal/.test(n) || !own1 && !(ac && ac.type !== 'person' && toks(ac.name).some(x => toks(near1.name + ' ' + (near1.also || '')).includes(x) && !DULL.has(x)))), done = near1 && firm && !used.has(near1.key) && (said || amt === near1.raw || /قسط|instal/.test(n)) ? (used.add(near1.key), Object.assign(it, { note0: it.note, ev: near1.key, dir: near1.dir, acc: (ac && ac.type !== 'person' ? ac : acc(near1.acc) || first('bank') || A0).id, cat: near1.cat || '', note: near1.name }), true) : cardTo ? X(fr && fr.type !== 'card' ? fr : first('bank') || first('cash'), cardTo) : wd1 ? X(fr || (ac && ac.type !== 'cash' ? ac : first('bank')), first('cash')) : dep ? X(first('cash'), to || (ac && ac.type !== 'cash' ? ac : first('bank'))) : mvd && fr && to && !other ? X(fr, to) : dest && X(src0, dest) ? (it.ask = fr ? '' : 'acc', true) : pers && has('paid me back|returned', 'رجعلي|رجعتلي|سددلي|رجع') ? X(pers, to || first('cash') || first('bank')) : (lent || bor) && pers ? (lent ? X(fr || first('cash') || first('bank'), pers) : X(pers, to || first('cash') || first('bank'))) : false;
    if (!done) {
      const tookFrom = (n.match(/(?:^|\s)و?ا?خدت\s+(?:\d+(?:\.\d+)?\s+)?(?:جنيه\s+)?من\s+(\S+)/) || [])[1], ref = (/رجعت/.test(n) && /و?ا?خدت\s+\d/.test(n)) || has('refund', 'مرتجع|استرداد|رجعولي|رجعلي|رجعتلي|استرديت'), known = CW2.find(c => c[1].test(n)), inc = !ref && (gotIn || (tookFrom && !accIn(tookFrom) && !/سوبر|محل|ماركت|صيدلي/.test(tookFrom)) || has('received|bonus|salary|income|paid me|earned|sold', 'مرتب|قبضت|مكافاه|جالي|استلمت|وصلني|دخلي|بعت(?!\\s+(?:\\d+\\s+)?ل)') || (has('got', '\\u0000') && !known) || bor) && !/paid\b.*\bto\b/.test(n);
      const w = toks(note).filter(x => x.length > 2), past = w.length ? [...S.tx].reverse().find(x => (inc ? x.t === 'inc' : x.t === 'exp') && x.note && x.cat && toks(x.note).some(q => w.includes(q) && q.length > 2)) : null;
      const card = ac && ac.type === 'card' && inc ? first('bank') : null; Object.assign(it, { dir: inc || ref ? 'in' : 'out', ref, acc: (card || whole || (ac && ac.type !== 'person' ? ac : null) || A0 || {}).id, cat: past ? past.cat : inc ? (has('bonus', 'مكافاه') ? 'Bonus' : has('salary', 'مرتب') ? 'Salary' : 'Other') : known ? known[0] : 'Other' }); accIn.asked = false; accIn(t); it.ask = !inc && !past && !known ? 'cat' : ''; if (!ac && !whole && accIn.asked) it.ask = (it.ask + ' acc').trim(); it.soft = !(ac || whole || card);
      if (lent || bor) it.warn = 'If this is a loan, add the person under Money, Accounts, then record it as a transfer.'; if (near1 && !used.has(near1.key)) it.maybe = near1.key; else if (near1) it.warn = `${near1.name} is already in this list. Remove one if it’s the same payment.`;
    }
    const fx = /(^|\s)(dollars?|usd|دولار|دولارات)(?=\s|$)/.test(n) ? ['USD', 'dollars'] : /(^|\s)(euros?|eur|يورو)(?=\s|$)/.test(n) ? ['EUR', 'euros'] : /(^|\s)(sar|riyals?|ريال)(?=\s|$)/.test(n) ? ['SAR', 'riyals'] : /(^|\s)(aed|dirhams?|درهم)(?=\s|$)/.test(n) ? ['AED', 'dirhams'] : /(^|\s)(gbp|sterling|استرليني)(?=\s|$)/.test(n) ? ['GBP', 'sterling'] : null;
    if (fx && it.dir !== 'x' && !it.ev) { const a = S.acc.find(x => x.type === 'fx' && !x.off && x.unit === fx[0]), named = ac && ac.type !== 'fx' && /(كاش|كارت|فيزا|بنك|card|visa|cash|bank)/.test(n); if (a && !named) { it.acc = a.id; it.soft = false; } else it.need = `This was said in ${fx[1]}. Type what it cost in pounds.`; it.note = it.note.replace(/(^|\s)(dollars?|usd|دولار|يورو|euros?|ريال|درهم)(?=\s|$)/gi, ' ').trim(); }
    items.push(it);
  }
  /* an account named once at the very end, like "… all by card", covers everything before it */
  const num = items.map(i => (i.note.match(/^(\d+)\s+\D/) || [])[1]); if (items.length > 1 && num.every((x, k) => +x === k + 1)) items.forEach(i => { i.note = i.note.replace(/^\d+\s+/, ''); });
  if (whole) items.forEach(i => { if (i.dir === 'out' && i.soft) { i.acc = whole.id; i.soft = false; } }); return { items, miss, notes };
}
/* ---------- text read from a picture ---------- */
function readDoc(raw) {
  const txt = String(raw).replace(/[|]/g, ' ').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ''), sms = bankMsg(txt.replace(/\n+/g, ' ')) && !/total|الاجمالي|الإجمالي|fare/i.test(txt) ? parseSay(txt.replace(/\s+/g, ' ')).items[0] : null, lines = nrm(txt).split('\n').map(l => l.replace(/(\d)\s*,\s*(?=\d{3}(?!\d))/g, '$1').trim()).filter(Boolean), num = l => [...l.matchAll(/\d+(?:\.\d{1,2})?/g)].map(m => +m[0]).filter(v => v > 0 && v < 1e8), pick1 = r => { for (let i = 0; i < lines.length; i++) if (r.test(lines[i]) && !/sub\s*-?total|vat|tax|ضريب|balance|رصيد|change|الباقي|cash|fee|رسوم/.test(lines[i])) { const v = num(lines[i].replace(/\d{1,2}[\/:-]\d{1,2}(?:[\/:-]\d{2,4})?/g, '')); if (v.length) return Math.max(...v); const w = lines[i + 1] && num(lines[i + 1]); if (w && w.length) return Math.max(...w); } return 0; };
  if (sms && sms.amt) return sms; let v = pick1(/grand\s*total|total\s*(?:due|amount)|amount\s*due|المطلوب|صافي/) || pick1(/total|t0tal|amount|الاجمالي|اجمالي|المبلغ|المجموع/); if (!v) { const c = lines.filter(l => !/balance|available|رصيد|متاح|fee|رسوم/.test(l)).flatMap(l => [...l.matchAll(/(?:egp|l\.?e\.?|جنيه)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:egp|l\.?e\b|جنيه)/g)].map(m => +(m[1] || m[2]))); v = c.length ? Math.max(...c) : Math.max(0, ...lines.flatMap(l => [...l.matchAll(/(^|[^\d\/:.-])(\d{1,6}\.\d{2})(?!\d)/g)].map(m => +m[2]))); }
  const all = lines.join('\n'), dt = dateIn(all.replace(/\n/g, ' ')).d, inc = /you received|received from|credited|استلمت|تم استلام|تحويل وارد/.test(all), to = txt.match(/(?:^|\n)[ \t]*(?:to|sent to|recipient|merchant|paid to|إلى|الى|المستفيد|التاجر|اسم المستلم)(?![a-z\u0621-\u064a])[ \t]*:?\s*([^\n]{3,40})/i), o = txt.split('\n').map(x => x.trim()).filter(x => (x.match(/[a-z\u0621-\u064a]/gi) || []).length > 3 && !/total|date|invoice|receipt|tax|tel|فاتوره|فاتورة|تاريخ|egp|successful/i.test(x)), note = (to ? to[1].trim() : o[0] || '').slice(0, 60), known = CW2.find(c => c[1].test(nrm(note))) || CW2.find(c => c[1].test(all)), first = ty => S.acc.find(a => a.type === ty && !a.off), a = /vodafone cash|فودافون كاش/.test(all) ? first('wallet') : /instapay|انستاباي|bank transfer|تحويل/.test(all) ? first('bank') : /visa|mastercard|credit/.test(all) ? first('card') || first('bank') : null, A0 = acc((accs(PAY)[0] || [''])[0]) || {};
  return { dir: inc ? 'in' : 'out', amt: Math.round(v * 100), acc: (a || first('cash') || A0).id, date: dt || T, cat: inc ? 'Other' : known ? known[0] : 'Other', note, ask: [!v && 'amt', !dt && 'date', dt && N.diff(dt, T) > 14 && 'old', !a && 'acc', !inc && !known && 'cat'].filter(Boolean).join(' ') };
}
/* ---------- the screen ---------- */
let sq = null, rec1 = null, lastRec = null; const SR = window.SpeechRecognition || window.webkitSpeechRecognition, lang = () => { try { return localStorage.getItem('natiga.lang') || 'ar-EG'; } catch (e) { return 'ar-EG'; } };
/* each entry keeps its identity while the text around it changes, so an edit never lands on another one */
const FIELDS = ['dir', 'amt', 'acc', 'to', 'date', 'cat', 'note', 'ev'];
function sayList() {
  const p = parseSay(sq.text), old = sq.was, now = p.items; let a = 0, b = 0; const key = i => i.id.replace(/#\d+$/, '');
  while (a < old.length && a < now.length && old[a].k === key(now[a])) a++; while (b < old.length - a && b < now.length - a && old[old.length - 1 - b].k === key(now[now.length - 1 - b])) b++;
  const same = old.length === now.length;
  now.forEach((i, x) => { const o = x < a ? old[x] : x >= now.length - b ? old[old.length - (now.length - x)] : same ? old[x] : null, k = key(i); i.id = o ? o.id : 'e' + (++sq.pn);
    if (o && o.k !== k && sq.over[i.id]) for (const f of FIELDS) if ((i[f] || '') !== (o.i[f] || '')) delete sq.over[i.id][f]; i.k = k; });
  sq.was = now.map(i => ({ id: i.id, k: i.k, i: { ...i } })); const live = new Set([...now, ...sq.docs].map(i => i.id)); for (const id of [...sq.gone]) if (!live.has(id)) sq.gone.delete(id); for (const id of Object.keys(sq.over)) if (!live.has(id)) delete sq.over[id];
  return { L: [...sq.docs, ...now].filter(i => !sq.gone.has(i.id)).map(i => ({ ...i, ...(sq.over[i.id] || {}) })), miss: p.miss, notes: p.notes };
}
const evBy = k => N.events(S, T, N.addDays(T, 60)).find(e => e.key === k), dupe = i => S.tx.some(t => t.amt === i.amt && t.date === i.date && t.acc === i.acc && !i.ev && (t.t === { out: 'exp', in: 'inc', x: 'xfer' }[i.dir]));
const line1 = i => { const a = acc(i.acc), b = i.to && acc(i.to), u = a && !N.isEgp(a) ? ' ' + h(a.unit) : ''; return `<b dir="ltr">${i.amt ? (i.dir === 'in' ? '+' : i.dir === 'out' ? '−' : '') + plain(i.amt) + u : 'How much?'} <bdi>${h(i.note || i.cat || (i.dir === 'x' ? 'Transfer' : ''))}</bdi></b><small>${i.dir === 'x' ? `${nb(a ? a.name : '?')} to ${nb(b ? b.name : '?')}` : `${i.ev ? 'marks it done' : nb(i.cat || 'No category')}, ${nb(a ? a.name : '?')}`}, ${i.date === T ? 'today' : i.date === N.addDays(T, -1) ? 'yesterday' : D(i.date)}</small>`; };
const ASK = { amt: 'I couldn’t read the amount. Type it.', hard: 'The amount was hard to read. Compare it with the picture.', old: 'Check the date against the picture.', date: 'No date found, so I used today.', acc: 'Check the account, it wasn’t mentioned.', cat: 'I wasn’t sure of the category.' };
const askT = i => i.err || [i.need, ...String(i.ask || '').split(' ').map(k => ASK[k]), dupe(i) && 'Looks like one you already recorded.', i.warn].filter(Boolean).join(' ');
function editor(i) {
  const sel = (k, o, v) => `<select data-s="${k}">${o.map(([a, b]) => `<option value="${h(a)}"${String(v) === String(a) ? ' selected' : ''}>${h(b)}</option>`).join('')}</select>`, f = (l, c) => `<label class="f"><span>${l}</span>${c}</label>`, any = accs([...PAY, 'gold', 'person'], i.acc), cs = [...new Set([...S.tx.filter(t => t.cat && t.t === (i.dir === 'in' && !i.ref ? 'inc' : 'exp')).map(t => t.cat), ...CATS[i.dir === 'in' && !i.ref ? 'in' : 'out'], i.cat].filter(c => c && c !== N.FIN))];
  return `<div class="ed" data-id="${h(i.id)}">${i.pic ? `<img class="pv" src="${i.pic}" alt="The picture you added">` : ''}${i.ev ? '' : f('What is it?', sel('dir', [['out', 'Spent'], ['in', 'Income'], ['x', 'Transfer']], i.dir))}<div class="two">${f('Amount', `<input data-s="amt" inputmode="decimal" autocomplete="off" value="${i.amt ? plain(i.amt) : ''}">`)}${f('Date', `<input type="date" data-s="date" max="${T}" value="${i.date}">`)}</div>${f(i.dir === 'x' ? 'From' : 'Account', sel('acc', i.dir === 'x' ? any : i.ev ? accs(PAY).filter(a => N.isEgp(acc(a[0]))) : accs(PAY, i.acc), i.acc))}${i.dir === 'x' ? f('To', sel('to', any, i.to)) : i.ev ? '' : f('Category', sel('cat', cs.map(c => [c, c]), i.cat))}${i.ev ? '' : f('Note', `<input data-s="note" autocomplete="off" maxlength="120" value="${h(i.note)}">`)}</div>`;
}
const typing = () => { const a = document.activeElement; return a && a.matches && a.matches('#sayl .ed input'); };
function drawSay(all) {
  const b = $('#sayl'); if (!b || !sq) return; const { L, miss, notes } = sayList(), ids = L.map(i => i.id).join(); sq.now = L;
  const btn = $('#says'), n = L.length, word = sq.busy ? 'Reading the picture...' : n > 1 ? `Save ${n} entries` : 'Save'; btn.disabled = !n || sq.busy > 0; if (btn.textContent !== word) btn.textContent = word; $('#sayh').hidden = !!(n || miss.length || sq.busy);
  const say = n ? `${n} ${n === 1 ? 'entry' : 'entries'} understood` : ''; if ($('#sayn').textContent !== say) $('#sayn').textContent = say;
  /* while a field is being typed in, only the summaries change, so the keyboard and the tap that follows survive */
  if (!all) { sq.stale = sq.stale || ids !== sq.ids; for (const i of L) { const x = [...b.children].find(q => q.dataset.id === i.id); if (!x) continue; const w = askT(i), p = x.querySelector('.q1'), sp = x.querySelector('.ib span'); sp.innerHTML = line1(i); p.textContent = w; p.hidden = !w; x.classList.toggle('w', !!w); } if (typing()) return; if (!sq.stale && sq.ids === ids && all === 0) return; }
  sq.stale = false; sq.ids = ids;
  b.innerHTML = L.map((i, k) => { const e = (i.ev || i.maybe) && evBy(i.ev || i.maybe), w = askT(i), on = sq.open === i.id; return `<div class="it${w ? ' w' : ''}" data-id="${h(i.id)}"><div class="ih"><button type="button" class="ib" data-a="say-open" data-id="${h(i.id)}" aria-expanded="${on}"><span>${line1(i)}</span><u>${on ? 'Done' : 'Edit'}</u></button><button type="button" class="lnk" data-a="say-x" data-id="${h(i.id)}" aria-label="Remove entry ${k + 1}">Remove</button></div><p class="q1"${w ? '' : ' hidden'}>${h(w)}</p>${e ? `<label class="ck"><input type="checkbox" data-ev="${h(i.id)}" data-key="${h(e.key)}"${i.ev ? ' checked' : ''}><span>This is ${nb(e.name)}, due ${D(e.date)}</span></label>` : ''}${on ? editor(i) : ''}</div>`; }).join('') + notes.map(x => `<p class="q1">${h(x)}</p>`).join('') + (miss.length ? `<p class="q1">No amount found in: <bdi>${h(miss.join('، '))}</bdi></p>` : '');
}
const overS = (id, o) => { sq.over[id] = { ...(sq.over[id] || {}), ...o, err: '' }; };
const setText = t => { sq.text = t; const x = $('#sayt'); if (x) { x.value = t; x.style.height = 'auto'; x.style.height = Math.min(220, Math.max(84, x.scrollHeight + 4)) + 'px'; } dirty = !!(t.trim() || sq.docs.length); drawSay(); };
function stopRec(msg) { if (rec1) { const r = rec1; rec1 = null; clearTimeout(r.w); r.on = false; try { r.sr.stop(); } catch (e) { } } const b = $('#sayr'); if (b) { b.textContent = 'Record'; b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } const m = $('#saym'); if (m) m.textContent = msg || ''; }
const useKeys = no => { stopRec(`${no ? 'The microphone wasn’t allowed.' : 'Recording isn’t available here.'} Tap the box, tap the microphone on your keyboard, and talk. It appears as you speak.`); };
function startRec() {
  if (!SR) return useKeys(); const me = { on: true, base: sq.text.trim(), sr: null, started: false, empty: 0, got: false, off: false }; let heard = false; rec1 = me; me.of = sq; lastRec = me;
  const go = () => { const r = new SR(); heard = false; me.sr = r; r.lang = lang(); r.interimResults = true; r.continuous = false; r.maxAlternatives = 1; let fin = '';
    r.onstart = () => { me.started = true; clearTimeout(me.w); if (rec1 === me && $('#saym')) $('#saym').textContent = 'Listening. Talk normally, then tap Stop.'; };
    r.onresult = e => { if (!sq || me.off || sq !== me.of || rec1 !== me && !me.last) return; heard = me.got = true; fin = ''; let mid = ''; for (const x of e.results) x.isFinal ? fin += x[0].transcript + ' ' : mid += x[0].transcript; setText([me.base, (fin + mid).trim()].filter(Boolean).join('\n')); };
    r.onerror = e => { if (rec1 !== me) return; if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) return useKeys(e.error === 'not-allowed'); if (e.error === 'network') return stopRec('Recording needs the internet. You can type instead.'); };
    r.onend = () => { if (!sq || rec1 !== me || !me.on) return; me.empty = heard ? 0 : me.empty + 1; if (me.empty >= 3) return me.got ? stopRec('Stopped listening. Tap Record to go on.') : useKeys(); me.base = sq.text.trim(); setTimeout(() => { if (rec1 === me && me.on) try { go(); } catch (x) { stopRec(); } }, 150); };
    r.start(); };
  const b = $('#sayr'); b.textContent = 'Stop'; b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); $('#saym').textContent = 'Starting. If your phone asks, allow the microphone.'; me.w = setTimeout(() => { if (rec1 === me && !me.started) useKeys(); }, 25000); try { go(); } catch (e) { useKeys(); }
}
/* pictures are read on the phone: the reader is a few megabytes, fetched once and kept */
let ocr = null;
const reader = () => ocr || (ocr = (async () => { if (!window.Tesseract) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'ocr/tesseract.min.js'; s.onload = r; s.onerror = j; document.head.append(s); }); const u = new URL('ocr/', location.href).href; return Tesseract.createWorker(['eng', 'ara'], 1, { workerPath: u + 'worker.min.js', corePath: u, langPath: u, workerBlobURL: false, gzip: true, cacheMethod: 'none' }); })().catch(e => { ocr = null; throw e; }));
async function clean1(file) { const b = await createImageBitmap(file), k = Math.min(2.2, 1700 / Math.max(b.width, 1)) , w = Math.round(b.width * (b.width < 1000 ? Math.max(k, 1) : Math.min(k, 1))), hh = Math.round(b.height * w / b.width), c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, w, hh); if (b.close) b.close(); const d = x.getImageData(0, 0, w, hh), p = d.data; let s = 0; for (let i = 0; i < p.length; i += 4) { const g = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; p[i] = g; s += g; } const inv = s / (p.length / 4) < 110; for (let i = 0; i < p.length; i += 4) { let g = inv ? 255 - p[i] : p[i]; g = Math.max(0, Math.min(255, (g - 128) * 1.35 + 138)); p[i] = p[i + 1] = p[i + 2] = g; } x.putImageData(d, 0, 0); return c; }
let line = Promise.resolve();
async function read1(f, me, name) {
  const m = x => { if (sq === me && $('#saym')) $('#saym').textContent = x; }; if (sq !== me) return; m(`Reading ${name || 'the picture'}. The first time takes longer.`); let w;
  try { w = await reader(); } catch (e) { console.error(e); return m('The picture reader couldn’t be fetched. It needs the internet the first time. You can type instead.'); }
  try { const c = await clean1(f); let t = (await w.recognize(c)).data.text || '', got = readDoc(t); if (!got.amt) { await w.reinitialize(['eng']); await w.setParameters({ tessedit_pageseg_mode: '11' }); const t2 = (await w.recognize(c)).data.text || ''; await w.reinitialize(['eng', 'ara']); await w.setParameters({ tessedit_pageseg_mode: '3' }); const v = [...t2.matchAll(/(^|[^\d.,])(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,6}\.\d{2})(?![\d,])/g)].map(m => +m[2].replace(/,/g, '')); if (v.length) got = { ...got, amt: Math.round(Math.max(...v) * 100), ask: got.ask.replace('amt', 'hard') }; } if (sq !== me) return; const id = 'p' + (++me.pn), pic = URL.createObjectURL(f); me.pics.push(pic); me.docs.push({ ...got, id, pic }); dirty = true; m('Read from the picture. Check it before you save.'); }
  catch (e) { console.error(e); m('That picture couldn’t be read. Try a clearer one, or type it.'); }
}
function readPics(files) { const me = sq; stopRec(); files.forEach(f => { me.busy++; line = line.then(() => read1(f, me, files.length > 1 && f.name)).catch(console.error).then(() => { me.busy--; if (sq === me) drawSay(); }); }); drawSay(); }
const endSay = () => { stopRec(); if (sq) sq.pics.forEach(u => URL.revokeObjectURL(u)); sq = null; };
A.say = () => {
  if (!accs(PAY).length) return A['add-acc'](); endSay(); sq = { text: '', docs: [], pics: [], was: [], over: {}, gone: new Set(), open: '', pn: 0, busy: 0, ids: '' };
  open('Add', `<label class="f"><span>Say it or type it, as many as you like</span><textarea id="sayt" name="say" dir="auto" rows="3" autocomplete="off" placeholder="دفعت 120 غدا بالكارت، و 50 قهوة كاش، وامبارح 85 أوبر"></textarea></label><div class="sayb"><button type="button" class="btn rec" id="sayr" data-a="say-rec" aria-pressed="false">Record</button><label class="btn alt pic">Photo or screenshot<input type="file" accept="image/*" multiple id="sayp"></label></div><div class="chipr w" role="group" aria-label="Language you speak">${[['ar-EG', 'عربي'], ['en-US', 'English']].map(([k, t]) => `<button type="button" class="chip" data-a="say-lang" data-id="${k}" aria-pressed="${lang() === k}">${t}</button>`).join('')}</div><p id="saym" class="sm" role="status"></p><p id="sayh" class="sm">Try “paid 120 lunch by card, 50 coffee cash and yesterday 85 uber”. Bank messages work too. You’ll see what was understood here, and nothing is saved until you tap Save.</p><p id="sayn" class="hid" role="status"></p><div id="sayl"></div><div class="btns"><button type="button" class="lnk" data-a="say-form">Fill in a form instead</button></div><div class="btns send"><button class="btn" id="says" disabled>Save</button></div>`, saveSay);
  const p = $('#sayp'); p.onchange = () => { const f = [...p.files]; p.value = ''; if (f.length) readPics(f.slice(0, 10)); }; $('#sayt').focus({ preventScroll: true });
};
Object.assign(A, {
  'say-rec': () => rec1 ? (rec1.last = true, stopRec()) : startRec(), 'say-lang': v => { try { localStorage.setItem('natiga.lang', v); } catch (e) { } document.querySelectorAll('[data-a=say-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === v)); if (rec1) { stopRec(); startRec(); } },
  'say-form': () => { if ((sq.now || []).length && !confirm('The form records one entry. Leave without saving the ones listed here?')) return; endSay(); A.tx(); },
  'say-open': id => { sq.open = sq.open === id ? '' : id; drawSay(1); const b = [...document.querySelectorAll('[data-a=say-open]')].find(x => x.dataset.id === id); if (b) b.focus({ preventScroll: true }); },
  'say-x': id => { const k = sq.now.findIndex(i => i.id === id); sq.gone.add(id); drawSay(1); const l = document.querySelectorAll('[data-a=say-open]'), b = l[Math.min(k, l.length - 1)] || $('#sayr'); b.focus({ preventScroll: true }); }
});
document.addEventListener('input', e => { if (e.target.id === 'sayt') { sq.text = e.target.value; e.target.style.height = 'auto'; e.target.style.height = Math.min(220, Math.max(84, e.target.scrollHeight + 4)) + 'px'; if (lastRec) lastRec.off = true; if (rec1) stopRec('Stopped listening because you’re typing. Tap Record to go on.'); drawSay(); } });
document.addEventListener('change', e => { const t = e.target, d = t.dataset; if (!sq || !sheet.contains(t)) return;
  if (d.ev) { const v = evBy(d.key); overS(d.ev, t.checked ? { ev: d.key, dir: v.dir, note: v.name, cat: v.cat || '' } : { ev: '', maybe: d.key, note: sq.now.find(i => i.id === d.ev).note0 ?? sq.now.find(i => i.id === d.ev).note, cat: sq.now.find(i => i.id === d.ev).cat0 || sq.now.find(i => i.id === d.ev).cat || 'Other' }); drawSay(); }
  if (d.s) { const id = t.closest('.ed').dataset.id, i = sq.now.find(x => x.id === id), o = {}; if (!i) return; const done = k => { o.ask = String(o.ask ?? i.ask ?? '').split(' ').filter(x => x !== k).join(' '); };
    if (d.s === 'amt') { const v = N.toP(t.value); o.amt = v > 0 ? v : 0; done('amt'); done('hard'); o.need = ''; if (!(v > 0)) o.ask = ('amt ' + o.ask).trim(); } else o[d.s] = t.value; if (d.s === 'date') done('old'); done(d.s);
    if (d.s === 'dir') { done('cat'); if (t.value === 'x') { const b = accs([...PAY, 'person']).find(a => a[0] !== i.acc); o.to = i.to || (b && b[0]); } else if (!CATS[t.value].includes(i.cat)) o.cat = 'Other'; o.ref = false; } if (d.s === 'acc' && !N.isEgp(acc(t.value))) o.need = ''; overS(id, o); drawSay(d.s === 'dir' ? 1 : 0); } });
sheet.addEventListener('focusout', () => setTimeout(() => { if (sq && sq.stale && !typing()) drawSay(1); }, 350));
function saveSay() {
  if (sq.busy) return; stopRec(); const { L } = sayList(), out = [], bad = (i, m) => { overS(i.id, {}); sq.over[i.id].err = m; sq.open = i.id; drawSay(1); const x = $('#sayl .ed'); if (x) x.closest('.it').scrollIntoView({ block: 'center' }); }; let used = new Set();
  if (!L.length) throw new Bad('say', 'Say or type what happened first');
  for (const i of L) {
    const a = acc(i.acc), b = i.to && acc(i.to), e = i.ev && evBy(i.ev); if (!(i.amt > 0) || i.amt > 1e13) return bad(i, 'Type the amount.'); if (!a) return bad(i, 'Pick the account.'); if (!N.isDate(i.date) || i.date > T) return bad(i, 'Pick a date up to today.');
    for (const x of [a, i.dir === 'x' && b].filter(Boolean)) if (i.date < x.od) return bad(i, `${x.name} starts on ${D(x.od, 1)}. Pick a later date.`);
    if (i.need) return bad(i, i.need); if (i.ev && used.has(i.ev)) return bad(i, `${i.note} is already in this list. Untick or remove one.`); const t = { id: id(), date: i.date, acc: i.acc, amt: i.amt, cat: '', note: (i.note || '').trim() };
    if (e && !used.has(e.key)) { used.add(e.key); if (['plan', 'gam', 'gget', 'mat'].includes(e.k) && i.amt > e.raw) return bad(i, `That’s more than what’s due (${plain(e.raw)}). Record the extra on its own.`); if (e.dir === 'in' && a.type === 'card') return bad(i, 'Income goes into an account, not a card.');
      if (e.k === 'rec') Object.assign(t, { t: e.dir === 'in' ? 'inc' : 'exp', cat: e.cat || 'Other', note: e.name, key: e.key }, N.isEgp(a) ? {} : { rate: a.price }); else if (e.k === 'cert') Object.assign(t, { t: 'inc', cat: e.cat, note: e.name, key: e.key }); else if (e.k === 'plan') Object.assign(t, { t: 'pay', src: e.src, key: e.key }); else if (e.k === 'gam' || e.k === 'gget') { if (!LQ.includes(a.type)) return bad(i, 'Pick a bank account, cash or a wallet.'); Object.assign(t, { t: e.k === 'gam' ? 'gpay' : 'gget', src: e.src, key: e.key }); } else return bad(i, 'Record this one from Today.'); if (t.src && !N.isEgp(a)) return bad(i, 'Pick an account in pounds.'); }
    else if (i.dir === 'x') { if (!b || a.id === b.id) return bad(i, 'Pick two different accounts.'); if (!N.isEgp(a) || !N.isEgp(b)) return bad(i, 'For another currency or gold, use the form so you can type both amounts.'); Object.assign(t, { t: 'xfer', to: b.id }); }
    else { if (i.dir === 'in' && a.type === 'card' && !i.ref) return bad(i, 'Money into a card is a refund or a payment. Pick another account, or make it a transfer.'); Object.assign(t, { t: i.dir === 'in' ? 'inc' : 'exp', cat: i.cat || 'Other' }); if (i.ref) t.ref = true; if (!N.isEgp(a)) t.rate = a.price; }
    out.push(t);
  }
  change(s => { s.tx.push(...out); }, out.length > 1 ? `${out.length} entries recorded` : 'Recorded'); endSay(); close();
}
sheet.addEventListener('close', () => { if (!sheet.open) endSay(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && rec1) stopRec(); });

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f) { e.preventDefault(); if (dirty && sheet.contains(b) && ['look', 'alerts2', 'pin', 'backup', 'restore', 'install', 'wipe'].includes(b.dataset.a) && !confirm('Leave without saving what you typed?')) return; f(b.dataset.id); } });
S = load(); render(); lock();
if (installed && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
const tick = () => { const n = now(); if (n === T) return; const cur = month === N.ym(T); T = n; if (cur) month = N.ym(T); st.day = 0; st.yd = 0; if (S.acc.length) save(); if (!sheet.open) render(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); }); setInterval(tick, 6e4);
night.addEventListener('change', () => { if (!sheet.open) same(); else dress(); });
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { S = N.clean(JSON.parse(e.newValue)); if (!sheet.open) render(); } catch (x) { } } });
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const sw = navigator.serviceWorker; had = !!sw.controller; let once = false;
  sw.addEventListener('controllerchange', () => { if (had && !once) { once = true; location.reload(); } });
  sw.register('sw.js').then(r => {
    const w = x => { if (x && sw.controller) { waiting = x; if (onSite()) { had = true; x.postMessage('go'); } else if (!sheet.open) render(); } }; w(r.waiting);
    r.addEventListener('updatefound', () => { const x = r.installing; if (x) x.addEventListener('statechange', () => { if (x.state === 'installed') w(x); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); });
  }).catch(() => { });
}
/* the link ending in #install opens the website with the install steps already showing */
const toInstall = () => { if (location.hash !== '#install') return; history.replaceState(null, '', location.pathname); if (!installed) onSite() ? A.get() : A.install(); };
toInstall(); addEventListener('hashchange', toInstall);
})();
