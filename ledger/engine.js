
(function (root) {
'use strict';
const LIQ = ['bank', 'cash', 'wallet'];
const PER = { m1: 1, m2: 2, m3: 3, m6: 6, y1: 12 };


const pad = n => String(n).padStart(2, '0');
const parts = d => d.split('-').map(Number);
const mk = (y, m, d) => y + '-' + pad(m) + '-' + pad(d);
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const ms = d => { const [y, m, x] = parts(d); return Date.UTC(y, m - 1, x); };
const addDays = (d, n) => { const t = new Date(ms(d) + n * 864e5); return mk(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
const diff = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
const addMonths = (d, n, anchor) => {
  const [y, m, x] = parts(d); const k = y * 12 + (m - 1) + n;
  const Y = Math.floor(k / 12), M = k - Y * 12 + 1;
  return mk(Y, M, Math.min(anchor || x, dim(Y, M)));
};
const ym = d => d.slice(0, 7);
const eom = d => { const [y, m] = parts(d); return mk(y, m, dim(y, m)); };
const isDate = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && (() => { const [y, m, x] = parts(d); return y > 1969 && y < 2200 && m > 0 && m < 13 && x > 0 && x <= dim(y, m); })();
const step = (d, i, freq, anchor) => freq === 'w1' ? addDays(d, 7 * i) : freq === 'w2' ? addDays(d, 14 * i) : freq === 'once' ? d : addMonths(d, i * PER[freq], anchor);


function parseNum(v) {
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  let t = String(v == null ? '' : v).trim()
    .replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0)
    .replace(/[\s\u00a0\u200e\u200f٬]/g, '').replace(/٫/g, '.').replace(/،/g, ',');
  if (/^-?\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
}
const toP = v => { const n = parseNum(v); return isNaN(n) ? NaN : Math.round(n * 100 + (n < 0 ? -1e-7 : 1e-7)); };


const LOOKS = ['metro', 'vault', 'ledger', 'poster', 'note'], FONTS = ['', 'plex', 'archivo', 'figtree', 'spectral'], AL = { bills: 1, days: 2, pay: 1, budget: 1, debt: 1, week: 1, hide: 1 };
/* Files saved by the first, Arabic version: built-in words become English, anything typed by hand stays */
const OLD = { 'أكل وسوبر ماركت': 'Groceries', 'مواصلات': 'Transport', 'سكن': 'Housing', 'فواتير': 'Bills', 'صحة': 'Health', 'تعليم': 'Education', 'لبس': 'Clothes', 'خروج': 'Going out', 'اشتراكات': 'Subscriptions', 'هدايا': 'Gifts', 'بيت': 'Home', 'تاني': 'Other', 'مرتب': 'Salary', 'فريلانس': 'Freelance', 'مكافأة': 'Bonus', 'عائد شهادات': 'Certificate return', 'هدية': 'Gift', 'البنك': 'Bank', 'كاش': 'Cash', 'المرتب': 'Salary', 'دولار': 'USD', 'فروق مطابقة': 'Unexplained difference', 'سداد الكارت': 'Card payment', 'سداد سلفة': 'Loan repayment' };
const toEn = x => typeof x !== 'string' ? x : OLD[x] || x.replace(/^جرام عيار (\d+)$/, 'g $1k').replace(/^عائد (.+)$/, '$1 return').replace(/^مطابقة (.+)$/, 'Check of $1');
function english(o) {
  const c = JSON.parse(JSON.stringify(o)), f = (l, ...k) => (Array.isArray(l) ? l : []).forEach(x => x && k.forEach(q => { if (q in x) x[q] = toEn(x[q]); }));
  f(c.acc, 'name', 'unit'); f(c.rec, 'name', 'cat'); f(c.tx, 'cat', 'note'); const b = {}; for (const [k, v] of Object.entries(c.bud || {})) b[toEn(k)] = (b[toEn(k)] || 0) + v; c.bud = b; return c;
}
const blank = () => ({ v: 1, set: { name: '', digits: 'en', theme: 'auto', buffer: 0, living: 0, hide: false, lastBackup: '', start: '', en: true, look: 'metro', font: '', nm: 'Millim', al: { ...AL }, sn: {} }, acc: [], tx: [], rec: [], plan: [], gam: [], goal: [], bud: {}, skip: {}, snap: {} });


function planCalc(p) {
  const n = p.n, at = i => { const w = (p.was || []).find(x => i < x[0]); return w ? w[1] : p.inst; }, dues = Array.from({ length: n }, (_, i) => at(i) + (i === 0 ? (p.fee || 0) : 0));
  const total = dues.reduce((a, b) => a + b, 0);
  const known = p.price > 0;
  const fin = known ? p.price - (p.down || 0) : total - (p.fee || 0);
  let r = 0;
  if (total > fin && fin > 0) {
    let lo = 0, hi = 1;
    const pv = q => { let s = 0, f = 1; for (const c of dues) { f /= 1 + q; s += c * f; } return s; };
    while (pv(hi) > fin && hi < 1e6) hi *= 2;
    for (let i = 0; i < 90; i++) { const x = (lo + hi) / 2; pv(x) > fin ? lo = x : hi = x; }
    r = (lo + hi) / 2;
  }
  let bal = fin; const rows = dues.map((due, i) => {
    let int = Math.round(bal * r), pr = due - int;
    if (i === n - 1) { pr = bal; int = due - pr; }
    const o = bal; bal -= pr;
    return { i, date: planDate(p, i), due, int, pr, open: o, close: bal };
  });
  return { rows, r, eff: Math.pow(1 + r, 12 / PER[p.freq || 'm1']) - 1, fin, total, cost: total - fin, known };
}
const planDate = (p, i) => step(p.next, i - p.paid, p.freq || 'm1', p.day);


function links(s) {
  const L = {}; for (const t of s.tx) if (t.key) (L[t.key] = L[t.key] || { sum: 0, n: 0 }, L[t.key].sum += t.amt, L[t.key].n++);
  return L;
}
function planState(s, p, L) {
  L = L || links(s); const c = planCalc(p); const done = L[p.id + '#s'];
  let liab = c.fin, left = 0, paidN = 0, next = null, last = null;
  c.rows.forEach(w => {
    const got = w.i < p.paid ? w.due : Math.min(w.due, (L[p.id + '#' + w.i] || { sum: 0 }).sum);
    w.got = got; w.left = w.due - got;
    liab -= got >= w.due ? w.pr : Math.round(w.pr * got / w.due);
    if (w.left > 0) { left += w.left; if (!next) next = w; last = w; } else paidN++;
  });
  if (done) return { ...c, liab: 0, left: 0, paidN, next: null, last: null, closed: true, preSettle: liab };
  return { ...c, liab, left, paidN, next, last, closed: left === 0 };
}

function payInterest(s, t, cache) {
  const p = s.plan.find(x => x.id === t.src); if (!p) return 0;
  const c = cache[p.id] || (cache[p.id] = planState(s, p));
  if (t.key === p.id + '#s') return t.amt - c.preSettle;
  const i = +t.key.split('#')[1], w = c.rows[i]; if (!w) return 0;
  
  const same = s.tx.filter(x => x.key === t.key); let before = 0;
  for (const x of same) { if (x.id === t.id) break; before += x.amt; }
  const prAt = g => g >= w.due ? w.pr : Math.round(w.pr * g / w.due);
  return t.amt - (prAt(before + t.amt) - prAt(before));
}


const gamDate = (g, i) => step(g.next, i - g.paid, g.freq, g.day);
function gamState(g, L) {
  let paid = g.paid * g.amt, left = 0, paidN = g.paid, next = null;
  for (let i = g.paid; i < g.n; i++) {
    const sum = Math.min(g.amt, (L[g.id + '#' + i] || { sum: 0 }).sum); paid += sum;
    if (sum < g.amt) { left += g.amt - sum; if (!next) next = { i, date: gamDate(g, i), left: g.amt - sum }; } else paidN++;
  }
  const pot = g.amt * g.n, got = g.got ? pot : Math.min(pot, (L[g.id + '#g'] || { sum: 0 }).sum);
  return { paid, got, pot, left, paidN, next, pos: paid - got, toGet: pot - got, getDate: gamDate(g, g.turn - 1), closed: left === 0 && got === pot };
}


const isEgp = a => !(a.type === 'fx' || a.type === 'gold');
const val = (a, units) => isEgp(a) ? units : Math.round(units * a.price);
const isLiq = a => LIQ.includes(a.type) || (a.type === 'fx' && !!a.liq);

function effects(t) {
  switch (t.t) {
    case 'exp': case 'pay': case 'settle': case 'gpay': return [[t.acc, -t.amt]];
    case 'inc': case 'draw': case 'gget': case 'adj': return [[t.acc, t.amt]];
    case 'xfer': return [[t.acc, -t.amt], [t.to, t.amt2 != null ? t.amt2 : t.amt]];
    case 'buy': return t.down ? [[t.acc, -t.down]] : [];
  } return [];
}
function balances(s) {
  const b = {}; for (const a of s.acc) b[a.id] = a.open;
  for (const t of s.tx) for (const [k, v] of effects(t)) if (k in b) b[k] += v;
  return b;
}
function netWorth(s) {
  const L = links(s), b = balances(s); let assets = 0, debts = 0; const by = {};
  const put = (k, v) => { by[k] = (by[k] || 0) + v; v >= 0 ? assets += v : debts -= v; };
  for (const a of s.acc) put(LIQ.includes(a.type) ? 'liq' : a.type, val(a, b[a.id]));
  for (const p of s.plan) put('plan', -planState(s, p, L).liab);
  for (const g of s.gam) put('gam', gamState(g, L).pos);
  return { assets, debts, net: assets - debts, by, bal: b };
}


const nextDay = (d, day, strict) => { const [y, m] = parts(d); let c = mk(y, m, Math.min(day, dim(y, m))); if (strict ? c <= d : c < d) c = addMonths(mk(y, m, 1), 1, day); return c; };
const prevDay = (d, day) => { const [y, m] = parts(d); let c = mk(y, m, Math.min(day, dim(y, m))); if (c > d) c = addMonths(mk(y, m, 1), -1, day); return c; };
function cardBills(s, a, today, future) {
  const ch = []; let credit = 0;
  const closeOf = d => nextDay(d, a.stmt, false), dueOf = c => nextDay(c, a.due, true);
  const owe = Math.max(0, -a.open), billed = Math.min(owe, a.billed || 0);
  if (a.open > 0) credit += a.open;
  if (billed) { const c = prevDay(a.od, a.stmt); ch.push({ close: c, amt: billed }); }
  if (owe - billed) ch.push({ close: nextDay(a.od, a.stmt, true), amt: owe - billed });
  const add = (d, v) => { if (v < 0) ch.push({ close: closeOf(d), amt: -v }); else credit += v; };
  for (const t of s.tx) for (const [k, v] of effects(t)) if (k === a.id && v) add(t.date, v);
  for (const f of future || []) add(f.date, -f.amt);
  const m = {}; for (const c of ch) m[c.close] = (m[c.close] || 0) + c.amt;
  const bills = [];
  for (const c of Object.keys(m).sort()) { const x = Math.min(credit, m[c]); credit -= x; if (m[c] - x > 0) bills.push({ close: c, due: dueOf(c), amt: m[c] - x, billed: c < today || (c === today) }); }
  return { bills, credit };
}
function cardState(s, a, today) {
  const b = balances(s)[a.id], L = links(s), { bills } = cardBills(s, a, today);
  const st = bills.filter(x => x.billed), onPlans = s.plan.filter(p => p.acc === a.id).reduce((q, p) => q + planState(s, p, L).liab, 0);
  const stmtDue = st.reduce((q, x) => q + x.amt, 0);
  return { owed: Math.max(0, -b), credit: Math.max(0, b), stmtDue, dueDate: st.length ? st[0].due : null, unbilled: Math.max(0, -b) - stmtDue, onPlans, used: Math.max(0, -b) + onPlans, avail: a.limit - Math.max(0, -b) - onPlans, min: Math.min(stmtDue, Math.ceil(stmtDue * (a.minPct || 5) / 100)), nextClose: nextDay(today, a.stmt, false) };
}


function events(s, today, end) {
  const L = links(s), out = [], cardCh = {}; const A = {}; for (const a of s.acc) A[a.id] = a;
  const push = e => {
    if (e.amt <= 0) return; e.late = e.date < today; e.eff = e.late ? today : e.date;
    const a = A[e.acc];
    e.onCard = !!a && a.type === 'card' && e.dir === 'out';
    if (e.onCard) (cardCh[a.id] = cardCh[a.id] || []).push({ date: e.date, amt: e.amt });
    e.cash = !e.onCard && (!a || isLiq(a)); out.push(e);
  };
  for (const r of s.rec) for (let i = 0; ; i++) {
    const d = step(r.first, i, r.freq, r.day); if (d > end || (r.end && d > r.end)) break;
    const key = r.id + '#' + i; if (!L[key] && !s.skip[key]) {
      const a = A[r.acc]; push({ key, src: r.id, k: 'rec', date: d, name: r.name, raw: r.amt, amt: a ? val(a, r.amt) : r.amt, dir: r.dir, acc: r.acc, cat: r.cat, grp: r.dir === 'in' ? (r.pay ? 'pay' : 'inc') : 'bill', pay: !!r.pay });
    }
    if (r.freq === 'once') break;
  }
  for (const p of s.plan) { const c = planState(s, p, L); if (c.closed) continue; for (const w of c.rows) if (w.left > 0 && w.date <= end) push({ key: p.id + '#' + w.i, src: p.id, k: 'plan', date: w.date, name: p.name, amt: w.left, raw: w.left, dir: 'out', acc: p.acc, grp: 'plan', idx: w.i + 1, of: p.n }); }
  for (const g of s.gam) {
    const c = gamState(g, L);
    for (let i = g.paid; i < g.n; i++) { const left = g.amt - Math.min(g.amt, (L[g.id + '#' + i] || { sum: 0 }).sum), d = gamDate(g, i); if (left > 0 && d <= end) push({ key: g.id + '#' + i, src: g.id, k: 'gam', date: d, name: g.name, amt: left, raw: left, dir: 'out', acc: g.acc, grp: 'gam', idx: i + 1, of: g.n }); }
    if (c.toGet > 0 && c.getDate <= end) push({ key: g.id + '#g', src: g.id, k: 'gget', date: c.getDate, name: g.name, amt: c.toGet, raw: c.toGet, dir: 'in', acc: g.acc, grp: 'gget' });
  }
  const B = balances(s);
  for (const a of s.acc) {
    if (a.type === 'cert' && (B[a.id] > 0 || L[a.id + '#m'])) {
      const base = B[a.id] > 0 ? B[a.id] : L[a.id + '#m'].sum;
      if (a.rate > 0 && a.next) for (let i = 0; ; i++) {
        const d = step(a.next, i, a.freq, a.day); if (d > end || (a.mat && d > a.mat)) break;
        const key = a.id + '#' + i; if (!L[key] && !s.skip[key]) { const v = Math.round(base * a.rate / 100 * PER[a.freq] / 12); push({ key, src: a.id, k: 'cert', date: d, name: a.name + ' return', amt: v, raw: v, dir: 'in', acc: a.to, cat: 'Certificate return', grp: 'inc' }); }
      }
      if (a.mat && a.mat <= end && B[a.id] > 0) push({ key: a.id + '#m', src: a.id, k: 'mat', date: a.mat, name: a.name + ' matures', amt: B[a.id], raw: B[a.id], dir: 'in', acc: a.to, grp: 'own' });
    }
    if (a.type === 'person' && a.dueOn && B[a.id] && a.dueOn <= end) push({ key: a.id + '#d', src: a.id, k: 'person', date: a.dueOn, name: a.name, amt: Math.abs(B[a.id]), raw: Math.abs(B[a.id]), dir: B[a.id] > 0 ? 'in' : 'out', acc: a.to, grp: 'own' });
  }
  for (const a of s.acc) if (a.type === 'card') for (const b of cardBills(s, a, today, cardCh[a.id]).bills) if (b.due <= end) { const late = b.due < today; out.push({ key: a.id + '#b' + b.close, src: a.id, k: 'card', date: b.due, eff: late ? today : b.due, late, name: a.name + ' bill', amt: b.amt, raw: b.amt, dir: 'out', acc: null, cash: true, grp: 'card', close: b.close, billed: b.billed }); }
  return out.sort((x, y) => x.eff < y.eff ? -1 : x.eff > y.eff ? 1 : x.date < y.date ? -1 : x.date > y.date ? 1 : (x.dir === 'in' ? 0 : 1) - (y.dir === 'in' ? 0 : 1));
}


const liquid = (s, b) => { b = b || balances(s); return s.acc.filter(isLiq).reduce((q, a) => q + val(a, b[a.id]), 0); };
function forecast(s, today, n, sure) {
  n = n || 12; const end = eom(addMonths(today.slice(0, 8) + '01', n - 1)), ev = events(s, today, end).filter(e => e.cash && !(sure && e.dir === 'in' && e.date <= today));
  let bal = liquid(s), j = 0; const start = bal, months = [], days = [];
  let min = { bal: Infinity };
  for (let d = today; d <= end;) {
    const [y, m, x] = parts(d), D = dim(y, m), M = { m: ym(d), open: bal, in: 0, out: 0, g: {}, ev: [], min: Infinity, minDate: d };
    const liv = k => Math.round(s.set.living * (k - x + 1) / D); let used = 0;
    for (let k = x; k <= D; k++) {
      const dd = mk(y, m, k);
      let inn = 0, ou = 0;
      while (j < ev.length && ev[j].eff === dd) { const e = ev[j++]; M.ev.push(e); M.g[e.grp] = (M.g[e.grp] || 0) + e.amt; e.dir === 'in' ? inn += e.amt : ou += e.amt; }
      const l = liv(k) - used; used += l; ou += l;
      bal += inn - ou; M.in += inn; M.out += ou;
      if (bal < M.min) { M.min = bal; M.minDate = dd; }
      days.push([dd, bal]); if (bal < min.bal) min = { bal, date: dd };
    }
    if (used) M.g.live = used; M.close = bal; months.push(M); d = addDays(mk(y, m, D), 1);
  }
  return { start, months, days, min, end };
}


function safe(s, today) {
  const ev = events(s, today, addDays(today, 70)).filter(e => e.cash), late = ev.find(e => e.pay && e.date <= today) || null;
  
  const wait = !!late && diff(late.date, today) <= 10, p = ev.find(e => e.pay && e.date > today), to = wait ? addDays(today, 1) : p ? p.date : addDays(today, 30);
  const due = ev.filter(e => e.dir === 'out' && e.eff < to), sum = due.reduce((q, e) => q + e.amt, 0);
  const liq = liquid(s), kept = s.goal.reduce((q, g) => q + g.saved, 0), left0 = liq - sum - s.set.buffer - kept, days = Math.max(1, diff(today, to));
  let live = 0; for (let k = 0; k < days; k++) { const [y, m] = parts(addDays(today, k)); live += s.set.living / dim(y, m); }
  
  let left = left0, tight = '';
  if (p || late) {
    const fc = forecast(s, today, 5), stop = addMonths(to, 3); let low = Infinity; for (const [d, b] of fc.days) if (d >= to && d <= stop && b < low) low = b;
    left = Math.min(left0, low + Math.round(live) - s.set.buffer - kept);
    if (left < left0) { const m = fc.months.slice(1, 4); tight = m.every(x => x.out > x.in) ? 'over' : 'month'; }
  }
  return { live: Math.round(live / 100) * 100, hold: left0 - left, tight, wait, liq, due: sum, items: due, kept, buffer: s.set.buffer, left, days, daily: Math.max(0, Math.floor(left / days / 100) * 100), payday: wait ? null : p ? p.date : null, to, latePay: late };
}


function afford(s, today, q) {
  const before = forecast(s, today, 14, true), waitIn = events(s, today, today).filter(e => e.cash && e.dir === 'in').reduce((q, e) => q + e.amt, 0), c = JSON.parse(JSON.stringify(s)); let calc = null;
  if (q.mode === 'cash') c.rec.push({ id: 'zz', name: q.name || 'Purchase', dir: 'out', amt: q.price, freq: 'once', first: q.date, day: +q.date.slice(8), acc: q.acc });
  else {
    const p = { id: 'zz', name: q.name || 'Purchase', price: q.price, down: q.down || 0, fee: q.fee || 0, inst: q.inst, n: q.n, paid: 0, next: q.first, day: +q.first.slice(8), freq: 'm1', acc: q.acc };
    calc = planCalc(p); c.plan.push(p);
    if (q.down) c.rec.push({ id: 'zy', name: 'Down payment', dir: 'out', amt: q.down, freq: 'once', first: q.date, day: +q.date.slice(8), acc: q.downAcc || q.acc });
  }
  const after = forecast(c, today, 14, true), buf = s.set.buffer + s.goal.reduce((q, g) => q + g.saved, 0);
  const bad = after.days.find(d => d[1] < 0), tight = after.days.find(d => d[1] < buf);
  const wasBad = before.min.bal < 0, limit = s.acc.find(a => a.id === q.acc && a.type === 'card');
  let over = 0; if (limit) { const st = cardState(s, limit, today); const need = q.mode === 'cash' ? q.price : calc.fin; if (need > st.avail) over = need - st.avail; }
  return { waitIn, floor: buf, before, after, calc, verdict: bad ? 'no' : over ? 'limit' : tight ? 'edge' : 'yes', when: (bad || tight || [null])[0], wasBad, over };
}


const FIN = 'Interest and fees', ADJ = 'Unexplained difference';
function pnl(s, from, to) {
  const inc = {}, exp = {}, cache = {}, A = {}; for (const a of s.acc) A[a.id] = a;
  const v = t => { const a = A[t.acc]; return a && !isEgp(a) ? Math.round(t.amt * (t.rate || a.price)) : t.amt; };
  const put = (o, k, x) => { if (x) o[k || 'Uncategorised'] = (o[k || 'Uncategorised'] || 0) + x; };
  for (const t of s.tx) {
    if (t.date < from || t.date > to) continue;
    if (t.t === 'inc') put(t.ref ? exp : inc, t.cat, t.ref ? -v(t) : v(t));
    else if (t.t === 'exp' || t.t === 'buy') put(exp, t.cat, v(t));
    else if (t.t === 'adj') v(t) > 0 ? put(inc, ADJ, v(t)) : put(exp, ADJ, -v(t));
    else if (t.t === 'pay' || t.t === 'settle') put(exp, FIN, payInterest(s, t, cache));
  }
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  return { inc, exp, tin: sum(inc), tex: sum(exp), net: sum(inc) - sum(exp) };
}

function cash(s, from, to) {
  const A = {}, cache = {}, r = { delta: 0, principal: 0, gam: 0 }; for (const a of s.acc) A[a.id] = a;
  for (const t of s.tx) {
    if (t.date < from || t.date > to) continue;
    for (const [k, v] of effects(t)) if (A[k] && isLiq(A[k])) r.delta += val(A[k], v);
    if (t.t === 'pay' || t.t === 'settle') r.principal += t.amt - payInterest(s, t, cache); if (t.t === 'gpay') r.gam -= t.amt; if (t.t === 'gget') r.gam += t.amt;
  } return r;
}
function ratios(s, today) {
  const nx = ym(addMonths(today.slice(0, 8) + '01', 1)), A = {}; for (const a of s.acc) A[a.id] = a;
  const eq = r => { const v = A[r.acc] ? val(A[r.acc], r.amt) : r.amt; return r.freq === 'once' ? 0 : r.freq === 'w1' ? v * 52 / 12 : r.freq === 'w2' ? v * 26 / 12 : v / PER[r.freq]; };
  const B = balances(s), live = s.rec.filter(r => !r.end || r.end >= today), certs = s.acc.filter(a => a.type === 'cert' && a.rate && B[a.id] > 0 && (!a.mat || a.mat > today)).reduce((q, a) => q + B[a.id] * a.rate / 1200, 0), income = Math.round(certs + live.filter(r => r.dir === 'in').reduce((q, r) => q + eq(r), 0)), fixed = Math.round(live.filter(r => r.dir === 'out').reduce((q, r) => q + eq(r), 0));
  const L = links(s); let inst = 0, left = 0, free = null, liab = 0;
  for (const p of s.plan) { const c = planState(s, p, L); left += c.left; liab += c.liab; for (const w of c.rows) if (!c.closed && w.left > 0) { if (ym(w.date) === nx) inst += w.left; if (!free || w.date > free) free = w.date; } }
  const gm = Math.round(s.gam.reduce((q, g) => q + (gamState(g, L).next ? g.amt * ({ w1: 52, w2: 26 }[g.freq] || 12) / 12 : 0), 0)), need = fixed + inst + gm + s.set.living, liq = liquid(s);
  return { income, fixed, inst, left, liab, free, dsr: income ? inst / income : null, months: need ? liq / need : null, need };
}


function readSms(text) {
  const t = String(text).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/٬/g, ',').replace(/٫/g, '.').replace(/[\u200e\u200f]/g, '');
  const cur = '(?:EGP|L\\.?E\\.?|جنيه(?:ا|ًا)?(?: مصري)?|ج\\.?م\\.?)', num = '(\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)';
  const re = new RegExp(cur + '\\s*' + num + '|' + num + '\\s*' + cur, 'gi'); let m, best = null;
  while ((m = re.exec(t))) {
    const pre = t.slice(Math.max(0, m.index - 28), m.index);
    if (/(balance|bal\.?|available|limit|رصيد\S*|المتاح|متاح|الحد)[^.\n]{0,20}$/i.test(pre)) continue;
    const v = toP(m[1] || m[2]); if (v > 0) { best = v; break; }
  }
  const inc = /(credited|received|deposit|refund|salary|تم اضافة|تم إضافة|إيداع|ايداع|استلام|استقبال|تحويل وارد|مرتب|استرداد|أضيف|اضيف)/i.test(t) && !/(purchase|debited|شراء|خصم|سحب)/i.test(t);
  const at = t.match(/(?:\bat\b|عند|لدى|\bto\b|إلى|الى)\s+([^\n,.،]{2,32}?)(?=\s+(?:on|in|for|at|using|بتاريخ|يوم|في|بمبلغ|من|الساعة|رصيد|avail)|[\n,.،]|$)/i);
  const dm = t.match(/\b(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?\b/);
  return { amt: best, dir: inc ? 'in' : 'out', note: at ? at[1].trim() : '', dm: dm ? { d: +dm[1], m: +dm[2], y: dm[3] ? (+dm[3] < 100 ? 2000 + +dm[3] : +dm[3]) : null } : null };
}


function clean(o) {
  const bad = m => { throw new Error(m); };
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.acc) || !Array.isArray(o.tx)) bad('This file isn’t a backup of this app');
  if (!o.set || !o.set.en) o = english(o);
  const b = blank(), int = x => Number.isSafeInteger(x) ? x : bad('The file has a number that isn’t valid'), pos = x => int(x) >= 0 ? x : bad('The file has a number that isn’t valid'),
    str = (x, n) => String(x == null ? '' : x).slice(0, n || 80), id = x => /^[a-z0-9]{2,24}$/i.test(x) ? x : bad('The file was changed or is incomplete'),
    dt = x => isDate(x) ? x : bad('The file has a date that isn’t valid'), dto = x => x ? dt(x) : '', num = x => typeof x === 'number' && isFinite(x) && x >= 0 ? x : bad('The file has a number that isn’t valid'),
    day = x => Number.isInteger(x) && x > 0 && x < 32 ? x : bad('The file has a day that isn’t valid'), one = (x, l) => l.includes(x) ? x : bad('The file was changed or is incomplete'), F = ['m1', 'm2', 'm3', 'm6', 'y1'], cnt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi ? x : bad('The file has a number that isn’t valid');
  const S = o.set || {}; b.set = { name: str(S.name, 30), digits: S.digits === 'ar' ? 'ar' : 'en', theme: ['auto', 'light', 'dark'].includes(S.theme) ? S.theme : 'auto', buffer: pos(S.buffer || 0), living: pos(S.living || 0), hide: !!S.hide, demo: !!S.demo, hij: [-1, 0, 1].includes(S.hij) ? S.hij : 0, lastBackup: dto(S.lastBackup), start: dto(S.start), en: true, look: LOOKS.includes(S.look) ? S.look : 'metro', font: FONTS.includes(S.font) ? S.font : '', nm: str(S.nm, 16).trim() || 'Millim', al: {}, sn: {} };
  for (const k in AL) { const v = (S.al || {})[k]; b.set.al[k] = k === 'days' ? (Number.isInteger(v) && v >= 0 && v <= 7 ? v : AL.days) : v == null ? AL[k] : v ? 1 : 0; }
  for (const [k, v] of Object.entries(S.sn || {})) if (/^[a-z0-9]{2,24}#[a-z0-9-]{1,14}$/i.test(k) && Number.isInteger(v) && v > 0 && v < 31) b.set.sn[k] = v;
  const seen = new Set(), uq = x => { id(x); if (seen.has(x)) bad('The file has duplicate items'); seen.add(x); return x; };
  b.acc = o.acc.map(a => { const r = { id: uq(a.id), type: one(a.type, ['bank', 'cash', 'wallet', 'card', 'fx', 'gold', 'cert', 'person']), name: str(a.name, 40), open: int(a.open), od: dt(a.od), off: !!a.off };
    if (a.rec) r.rec = dt(a.rec);
    if (r.type === 'card') Object.assign(r, { limit: pos(a.limit || 0), stmt: day(a.stmt), due: day(a.due), billed: pos(a.billed || 0), minPct: num(a.minPct || 5) });
    if (r.type === 'fx' || r.type === 'gold') Object.assign(r, { price: num(a.price), pdate: dto(a.pdate), unit: str(a.unit, 12), liq: r.type === 'fx' && !!a.liq });
    if (r.type === 'cert') Object.assign(r, { rate: num(a.rate || 0), freq: one(a.freq || 'm1', F), next: dto(a.next), day: a.next ? day(a.day || +a.next.slice(8)) : 1, mat: dto(a.mat), to: str(a.to, 24) });
    if (r.type === 'person') Object.assign(r, { dueOn: dto(a.dueOn), to: str(a.to, 24) }); return r; });
  const has = new Set(b.acc.map(a => a.id)), ref = x => has.has(x) ? x : bad('The file has an entry on a missing account');
  b.rec = (o.rec || []).map(r => ({ id: uq(r.id), name: str(r.name, 40), dir: one(r.dir, ['in', 'out']), amt: pos(r.amt), freq: one(r.freq, [...F, 'w1', 'w2', 'once']), first: dt(r.first), day: day(r.day), end: dto(r.end), acc: ref(r.acc), cat: str(r.cat, 30), pay: !!r.pay }));
  b.plan = (o.plan || []).map(p => { const r = { id: uq(p.id), name: str(p.name, 40), price: pos(p.price || 0), down: pos(p.down || 0), fee: pos(p.fee || 0), inst: pos(p.inst), n: cnt(p.n, 1, 480), paid: 0, next: dt(p.next), day: day(p.day), freq: one(p.freq || 'm1', F), acc: ref(p.acc), kind: p.kind === 'loan' ? 'loan' : 'buy' }; r.paid = cnt(p.paid, 0, r.n); if (Array.isArray(p.was) && p.was.length) r.was = p.was.slice(0, 480).map(w => [cnt(w[0], 1, 480), pos(w[1])]); if (r.inst < 1) bad('The file has a number that isn’t valid'); return r; });
  b.gam = (o.gam || []).map(g => { const n = cnt(g.n, 2, 200); return { id: uq(g.id), name: str(g.name, 40), amt: pos(g.amt), n, turn: cnt(g.turn, 1, n), freq: one(g.freq, ['m1', 'w1', 'w2']), paid: cnt(g.paid, 0, n), got: !!g.got, next: dt(g.next), day: day(g.day), acc: ref(g.acc) }; });
  b.goal = (o.goal || []).map(g => ({ id: uq(g.id), name: str(g.name, 40), target: pos(g.target), saved: pos(g.saved), by: dto(g.by) }));
  const srcs = new Set([...b.plan, ...b.gam].map(x => x.id));
  b.tx = o.tx.map(t => { const r = { id: uq(t.id), t: one(t.t, ['exp', 'inc', 'xfer', 'pay', 'settle', 'gpay', 'gget', 'adj', 'buy', 'draw']), date: dt(t.date), acc: ref(t.acc), amt: t.t === 'adj' ? int(t.amt) : pos(t.amt), cat: str(t.cat, 30), note: str(t.note, 120) };
    if (r.t === 'xfer') { r.to = ref(t.to); if (t.amt2 != null) r.amt2 = pos(t.amt2); } if (t.key) r.key = /^[a-z0-9]{2,24}#[a-z0-9-]{1,14}$/i.test(t.key) ? t.key : bad('The file was changed or is incomplete');
    if (['pay', 'settle', 'gpay', 'gget', 'buy', 'draw'].includes(r.t)) r.src = srcs.has(t.src) ? t.src : bad('The file has a payment for a missing instalment'); if (['pay', 'settle', 'gpay', 'gget'].includes(r.t) && !(r.key && r.key.startsWith(r.src + '#'))) bad('The file has a payment that isn’t linked to its instalment'); if (t.down) r.down = pos(t.down); if (t.rate) r.rate = num(t.rate); if (t.ref) r.ref = true; return r; });
  for (const [k, v] of Object.entries(o.bud || {})) b.bud[str(k, 30)] = pos(v);
  for (const k of Object.keys(o.skip || {})) if (/^[a-z0-9]{2,24}#\d{1,5}$/i.test(k)) b.skip[k] = 1;
  for (const [k, v] of Object.entries(o.snap || {})) if (/^\d{4}-\d\d$/.test(k)) b.snap[k] = int(v);
  return b;
}


function demo(today) {
  const s = blank(), P = n => n * 100, m0 = today.slice(0, 8) + '01', at = (k, d) => addMonths(m0, k, 1).slice(0, 8) + pad(d), od = at(-6, 1); let q = 0; const id = () => 'd' + (++q).toString(36) + 'x';
  s.set = { ...s.set, buffer: P(3000), living: P(9000), start: today };
  const bank = { id: id(), type: 'bank', name: 'Salary account', open: P(21400), od }, cash = { id: id(), type: 'cash', name: 'Cash', open: P(1500), od }, wal = { id: id(), type: 'wallet', name: 'Mobile wallet', open: P(640), od },
    card = { id: id(), type: 'card', name: 'Credit card', open: -P(4200), od, billed: P(4200), limit: P(60000), stmt: 10, due: 5, minPct: 5 }, usd = { id: id(), type: 'fx', name: 'Dollars', unit: 'USD', open: P(400), od, price: 50, pdate: today, liq: false }, gold = { id: id(), type: 'gold', name: 'Gold bar', unit: 'g 24k', open: P(10), od, price: 7000, pdate: today }, cert = { id: id(), type: 'cert', name: '3-year certificate', open: P(50000), od, rate: 18, freq: 'm1', next: at(-5, 12), day: 12, mat: at(20, 12), to: bank.id }, man = { id: id(), type: 'person', name: 'Loan to Karim', open: P(3500), od, dueOn: at(1, 20), to: cash.id };
  s.acc = [bank, cash, wal, card, usd, gold, cert, man];
  const rec = (name, dir, amt, day, acc, cat, pay) => { const r = { id: id(), name, dir, amt: P(amt), freq: 'm1', first: at(-6, day), day, end: '', acc: acc.id, cat, pay: !!pay }; s.rec.push(r); return r; };
  const R = [rec('Salary', 'in', 24000, 28, bank, 'Salary', true), rec('Rent', 'out', 5500, 1, bank, 'Housing'), rec('Internet', 'out', 480, 7, wal, 'Bills'), rec('Electricity', 'out', 620, 15, cash, 'Bills'), rec('Gym', 'out', 700, 3, card, 'Health')];
  const plan = (name, price, down, fee, inst, n, paid, next, acc) => { const p = { id: id(), name, price: P(price), down: P(down), fee: P(fee), inst: P(inst), n, paid, next, day: +next.slice(8), freq: 'm1', acc: acc.id, kind: 'buy' }; s.plan.push(p); return p; };
  const pl = [plan('Fridge', 26000, 5000, 0, 2150, 12, 2, at(-5, 18), bank), plan('Phone', 18000, 0, 2700, 1500, 12, 1, at(-5, 8), card)];
  const g = { id: id(), name: 'Work circle', amt: P(1500), n: 10, turn: 9, freq: 'm1', paid: 1, got: false, next: at(-5, 2), day: 2, acc: bank.id }; s.gam = [g];
  s.goal = [{ id: id(), name: 'Summer trip', target: P(20000), saved: P(2500), by: at(7, 1) }];
  s.bud = { 'Groceries': P(5000), 'Transport': P(1500), 'Going out': P(1500) };
  const put = t => { if (t.date <= today && t.date >= od) s.tx.push({ id: id(), cat: '', note: '', ...t }); };
  const W = [1, .92, 1.08, .97, 1.15, 1.02, .9];
  for (let k = -6; k <= 0; k++) {
    const w = W[k + 6], x = v => Math.round(v * w) * 100;
    put({ t: 'xfer', date: at(k, 2), acc: bank.id, to: cash.id, amt: P(3600) }); put({ t: 'xfer', date: at(k, 4), acc: bank.id, to: wal.id, amt: P(500) });
    [[3, 'Groceries', 1350, card], [9, 'Groceries', 980, cash], [14, 'Transport', 640, cash], [16, 'Groceries', 1420, card], [19, 'Going out', 870, card], [22, 'Health', 340, cash], [24, 'Groceries', 760, cash], [26, 'Clothes', 1100, card]].forEach(([d, c, v, a]) => put({ t: 'exp', date: at(k, d), acc: a.id, amt: x(v), cat: c }));
  }
  for (const e of events(s, today, today)) { if (e.k === 'rec' && e.date <= addDays(today, -3)) put({ t: e.dir === 'in' ? 'inc' : 'exp', date: e.date, acc: e.acc, amt: e.amt, cat: e.cat, note: e.name, key: e.key }); if (e.date <= addDays(today, -3)) { if (e.k === 'plan') put({ t: 'pay', date: e.date, acc: e.acc, amt: e.amt, src: e.src, key: e.key }); if (e.k === 'gam') put({ t: 'gpay', date: e.date, acc: e.acc, amt: e.amt, src: e.src, key: e.key }); if (e.k === 'cert') put({ t: 'inc', date: e.date, acc: e.acc, amt: e.amt, cat: e.cat, note: e.name, key: e.key }); } }
  for (let k = -6; k <= 0; k++) { const d = at(k, 4); if (d > today) break; const b = cardBills({ ...s, tx: s.tx.filter(t => t.date <= d) }, card, d).bills.filter(x => x.billed).reduce((a, x) => a + x.amt, 0); if (b) put({ t: 'xfer', date: d, acc: bank.id, to: card.id, amt: b, note: 'Card payment' }); }
  for (let k = -5; k <= 0; k++) s.snap[ym(at(k, 1))] = netWorth({ ...s, tx: s.tx.filter(t => t.date <= eom(at(k, 1))) }).net;
  s.tx.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0); return s;
}

/* Clear debts sooner: extra money piles up each month until it can close the dearest one, then that instalment joins the pile */
function payoff(s, today, extra) {
  const L = links(s), P = s.plan.map(p => { const c = planState(s, p, L); return { id: p.id, name: p.name, per: PER[p.freq || 'm1'], eff: c.eff, known: c.known && c.r > 0, bal: c.liab, rows: c.closed ? [] : c.rows.filter(w => w.left > 0) }; }).filter(p => p.rows.length);
  const last = P.reduce((m, p) => p.rows[p.rows.length - 1].date > m ? p.rows[p.rows.length - 1].date : m, today), was = P.reduce((q, p) => q + p.rows.reduce((a, w) => a + w.int, 0), 0), out = []; let pot = 0, saved = 0, free = 0, end = today;
  for (let k = 0; k < 480 && P.some(p => p.rows.length); k++) {
    const m = ym(addMonths(today.slice(0, 8) + '01', k)); if (k) pot += extra + free;
    for (const p of P) while (p.rows.length && ym(p.rows[0].date) <= m) { const w = p.rows.shift(); p.bal -= w.left >= w.due ? w.pr : Math.round(w.pr * w.left / w.due); if (!p.rows.length) { end = w.date > end ? w.date : end; if (!p.done) free += Math.round(w.due / p.per); p.done = 1; } }
    for (;;) { const t = P.filter(p => p.rows.length && p.known).sort((a, b) => b.eff - a.eff || a.bal - b.bal)[0]; if (!t || !k || pot < t.bal) break;
      const i = t.rows.reduce((a, w) => a + w.int, 0), d = m + '-01'; pot -= t.bal; saved += i; free += Math.round(t.rows[0].due / t.per); out.push({ id: t.id, name: t.name, m, pay: t.bal, saves: i, n: t.rows.length }); t.rows = []; t.bal = 0; t.done = 1; end = d > end ? d : end; }
  }
  return { steps: out, saved, was, last, end, n: P.length, dear: P.filter(p => p.known).sort((a, b) => b.eff - a.eff).map(p => ({ name: p.name, eff: p.eff })) };
}

const N = { payoff, LOOKS, FONTS, AL, english, toEn, demo, LIQ, PER, FIN, ADJ, parts, mk, dim, addDays, addMonths, diff, ym, eom, isDate, step, parseNum, toP, blank, planCalc, planState, planDate, payInterest, links, gamState, gamDate, isEgp, val, isLiq, effects, balances, netWorth, cardBills, cardState, nextDay, prevDay, events, liquid, forecast, safe, afford, cash, pnl, ratios, readSms, clean };
if (typeof module !== 'undefined' && module.exports) module.exports = N; else root.N = N;
})(typeof self !== 'undefined' ? self : this);
