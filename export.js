/* Excel, PDF and calendar files, all made on the phone */

(function (root) {
'use strict';
const N = root.N || require('./engine.js');
const enc = new TextEncoder();
const X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TYPE = { bank: 'Bank', cash: 'Cash', wallet: 'Mobile wallet', card: 'Credit card', fx: 'Currency', gold: 'Gold', cert: 'Certificate', person: 'Loan between people' };
const GRP = { pay: 'Salary', inc: 'Other income', gget: 'Circle payout', own: 'Owed to you and loans', card: 'Card bills', plan: 'Instalments', gam: 'Circle payments', bill: 'Bills and commitments', live: 'Living costs' };
const TX = { exp: 'Spent', inc: 'Income', xfer: 'Transfer', pay: 'Instalment', settle: 'Settle early', gpay: 'Circle payments', gget: 'Circle payout', adj: 'Check difference', buy: 'Bought on instalments', draw: 'Loan received' };


const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const out = [], dir = []; let off = 0;
  const now = new Date(), dt = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(), tm = (now.getHours() << 11) | (now.getMinutes() << 5);
  for (const [name, txt] of files) {
    const n = enc.encode(name), d = enc.encode(txt), c = crc(d), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    out.push(new Uint8Array(h.buffer), n, d);
    const e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x800, true); e.setUint16(12, tm, true); e.setUint16(14, dt, true); e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, n.length, true); e.setUint32(42, off, true);
    dir.push(new Uint8Array(e.buffer), n); off += 30 + n.length + d.length;
  }
  const size = dir.reduce((a, b) => a + b.length, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, size, true); z.setUint32(16, off, true);
  return join([...out, ...dir, new Uint8Array(z.buffer)]);
}
function join(a) { const r = new Uint8Array(a.reduce((q, b) => q + b.length, 0)); let o = 0; for (const b of a) { r.set(b, o); o += b.length; } return r; }


const col = i => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
const serial = d => N.diff('1899-12-30', d);
const FM = { money: '#,##0.00;[Red]-#,##0.00;"-"', date: 'yyyy-mm-dd', month: 'mm/yyyy', pct: '0.0%', pct2: '0.00%', int: '0', num: '#,##0.00' };
class Book {
  constructor() { this.sh = []; this.ss = new Map(); this.st = new Map(); this.fonts = []; this.fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']; this.xf = []; this.nf = new Map(); this.style({}); }
  idx(arr, x) { let i = arr.indexOf(x); return i < 0 ? arr.push(x) - 1 : i; }
  style(o) {
    const k = JSON.stringify(o); if (this.st.has(k)) return this.st.get(k);
    const f = this.idx(this.fonts, `<font>${o.b ? '<b/>' : ''}<sz val="${o.sz || 11}"/><color rgb="FF${o.c || '16233B'}"/><name val="Calibri"/><family val="2"/></font>`);
    const l = o.bg ? this.idx(this.fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${o.bg}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    let nf = 0; if (o.f) { const c = FM[o.f]; if (!this.nf.has(c)) this.nf.set(c, 164 + this.nf.size); nf = this.nf.get(c); }
    const br = o.line === 2 ? 2 : o.line ? 1 : 0;
    this.xf.push(`<xf numFmtId="${nf}" fontId="${f}" fillId="${l}" borderId="${br}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"${o.al ? ` horizontal="${o.al}"` : ''}${o.wrap ? ' wrapText="1"' : ''}/></xf>`);
    this.st.set(k, this.xf.length - 1); return this.xf.length - 1;
  }
  sheet(name, o) { const s = Object.assign({ name, rows: [], widths: [], merges: [], hts: {} }, o); this.sh.push(s); return s; }
  str(v) { v = X(v); if (!this.ss.has(v)) this.ss.set(v, this.ss.size); return this.ss.get(v); }
  cell(c, r, i) {
    if (c == null) return ''; if (typeof c !== 'object') c = { v: c };
    const ref = col(i) + (r + 1), s = this.style(c.s || {});
    if (c.v == null && !c.f) return `<c r="${ref}" s="${s}"/>`;
    const f = c.f ? `<f>${X(c.f)}</f>` : '';
    if (typeof c.v === 'number') return `<c r="${ref}" s="${s}">${f}<v>${c.v}</v></c>`;
    return c.f ? `<c r="${ref}" s="${s}" t="str">${f}<v>${X(c.v)}</v></c>` : `<c r="${ref}" s="${s}" t="s"><v>${this.str(c.v)}</v></c>`;
  }
  build(title) {
    const F = [], ct = [], rel = [], NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PR = 'http://schemas.openxmlformats.org/package/2006/relationships';
    let ch = 0; const names = [];
    this.sh.forEach((s, k) => {
      const W = s.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join(''), nc = s.widths.length;
      const rows = s.rows.map((r, i) => r ? `<row r="${i + 1}"${s.hts[i] ? ` ht="${s.hts[i]}" customHeight="1"` : ''}>${r.map((c, j) => this.cell(c, i, j)).join('')}</row>` : '').join('');
      const fz = s.freeze ? `<pane ySplit="${s.freeze}" topLeftCell="A${s.freeze + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>` : '';
      let dr = '';
      if (s.charts) {
        const id = k + 1; dr = `<drawing r:id="rId1"/>`; let an = '', dl = '';
        s.charts.forEach((c, q) => { ch++; dl += `<Relationship Id="rId${q + 1}" Type="${R}/chart" Target="../charts/chart${ch}.xml"/>`; F.push([`xl/charts/chart${ch}.xml`, H + chartXml(c)]); ct.push(`<Override PartName="/xl/charts/chart${ch}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`);
          an += `<xdr:twoCellAnchor><xdr:from><xdr:col>${c.at[0]}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${c.at[1]}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${c.at[2]}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${c.at[3]}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${q + 2}" name="Chart ${q + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId${q + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`; });
        F.push([`xl/drawings/drawing${id}.xml`, `${H}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${R}">${an}</xdr:wsDr>`], [`xl/drawings/_rels/drawing${id}.xml.rels`, `${H}<Relationships xmlns="${PR}">${dl}</Relationships>`], [`xl/worksheets/_rels/sheet${id}.xml.rels`, `${H}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/drawing" Target="../drawings/drawing${id}.xml"/></Relationships>`]);
        ct.push(`<Override PartName="/xl/drawings/drawing${id}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
      }
      if (s.freeze) names.push(`<definedName name="_xlnm.Print_Titles" localSheetId="${k}">'${s.name}'!$${s.freeze}:$${s.freeze}</definedName>`);
      F.push([`xl/worksheets/sheet${k + 1}.xml`, `${H}<worksheet ${NS} xmlns:r="${R}"><sheetPr><tabColor rgb="FF${s.tab || '0D6A4B'}"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${col(nc - 1)}${Math.max(1, s.rows.length)}"/><sheetViews><sheetView showGridLines="0"${k ? '' : ' tabSelected="1"'} workbookViewId="0">${fz}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/><cols>${W}</cols><sheetData>${rows}</sheetData>${s.merges.length ? `<mergeCells count="${s.merges.length}">${s.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${s.land ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;C&amp;P / &amp;N</oddFooter></headerFooter>${dr}</worksheet>`]);
      ct.push(`<Override PartName="/xl/worksheets/sheet${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`); rel.push(`<Relationship Id="rId${k + 1}" Type="${R}/worksheet" Target="worksheets/sheet${k + 1}.xml"/>`);
    });
    const n = this.sh.length, bd = c => `<border><left style="thin"><color rgb="FF${c}"/></left><right style="thin"><color rgb="FF${c}"/></right><top style="thin"><color rgb="FF${c}"/></top><bottom style="thin"><color rgb="FF${c}"/></bottom><diagonal/></border>`;
    const styles = `${H}<styleSheet ${NS}><numFmts count="${this.nf.size}">${[...this.nf].map(([c, i]) => `<numFmt numFmtId="${i}" formatCode="${X(c)}"/>`).join('')}</numFmts><fonts count="${this.fonts.length}">${this.fonts.join('')}</fonts><fills count="${this.fills.length}">${this.fills.join('')}</fills><borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>${bd('C5D0D6')}<border><left/><right/><top style="thin"><color rgb="FF16233B"/></top><bottom style="double"><color rgb="FF16233B"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${this.xf.length}">${this.xf.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    const iso = new Date().toISOString().slice(0, 19) + 'Z';
    return zip([['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${ct.join('')}</Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
      ['docProps/core.xml', `${H}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created></cp:coreProperties>`],
      ['xl/workbook.xml', `${H}<workbook ${NS} xmlns:r="${R}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${this.sh.map((s, i) => `<sheet name="${X(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${names.length ? `<definedNames>${names.join('')}</definedNames>` : ''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${PR}">${rel.join('')}<Relationship Id="rId${n + 1}" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId${n + 2}" Type="${R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`],
      ['xl/styles.xml', styles], ['xl/sharedStrings.xml', `${H}<sst ${NS} count="${this.ss.size}" uniqueCount="${this.ss.size}">${[...this.ss.keys()].map(v => `<si><t xml:space="preserve">${v}</t></si>`).join('')}</sst>`], ...F]);
  }
}
function chartXml(c) {
  const pts = (a, s) => `<c:ptCount val="${a.length}"/>${a.map((v, i) => `<c:pt idx="${i}"><c:v>${s ? X(v) : v}</c:v></c:pt>`).join('')}`, tx = '<a:defRPr sz="900"><a:solidFill><a:srgbClr val="16233B"/></a:solidFill></a:defRPr>';
  const ser = c.ser.map((s, i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>${X(s.nameRef)}</c:f><c:strCache>${pts([s.name], 1)}</c:strCache></c:strRef></c:tx><c:spPr><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/><c:cat><c:numRef><c:f>${X(c.catRef)}</c:f><c:numCache><c:formatCode>mm/yyyy</c:formatCode>${pts(c.cat)}</c:numCache></c:numRef></c:cat><c:val><c:numRef><c:f>${X(s.ref)}</c:f><c:numCache><c:formatCode>#,##0</c:formatCode>${pts(s.val)}</c:numCache></c:numRef></c:val></c:ser>`).join('');
  return `<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-US" sz="1200" b="1"/><a:t>${X(c.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ser}<c:gapWidth val="60"/><c:axId val="111"/><c:axId val="112"/></c:barChart><c:catAx><c:axId val="111"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="mm/yyyy" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:txPr><a:bodyPr/><a:p><a:pPr>${tx}</a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr><c:crossAx val="112"/><c:crosses val="autoZero"/></c:catAx><c:valAx><c:axId val="112"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="DDE4E8"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:p><a:pPr>${tx}</a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr><c:crossAx val="111"/><c:crosses val="autoZero"/></c:valAx></c:plotArea>${c.ser.length > 1 ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>' : ''}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
}


const safeKey = t => String(t || '').replace(/[*?~"]/g, ' ').replace(/^[\s=<>]+/, '').trim() || '-';
function xlsx(s0, today) {
  const one = {}, ky = c => { const k = safeKey(c), l = k.toLowerCase(); return one[l] || (one[l] = k); }, s = { ...s0, tx: s0.tx.map(t => t.cat ? { ...t, cat: ky(t.cat) } : t), bud: Object.fromEntries(Object.entries(s0.bud).map(([k, v]) => [ky(k), v])) };
  const B = new Book(), m = v => v / 100, L = N.links(s), nw = N.netWorth(s), fc = N.forecast(s, today), sf = N.safe(s, today), ra = N.ratios(s, today), evs = N.events(s, today, fc.end);
  const lab = {}, used = new Set(); for (const a of [...s.acc, ...s.plan, ...s.gam]) { const n0 = safeKey(a.name); let n = n0, i = 2; while (used.has(n.toLowerCase())) n = n0 + ' ' + i++; used.add(n.toLowerCase()); lab[a.id] = n; }
  const A = {}; for (const a of s.acc) A[a.id] = a;
  const hd = { b: 1, c: 'FFFFFF', bg: '0B3D91', line: 1, al: 'center', wrap: 1 }, tl = { line: 1 }, mo = { line: 1, f: 'money' }, inp = { line: 1, f: 'money', c: '0000FF' }, dt = { line: 1, f: 'date', al: 'center' }, tot = { b: 1, line: 2, f: 'money', bg: 'EAF0FA' }, tt = { b: 1, line: 2, bg: 'EAF0FA' }, ce = { line: 1, al: 'center' };
  const T = (v, st) => ({ v, s: st }), F = (f, v, st) => ({ f, v, s: st }), title = (sh, t, sub) => { sh.rows.push([T(t, { b: 1, sz: 16 })], [T(sub || '', { c: '5B6B7B' })], []); sh.hts[0] = 27; }, head = (sh, a) => { sh.rows.push(a.map(x => T(x, hd))); sh.hts[sh.rows.length - 1] = 32; sh.freeze = sh.rows.length; };
  const sum = (sh, c, a, b) => b < a ? null : `SUM(${col(c)}${a}:${col(c)}${b})`;
  const S1 = B.sheet('Summary', { widths: [38, 20, 4, 14, 18, 18], tab: 'C4202F' }), S2 = B.sheet('Accounts', { widths: [30, 24, 16, 16, 16, 12, 18, 10], land: 1 }), S3 = B.sheet('Forecast', { widths: [11, 15, 14, 14, 13, 14, 14, 13, 13, 14, 13, 13, 15, 15], land: 1 }), S4 = B.sheet('Schedule', { widths: [13, 11, 30, 24, 15, 15, 15, 20], land: 1 }), S5 = B.sheet('Instalments', { widths: [24, 18, 15, 13, 9, 9, 15, 15, 11, 12, 13], land: 1 }), S6 = B.sheet('Instalment schedule', { widths: [24, 7, 13, 15, 14, 14, 14, 15, 14, 14, 14], land: 1 }), S7 = B.sheet('Income and spending', { widths: [28, ...Array(12).fill(12), 14, 14], land: 1 }), S8 = B.sheet('Transactions', { widths: [13, 11, 15, 24, 9, 22, 28, 15, 15], land: 1 }), S9 = B.sheet('Checks', { widths: [46, 18, 18, 14, 12], tab: 'C4202F' });
  const stamp = 'As of ' + today + ', amounts in Egyptian pounds';

  
  title(S8, 'Transactions', stamp); head(S8, ['Date', 'Month', 'Type', 'Account', 'Item', 'Category', 'Note', 'Amount in account currency', 'Effect on income']);
  const cache = {}, t0 = S8.rows.length + 1, txs = [...s.tx].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0), cell = N.parts;
  const pl = t => { const one = N.pnl({ ...s, tx: [t] }, t.date, t.date); return one; };
  const mStart = {}; let r8 = t0;
  for (const t of txs) {
    let side = '', cat = t.cat || '', v = 0;
    if (t.t === 'pay' || t.t === 'settle') { v = -N.payInterest(s, t, cache); side = 'Spent'; cat = N.FIN; } else if (['exp', 'buy', 'inc', 'adj'].includes(t.t)) { const p = pl(t); v = p.net; side = t.t === 'inc' && !t.ref || t.t === 'adj' && t.amt > 0 ? 'Income' : 'Spent'; cat = t.t === 'adj' ? N.ADJ : t.cat || 'Uncategorised'; }
    let ef = N.effects(t); if (!ef.length) ef = [[t.acc, 0]];
    ef.forEach(([k, x], i) => { S8.rows.push([T(serial(t.date), dt), F(`DATE(YEAR(A${r8}),MONTH(A${r8}),1)`, serial(t.date.slice(0, 8) + '01'), { ...dt, f: 'month' }), T(TX[t.t], tl), T(lab[k], tl), T(i || !v ? '' : side, ce), T(i || !v ? '' : cat, tl), T(t.note || (t.src ? lab[t.src] || '' : ''), tl), T(m(x), inp), T(i ? 0 : m(v), mo)]); r8++; });
  }
  const t1 = Math.max(r8 - 1, t0), rg = c => `'Transactions'!$${c}$${t0}:$${c}$${t1}`;

  
  title(S2, 'Accounts and net worth', stamp); head(S2, ['Account', 'Type', 'Opening balance', 'Net entries', 'Balance', 'Price', 'Value in EGP', 'In hand']);
  const a0 = S2.rows.length + 1, aRow = {};
  for (const a of s.acc) { const r = S2.rows.length + 1, b = nw.bal[a.id], e = N.isEgp(a); aRow[a.id] = r; S2.rows.push([T(lab[a.id], tl), T(TYPE[a.type] + (a.unit ? ' ' + a.unit : ''), tl), T(m(a.open), inp), F(`SUMIFS(${rg('H')},${rg('D')},A${r})`, m(b - a.open), mo), F(`C${r}+D${r}`, m(b), mo), T(e ? 1 : a.price, { ...inp }), F(`ROUND(E${r}*F${r},2)`, m(N.val(a, b)), mo), T(N.isLiq(a) ? 'Yes' : '', ce)]); }
  const a1 = Math.max(S2.rows.length, a0); if (!s.acc.length) S2.rows.push([T('No accounts', tl)]);
  const rA = S2.rows.length + 1; S2.rows.push([T('Total accounts', tt), T('', tt), T('', tt), T('', tt), T('', tt), T('', tt), F(`SUM(G${a0}:G${a1})`, m(s.acc.reduce((q, a) => q + N.val(a, nw.bal[a.id]), 0)), tot), T('', tt)]);
  const pLast = Math.max(4, 3 + s.plan.length), rP = rA + 1; S2.rows.push([T('Less: principal left on instalments and loans', tl), , , , , , F(`-SUM('Instalments'!H4:H${pLast})`, m(nw.by.plan || 0), mo)]);
  const rG = rA + 2; S2.rows.push([T('Savings circles (paid less collected)', tl), , , , , , T(m(nw.by.gam || 0), inp)]);
  const rN = rA + 3; S2.rows.push([T('Net worth', tt), T('', tt), T('', tt), T('', tt), T('', tt), T('', tt), F(`G${rA}+G${rP}+G${rG}`, m(nw.net), tot), T('', tt)]);
  const liqF = `SUMIFS('Accounts'!$G$${a0}:$G$${a1},'Accounts'!$H$${a0}:$H$${a1},"Yes")`;

  
  title(S5, 'Instalments and loans', stamp); S5.rows.pop(); head(S5, ['Item', 'Paid from', 'Amount financed', 'Instalment', 'Number', 'Paid', 'Left to pay', 'Principal now', 'Period rate', 'True yearly rate', 'Last instalment']);
  title(S6, 'Every instalment', stamp); S6.rows.pop(); head(S6, ['Item', 'No.', 'Date', 'Principal before', 'Due', 'Interest and fees', 'Principal paid', 'Principal after', 'Paid', 'Left', 'Principal cleared']);
  let schedOk = [];
  for (const p of s.plan) {
    const c = N.planState(s, p, L), r5 = S5.rows.length + 1, f0 = S6.rows.length + 1, f1 = f0 + p.n - 1;
    c.rows.forEach((w, i) => { const r = S6.rows.length + 1, end = i === p.n - 1, got = c.closed && c.preSettle != null ? w.due : w.got, prp = got >= w.due ? w.pr : Math.round(w.pr * got / w.due);
      S6.rows.push([T(lab[p.id], tl), T(i + 1, ce), T(serial(w.date), dt), i ? F(`H${r - 1}`, m(w.open), mo) : F(`'Instalments'!C${r5}`, m(w.open), mo), T(m(w.due), inp), end ? F(`E${r}-D${r}`, m(w.int), mo) : F(`ROUND(D${r}*'Instalments'!$I$${r5},2)`, m(w.int), mo), F(`E${r}-F${r}`, m(w.pr), mo), F(`D${r}-G${r}`, m(w.close), mo), T(m(got), inp), F(`E${r}-I${r}`, m(w.due - got), mo), F(`IF(I${r}>=E${r},G${r},ROUND(G${r}*I${r}/E${r},2))`, m(prp), mo)]); });
    S5.rows.push([T(lab[p.id], tl), T(lab[p.acc], tl), T(m(c.fin), inp), T(m(p.inst), inp), T(p.n, ce), F(`COUNTIF('Instalment schedule'!J${f0}:J${f1},0)`, c.preSettle != null ? p.n : c.paidN, ce), F(`SUM('Instalment schedule'!J${f0}:J${f1})`, m(c.left), mo), F(`C${r5}-SUM('Instalment schedule'!K${f0}:K${f1})`, m(c.liab), mo), T(c.r, { ...ce, f: 'pct2', c: '0000FF' }), F(`(1+I${r5})^${12 / N.PER[p.freq]}-1`, c.eff, { ...ce, f: 'pct' }), F(`'Instalment schedule'!C${f1}`, serial(c.rows[p.n - 1].date), dt)]);
    schedOk.push(f1);
  }
  if (!s.plan.length) { S5.rows.push([T('No instalments', tl)]); S6.rows.push([T('No instalments', tl)]); }

  
  title(S4, 'Every date in 12 months', stamp); S4.rows.pop(); head(S4, ['Date', 'Month paid', 'Details', 'Type', 'In', 'Out', 'On a card', 'Status']);
  const e0 = S4.rows.length + 1;
  for (const e of evs) { const cash = e.cash, r = S4.rows.length + 1; S4.rows.push([T(serial(e.date), dt), T(serial(e.eff.slice(0, 8) + '01'), { ...dt, f: 'month' }), T(e.name + (e.of ? ` ${e.idx} of ${e.of}` : ''), tl), T(GRP[e.grp], tl), T(cash && e.dir === 'in' ? m(e.amt) : 0, inp), T(cash && e.dir === 'out' ? m(e.amt) : 0, inp), T(cash ? 0 : m(e.amt), inp), T(e.late ? 'Overdue' : e.onCard ? 'On a card statement' : !cash ? 'Not cash' : '', ce)]); }
  if (!evs.length) S4.rows.push([T(serial(today), dt), T(serial(today.slice(0, 8) + '01'), dt), T('Nothing scheduled', tl), T('', tl), T(0, mo), T(0, mo), T(0, mo)]);
  const e1 = S4.rows.length, ev = c => `'Schedule'!$${c}$${e0}:$${c}$${e1}`;

  
  title(S3, '12-month forecast', stamp); const lvR = 3; S3.rows[2] = [T('Living costs a month', { b: 1 }), , T(m(s.set.living), { ...inp })];
  const ins = ['pay', 'inc', 'gget', 'own'], outs = ['card', 'plan', 'gam', 'bill', 'own'];
  head(S3, ['Month', 'Start of month', ...ins.map(g => g === 'own' ? 'Owed to you' : GRP[g]), ...outs.map(g => g === 'own' ? 'Loans you owe' : GRP[g]), 'Living costs', 'End of month', 'Lowest in month']);
  const f0 = S3.rows.length + 1; const [ty, tm, td] = N.parts(today);
  fc.months.forEach((M, i) => { const r = f0 + i, g = (k, d) => M.ev.filter(e => e.grp === k && e.dir === d).reduce((q, e) => q + e.amt, 0), row = [T(serial(M.m + '-01'), { ...dt, f: 'month' }), i ? F(`M${r - 1}`, m(M.open), mo) : F(liqF, m(M.open), mo)];
    ins.forEach(k => row.push(F(`SUMIFS(${ev('E')},${ev('B')},$A${r},${ev('D')},"${GRP[k]}")`, m(g(k, 'in')), mo))); outs.forEach(k => row.push(F(`SUMIFS(${ev('F')},${ev('B')},$A${r},${ev('D')},"${GRP[k]}")`, m(g(k, 'out')), mo)));
    row.push(i ? F('$C$3', m(M.g.live || 0), mo) : F(`ROUND($C$3*${N.dim(ty, tm) - td + 1}/${N.dim(ty, tm)},2)`, m(M.g.live || 0), mo), F(`B${r}+SUM(C${r}:F${r})-SUM(G${r}:L${r})`, m(M.close), { ...mo, b: 1 }), T(m(M.min), inp)); S3.rows.push(row); });
  const f1 = S3.rows.length, trow = [T('Total', tt), T('', tt)]; for (let c = 2; c < 12; c++) trow.push(F(`SUM(${col(c)}${f0}:${col(c)}${f1})`, S3.rows.slice(f0 - 1, f1).reduce((q, r) => q + r[c].v, 0), tot)); trow.push(T('', tt), F(`MIN(N${f0}:N${f1})`, m(fc.min.bal), tot)); S3.rows.push(trow);
  const cats12 = fc.months.map(x => +x.m.slice(5) + '/' + x.m.slice(0, 4));
  S3.charts = [{ title: 'Balance at the end of each month', at: [0, f1 + 2, 14, f1 + 18], catRef: `'Forecast'!$A$${f0}:$A$${f1}`, cat: fc.months.map(x => serial(x.m + '-01')), ser: [{ name: 'End of month', nameRef: `'Forecast'!$M$${f0 - 1}`, ref: `'Forecast'!$M$${f0}:$M$${f1}`, val: fc.months.map(x => m(x.close)), color: '0B3D91' }] }];

  
  title(S7, 'Income and spending', stamp); S7.rows.pop(); const ms = Array.from({ length: 12 }, (_, i) => N.addMonths(today.slice(0, 8) + '01', i - 11)), P = ms.map(x => N.pnl(s, x, N.eom(x)));
  S7.rows.push([T('Item', hd), ...ms.map(x => T(serial(x), { ...hd, f: 'month' })), T('Total', hd), T('Monthly budget', hd)]); S7.freeze = S7.rows.length; const hr = S7.rows.length; S7.hts[hr - 1] = 26;
  const block = (side, key, sign) => { const names = [...new Set(P.flatMap(p => Object.keys(p[key])))].sort(); const b0 = S7.rows.length + 1;
    for (const n of names) { const r = S7.rows.length + 1, vs = P.map(p => m(p[key][n] || 0)); S7.rows.push([T(n, tl), ...vs.map((v, i) => F(`${sign}SUMIFS(${rg('I')},${rg('E')},"${side}",${rg('F')},$A${r},${rg('B')},${col(i + 1)}$${hr})`, v, mo)), F(`SUM(B${r}:M${r})`, vs.reduce((a, b) => a + b, 0), { ...mo, b: 1 }), key === 'exp' && s.bud[n] ? T(m(s.bud[n]), inp) : T('', tl)]); }
    if (!names.length) S7.rows.push([T('No ' + side, tl), ...Array(13).fill(0).map(() => T(0, mo)), T('', tl)]);
    const b1 = S7.rows.length, k = key === 'inc' ? 'tin' : 'tex', vs = P.map(p => m(p[k])); S7.rows.push([T('Total ' + side.toLowerCase(), tt), ...[...vs, vs.reduce((a, b) => a + b, 0)].map((v, i) => F(sum(S7, i + 1, b0, b1), v, tot)), T('', tt)]); return S7.rows.length; };
  const ri = block('Income', 'inc', ''), re = block('Spent', 'exp', '-'), nets = P.map(p => m(p.net)); S7.rows.push([T('Income less spending', tt), ...[...nets, nets.reduce((a, b) => a + b, 0)].map((v, i) => F(`${col(i + 1)}${ri}-${col(i + 1)}${re}`, v, tot)), T('', tt)]);
  const rl = S7.rows.length; S7.charts = [{ title: 'Income and spending by month', at: [0, rl + 1, 10, rl + 17], catRef: `'Income and spending'!$B$${hr}:$M$${hr}`, cat: ms.map(serial), ser: [{ name: 'Total income', nameRef: `'Income and spending'!$A$${ri}`, ref: `'Income and spending'!$B$${ri}:$M$${ri}`, val: P.map(p => m(p.tin)), color: '0B3D91' }, { name: 'Total spending', nameRef: `'Income and spending'!$A$${re}`, ref: `'Income and spending'!$B$${re}:$M$${re}`, val: P.map(p => m(p.tex)), color: 'C4202F' }] }];

  
  title(S1, (s.set.nm || 'Millim') + (s.set.name ? ', ' + s.set.name : ''), stamp); const kv = (k, c, b) => S1.rows.push([T(k, b ? tt : tl), c]);
  S1.rows.push([T('Where you stand', hd), T('', hd)]); S1.merges.push('A4:B4');
  kv('Net worth', F(`'Accounts'!G${rN}`, m(nw.net), tot), 1); kv('In hand (bank, cash and wallets)', F(liqF, m(sf.liq), mo)); kv('Principal on instalments and loans', F(`SUM('Instalments'!H4:H${pLast})`, m(-(nw.by.plan || 0)), mo)); kv('Instalments left to pay', F(`SUM('Instalments'!G4:G${pLast})`, m(ra.left), mo));
  S1.rows.push([]); S1.rows.push([T(sf.wait ? 'Until ' + sf.latePay.name + ' arrives' : sf.payday ? 'Until payday ' + sf.payday : 'The next 30 days', hd), T('', hd)]); S1.merges.push('A10:B10');
  const k0 = S1.rows.length + 1; kv('In hand', F('B6', m(sf.liq), mo)); kv('Less: due before then', T(m(sf.due), inp)); kv('Less: reserve', T(m(sf.buffer), inp)); kv('Less: set aside for goals', T(m(sf.kept), inp)); kv('Less: held for a tight month ahead', T(m(sf.hold), inp)); kv('Safe to spend', F(`B${k0}-SUM(B${k0 + 1}:B${k0 + 4})`, m(sf.left), tot), 1);
  S1.rows.push([]); S1.rows.push([T('12 months ahead', hd), T('', hd)]); S1.merges.push(`A${S1.rows.length}:B${S1.rows.length}`);
  kv('Lowest balance', F(`MIN('Forecast'!N${f0}:N${f1})`, m(fc.min.bal), mo)); kv('On', T(serial(fc.min.date), dt)); kv('Balance after 12 months', F(`'Forecast'!M${f1}`, m(fc.months[11].close), mo));
  kv('Instalments next month', T(m(ra.inst), inp)); kv('Regular monthly income', T(m(ra.income), inp)); { const r = S1.rows.length; kv('Instalments as a share of income', F(`IF(B${r}=0,0,B${r - 1}/B${r})`, ra.dsr || 0, { ...tl, f: 'pct' })); }

  
  title(S9, 'Checks: this file’s formulas against the app', stamp); S9.rows.pop(); head(S9, ['Item', 'From this file', 'From the app', 'Difference:', 'Millim']);
  const ck = (n, f, v) => { const r = S9.rows.length + 1; S9.rows.push([T(n, tl), F(f, m(v), mo), T(m(v), inp), F(`ROUND(B${r}-C${r},2)`, 0, mo), F(`IF(ABS(D${r})<0.05,"OK","Look into it")`, 'OK', { ...ce, b: 1 })]); };
  for (const a of s.acc) ck('The balance of ' + lab[a.id], `'Accounts'!E${aRow[a.id]}`, nw.bal[a.id]);
  ck('Net worth', `'Accounts'!G${rN}`, nw.net); ck('Instalments left', `SUM('Instalments'!G4:G${pLast})`, ra.left); fc.months.forEach((M, i) => ck('End of month ' + cats12[i], `'Forecast'!M${f0 + i}`, M.close)); ck('Spending in the last 12 months', `'Income and spending'!N${re}`, P.reduce((q, p) => q + p.tex, 0)); schedOk.forEach((r, i) => ck('Schedule closes: ' + lab[s.plan[i].id], `'Instalment schedule'!H${r}`, 0));
  return B.build((s.set.nm || 'Millim') + ' ' + today);
}

const JOIN = {}; 
(() => { const two = 'آأؤإاةدذرزوى'; let c = 0xfe80; for (const ch of 'ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي') { if (ch === 'ء') { JOIN[ch] = [c]; c++; } else if (two.includes(ch)) { JOIN[ch] = [c, c + 1]; c += 2; } else { JOIN[ch] = [c, c + 1, c + 2, c + 3]; c += 4; } } })();
const LAM = { 'آ': 0xfef5, 'أ': 0xfef7, 'إ': 0xfef9, 'ا': 0xfefb };
const isAr = c => /[\u0621-\u065f\u0670-\u06ef\u06fa-\u06ff]/.test(c);
function shape(w) { 
  const a = [...w].filter(c => !/[\u064b-\u065f\u0670\u0640]/.test(c) || c === 'ـ'), out = []; let prev = false;
  for (let i = 0; i < a.length; i++) {
    const c = a[i], n = a[i + 1], j = JOIN[c];
    if (c === 'ل' && LAM[n]) { out.push([LAM[n] + (prev ? 1 : 0), c + n]); prev = false; i++; continue; }
    if (c === 'ـ') { out.push([0x640, c]); prev = true; continue; }
    if (!j) { out.push([c.codePointAt(0), c]); prev = false; continue; }
    const next = n && (JOIN[n] && n !== 'ء' || n === 'ـ') && j.length === 4;
    out.push([j[prev && j.length > 1 ? (next ? 3 : 1) : (next ? 2 : 0)], c]); prev = !!next;
  } return out;
}
function visual(str) { 
  const cs = [...String(str)], cls = cs.map(c => isAr(c) ? 'R' : /[0-9A-Za-z\u0660-\u0669\u00c0-\u024f@#$&_]/.test(c) ? 'L' : 'N');
  const digit = c => /[0-9\u0660-\u0669]/.test(c || ''), runs = []; let i = 0, r = '';
  const flush = () => { if (r) runs.push(['R', r]); r = ''; };
  while (i < cs.length) {
    const sign = /[-−+]/.test(cs[i]) && digit(cs[i + 1]) && (i === 0 || /[\s(]/.test(cs[i - 1]));
    if (cls[i] !== 'L' && !sign) { r += cs[i++]; continue; }
    flush(); let k = i + 1; while (k < cs.length && follow(k)) k++; runs.push(['L', cs.slice(i, k).join('')]); i = k;
  } flush();
  function follow(k) { if (cls[k] === 'L') return true; if (cls[k] === 'R') return false; if (/[%٪]/.test(cs[k]) && /[0-9\u0660-\u0669]/.test(cs[k - 1])) return true; let q = k; while (q < cs.length && cls[q] === 'N') q++; return q < cs.length && cls[q] === 'L' && !/[()«»،؛]/.test(cs.slice(k, q).join('')); }
  const out = []; const MIR = { '(': ')', ')': '(', '«': '»', '»': '«', '[': ']', ']': '[', '<': '>', '>': '<' };
  for (const [t, x] of runs.reverse()) if (t === 'L') for (const c of x) out.push([c.codePointAt(0), c]); else { const seg = x.split(/([^\u0621-\u06ff])/), g = []; for (const w of seg) if (w) isAr(w[0]) || w[0] === 'ـ' ? g.push(...shape(w)) : g.push([(MIR[w] || w).codePointAt(0), w]); out.push(...g.reverse()); }
  return out;
}
/* English line that may hold Arabic names: each Arabic stretch is shaped and turned round on its own */
function latin(str) { const out = []; for (const p of String(str).split(/([\u0600-\u06ff](?:[\u0600-\u06ff\s]*[\u0600-\u06ff])?)/)) if (p) isAr(p[0]) ? out.push(...visual(p)) : out.push(...[...p].map(c => [c.codePointAt(0), c])); return out; }
function ttf(buf) {
  const d = new DataView(buf), n = d.getUint16(4), T = {}; for (let i = 0; i < n; i++) { const o = 12 + i * 16; T[String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3))] = d.getUint32(o + 8); }
  const em = d.getUint16(T.head + 18), bb = [0, 2, 4, 6].map(k => Math.round(d.getInt16(T.head + 36 + k) * 1000 / em)), asc = d.getInt16(T.hhea + 4) * 1000 / em, desc = d.getInt16(T.hhea + 6) * 1000 / em, nh = d.getUint16(T.hhea + 34), ng = d.getUint16(T.maxp + 4), adv = g => d.getUint16(T.hmtx + 4 * Math.min(g, nh - 1)) * 1000 / em;
  let c = 0; for (let i = 0; i < d.getUint16(T.cmap + 2); i++) { const o = T.cmap + d.getUint32(T.cmap + 8 + i * 8); if (d.getUint16(o) === 4) c = o; }
  const sc = d.getUint16(c + 6) / 2, map = {}; for (let i = 0; i < sc; i++) { const e = d.getUint16(c + 14 + i * 2), s = d.getUint16(c + 16 + sc * 2 + i * 2), dl = d.getInt16(c + 16 + sc * 4 + i * 2), ro = c + 16 + sc * 6 + i * 2, r = d.getUint16(ro); for (let k = s; k <= e && k < 0xffff; k++) { let g = r ? d.getUint16(ro + r + (k - s) * 2) : (k + dl) & 0xffff; if (r && g) g = (g + dl) & 0xffff; if (g) map[k] = g; } }
  return { buf: new Uint8Array(buf), map, adv, bb, asc, desc, ng, used: new Map() };
}
const hex = n => n.toString(16).padStart(4, '0'), f2 = n => (Math.round(n * 100) / 100).toString();
class Pdf {
  constructor(fonts) { this.F = {}; for (const k in fonts) this.F[k] = ttf(fonts[k]); this.pages = []; this.W = 595.28; this.H = 841.89; }
  page() { this.c = []; this.pages.push(this.c); }
  rgb(h, s) { return [0, 2, 4].map(i => f2(parseInt(h.substr(i, 2), 16) / 255)).join(' ') + (s ? ' RG' : ' rg'); }
  rect(x, y, w, h, c) { this.c.push(`${this.rgb(c)} ${f2(x)} ${f2(this.H - y - h)} ${f2(w)} ${f2(h)} re f`); }
  line(x1, y1, x2, y2, c, w) { this.c.push(`${this.rgb(c, 1)} ${w || .6} w ${f2(x1)} ${f2(this.H - y1)} m ${f2(x2)} ${f2(this.H - y2)} l S`); }
  run(t, f) { const F = this.F[f || 'text']; return latin(t).map(([u, o]) => { const g = F.map[u] || (u > 0xfe00 ? 0 : 0); if (!g) return null; F.used.set(g, o); return g; }).filter(g => g); }
  width(t, z, f) { const F = this.F[f || 'text']; return this.run(t, f).reduce((q, g) => q + F.adv(g), 0) * z / 1000; }
  fit(t, z, w, f) { t = String(t); if (this.width(t, z, f) <= w) return t; let a = [...t]; while (a.length > 1 && this.width(a.join('') + '..', z, f) > w) a.pop(); return a.join('').trim() + '..'; }
  text(t, x, y, o) { o = o || {}; const z = o.z || 10, g = this.run(t, o.f), F = this.F[o.f || 'text'], w = g.reduce((q, k) => q + F.adv(k), 0) * z / 1000, X0 = o.al === 'c' ? x - w / 2 : o.al === 'r' ? x - w : x; if (g.length) this.c.push(`BT ${this.rgb(o.c || '1A1F2B')} /${o.f || 'text'} ${z} Tf ${f2(X0)} ${f2(this.H - y)} Td <${g.map(hex).join('')}> Tj ET`); return w; }
  out(title) {
    const ob = [], add = x => ob.push(x), names = Object.keys(this.F), np = this.pages.length; add('<</Type/Catalog/Pages 2 0 R/Lang(en)/ViewerPreferences<</DisplayDocTitle true>>>>'); add(null);
    const fr = {}; for (const k of names) {
      const F = this.F[k], id = ob.length + 1; fr[k] = id; const gs = [...F.used.keys()].sort((a, b) => a - b);
      const u = s => [...s].map(c => { const q = c.codePointAt(0); return q > 0xffff ? hex(0xfffd) : hex(q); }).join(''); let cm = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def 1 begincodespacerange <0000> <ffff> endcodespacerange\n'; for (let i = 0; i < gs.length; i += 100) { const p = gs.slice(i, i + 100); cm += `${p.length} beginbfchar\n${p.map(g => `<${hex(g)}> <${u(F.used.get(g))}>`).join('\n')}\nendbfchar\n`; } cm += 'endcmap CMapName currentdict /CMap defineresource pop end end';
      add(`<</Type/Font/Subtype/Type0/BaseFont/${k}/Encoding/Identity-H/DescendantFonts[${id + 1} 0 R]/ToUnicode ${id + 4} 0 R>>`);
      add(`<</Type/Font/Subtype/CIDFontType2/BaseFont/${k}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${id + 2} 0 R/CIDToGIDMap/Identity/W[${gs.map(g => `${g}[${Math.round(F.adv(g))}]`).join(' ')}]>>`);
      add(`<</Type/FontDescriptor/FontName/${k}/Flags 4/FontBBox[${F.bb.join(' ')}]/ItalicAngle 0/Ascent ${Math.round(F.asc)}/Descent ${Math.round(F.desc)}/CapHeight 700/StemV 80/FontFile2 ${id + 3} 0 R>>`);
      add({ d: `<</Length ${F.buf.length}/Length1 ${F.buf.length}>>`, b: F.buf }); const cb = enc.encode(cm); add({ d: `<</Length ${cb.length}>>`, b: cb });
    }
    const kids = []; for (const c of this.pages) { const b = enc.encode(c.join('\n')); add({ d: `<</Length ${b.length}>>`, b }); kids.push(ob.length + 1); add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${this.W} ${this.H}]/Resources<</Font<<${names.map(k => `/${k} ${fr[k]} 0 R`).join('')}>>>>/Contents ${ob.length} 0 R>>`); }
    ob[1] = `<</Type/Pages/Count ${np}/Kids[${kids.map(k => k + ' 0 R').join(' ')}]>>`; add(`<</Title<feff${[...title].map(c => hex(c.charCodeAt(0))).join('')}>>>`);
    const ps = [enc.encode('%PDF-1.7\n'), new Uint8Array([37, 226, 227, 207, 211, 10])]; let off = 15; const xr = []; ob.forEach((o, i) => { xr.push(off); const a = typeof o === 'string' ? [enc.encode(`${i + 1} 0 obj\n${o}\nendobj\n`)] : [enc.encode(`${i + 1} 0 obj\n${o.d}\nstream\n`), o.b, enc.encode('\nendstream\nendobj\n')]; for (const p of a) { ps.push(p); off += p.length; } });
    ps.push(enc.encode(`xref\n0 ${ob.length + 1}\n0000000000 65535 f \n${xr.map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${ob.length + 1}/Root 1 0 R/Info ${ob.length} 0 R>>\nstartxref\n${off}\n%%EOF`)); return join(ps);
  }
}


const SKIN = { metro: ['0B3D91', 'FFFFFF', '0B3D91'], vault: ['123B33', 'F3EAD6', '123B33'], ledger: ['FFD021', '15130C', '15130C'], poster: ['FF6B2C', '1A0D05', '1A0D05'], note: ['EFC3CE', '35123F', '35123F'] };
function pdf(s, today, month, fonts, fmt) {
  const { money, date, mon } = fmt, P = new Pdf(fonts), Lx = 40, R = 555, W = R - Lx, [BAND, ON, HD] = SKIN[s.set.look] || SKIN.metro, INK = '1A1F2B', RED = 'B3141F', MUT = '5A6473', RULE = 'D3D8DE', SOFT = 'F1F3F6', nmA = s.set.nm || 'Millim'; let y = 0;
  const nw = N.netWorth(s), fc = N.forecast(s, today), sf = N.safe(s, today), ra = N.ratios(s, today), L = N.links(s), B = { f: 'bold' };
  const np = first => { P.page(); if (first) { P.rect(0, 0, P.W, 96, BAND); P.text(nmA, Lx, 58, { ...B, z: 32, c: ON }); P.text(s.set.name || 'Money report', R, 45, { ...B, z: 13, c: ON, al: 'r' }); P.text(date(today), R, 64, { z: 10.5, c: ON, al: 'r' }); y = 128; } else { P.text(nmA, Lx, 36, { ...B, z: 13, c: HD }); P.text(date(today), R, 36, { z: 9, c: MUT, al: 'r' }); P.line(Lx, 45, R, 45, INK, 1); y = 74; } };
  const h2 = (t, h) => { if (y + (h || 60) + 20 > 785) np(); P.text(t, Lx, y, { ...B, z: 14 }); y += 12; };
  const table = (cols, rows, foot) => {
    const sum = cols.reduce((q, c) => q + c.w, 0), w = cols.map(c => c.w * W / sum), rh = 19, X = i => Lx + w.slice(0, i).reduce((a, b) => a + b, 0), put = (v, i, yy, o) => P.text(P.fit(v, o.z, w[i] - 10, o.f || 'text'), cols[i].n ? X(i + 1) - 5 : X(i) + 5, yy, { ...o, al: cols[i].n ? 'r' : 'l' });
    const hdr = () => { P.rect(Lx, y, W, rh + 1, HD); cols.forEach((c, i) => put(c.t, i, y + 13.5, { ...B, z: 8.5, c: 'FFFFFF' })); y += rh + 1; };
    if (y + rh * 3 > 785) np(); hdr(); rows.forEach(r => { if (y + rh > 785) { np(); hdr(); } r.forEach((v, i) => { const o = v && typeof v === 'object' ? v : { t: v }; put(o.t == null ? '' : o.t, i, y + 13, { z: 9, c: o.c || INK, f: o.b ? 'bold' : 'text' }); }); y += rh; P.line(Lx, y, R, y, RULE, .5); });
    if (foot) { if (y + rh > 785) { np(); hdr(); } P.rect(Lx, y, W, rh + 2, SOFT); foot.forEach((v, i) => put(v, i, y + 14, { ...B, z: 9 })); y += rh + 2; P.line(Lx, y + 1.5, R, y + 1.5, INK, .6); P.line(Lx, y + 3.5, R, y + 3.5, INK, .6); y += 4; } y += 28; };
  const neg = v => ({ t: money(v), c: v < 0 ? RED : INK }), pct = v => Math.round(v * 1000) / 10 + '%';
  np(true);
  const box = [['Net worth', money(nw.net), nw.net], ['In hand', money(sf.liq), sf.liq], [sf.wait ? 'Safe until ' + sf.latePay.name + ' arrives' : sf.payday ? 'Safe to spend until payday' : 'Safe to spend for 30 days', money(sf.left), sf.left], ['Left to pay on instalments', money(ra.left), 1], ['Lowest balance in the year', money(fc.min.bal), fc.min.bal], ['Instalments out of income', ra.dsr == null ? 'No regular income' : Math.round(ra.dsr * 100) + '%', 1]];
  box.forEach((b, i) => { const cw = W / 3, x = Lx + (i % 3) * cw, yy = y + Math.floor(i / 3) * 58; P.text(b[0], x, yy + 6, { z: 9.5, c: MUT }); P.text(P.fit(b[1], 16, cw - 12, 'bold'), x, yy + 27, { ...B, z: 16, c: b[2] < 0 ? RED : INK }); }); y += 118; P.line(Lx, y - 8, R, y - 8, RULE); y += 18;
  h2('Balance at the end of each month', 200); { const H = 130, vs = fc.months.map(m => m.close), mx = Math.max(0, ...vs), mn = Math.min(0, ...vs), sc = H / ((mx - mn) || 1), z0 = y + 14 + mx * sc, cw = W / 12; fc.months.forEach((m, i) => { const x = Lx + i * cw, h = Math.max(1, Math.abs(m.close) * sc), up = m.close >= 0; P.rect(x + 6, up ? z0 - h : z0, cw - 12, h, up ? HD : RED); P.text(String(Math.round(m.close / 1e5)), x + cw / 2, up ? z0 - h - 4 : z0 + h + 10, { z: 7.5, al: 'c', c: up ? INK : RED }); P.text(mon(m.m, 1).slice(0, 3), x + cw / 2, y + 14 + H + 24, { z: 8, al: 'c', c: MUT }); }); P.line(Lx, z0, R, z0, INK, .8); y += H + 52; P.text('Figures above the bars are in thousands of pounds', Lx, y, { z: 8, c: MUT }); y += 28; }
  { const worst = fc.months.reduce((a, b) => b.min < a.min ? b : a), dear = s.plan.map(p => ({ p, c: N.planState(s, p, L) })).filter(x => !x.c.closed && x.c.known).sort((a, b) => b.c.eff - a.c.eff)[0], big = fc.months.slice(1).reduce((a, b) => b.out > a.out ? b : a), n = [`Tightest day: ${date(worst.minDate)}, with ${money(worst.min)} pounds.`, `Heaviest month: ${mon(big.m)}, with ${money(big.out)} going out.`]; if (dear && dear.c.eff > 0) n.push(`Dearest instalment: ${dear.p.name}, a true ${pct(dear.c.eff)} a year.`); h2('Worth knowing', n.length * 18); y += 8; n.forEach(t => { P.text(P.fit(t, 10.5, W), Lx, y, { z: 10.5 }); y += 18; }); }
  np(); { const pc = m => (m.g.plan || 0) + (m.g.card || 0), lv = m => m.g.live || 0, q = f => money(fc.months.reduce((a, m) => a + f(m), 0)); h2('12 months ahead'); table([{ t: 'Month', w: 17 }, { t: 'Starts with', w: 13, n: 1 }, { t: 'In', w: 13, n: 1 }, { t: 'Debts, cards', w: 13, n: 1 }, { t: 'Bills, circles', w: 13, n: 1 }, { t: 'Living', w: 12, n: 1 }, { t: 'Ends with', w: 13, n: 1 }, { t: 'Lowest', w: 13, n: 1 }], fc.months.map(m => [{ t: mon(m.m), b: 1 }, neg(m.open), money(m.in), money(pc(m)), money(m.out - pc(m) - lv(m)), money(lv(m)), { ...neg(m.close), b: 1 }, neg(m.min)]), ['Total', '', q(m => m.in), q(pc), q(m => m.out - pc(m) - lv(m)), q(lv), '', '']); }
  const soon = N.events(s, today, N.addDays(today, 30)); if (soon.length) { h2('The next 30 days'); table([{ t: 'Date', w: 18 }, { t: 'Details', w: 32 }, { t: 'Type', w: 20 }, { t: 'In', w: 14, n: 1 }, { t: 'Out', w: 14, n: 1 }], soon.map(e => [{ t: date(e.date), c: e.late ? RED : INK }, e.name + (e.of ? ` ${e.idx} of ${e.of}` : ''), GRP[e.grp] + (e.onCard ? ', on card' : ''), e.dir === 'in' ? money(e.amt) : '', e.dir === 'out' ? money(e.amt) : ''])); }
  const acc = s.acc.filter(a => !a.off || nw.bal[a.id]); if (acc.length) { h2('Accounts'); const rows = acc.map(a => [a.name, TYPE[a.type], N.isEgp(a) ? '' : nw.bal[a.id] / 100 + ' ' + (a.unit || ''), neg(N.val(a, nw.bal[a.id]))]); if (nw.by.plan) rows.push(['Principal on instalments and loans', 'Debt', '', neg(nw.by.plan)]); if (nw.by.gam) rows.push(['Savings circles', nw.by.gam > 0 ? 'Owed to you' : 'You owe', '', neg(nw.by.gam)]); table([{ t: 'Account', w: 34 }, { t: 'Type', w: 24 }, { t: 'Quantity', w: 18, n: 1 }, { t: 'Value', w: 20, n: 1 }], rows, ['Net worth', '', '', money(nw.net)]); }
  const cards = s.acc.filter(a => a.type === 'card' && !a.off); if (cards.length) { h2('Cards'); table([{ t: 'Card', w: 24 }, { t: 'Limit', w: 15, n: 1 }, { t: 'You owe', w: 15, n: 1 }, { t: 'On statement', w: 15, n: 1 }, { t: 'Due by', w: 18 }, { t: 'Available', w: 15, n: 1 }], cards.map(a => { const c = N.cardState(s, a, today); return [a.name, money(a.limit), money(c.owed), money(c.stmtDue), c.dueDate ? date(c.dueDate) : '', neg(c.avail)]; })); }
  const pl = s.plan.map(p => [p, N.planState(s, p, L)]).filter(x => !x[1].closed); if (pl.length) { h2('Instalments and loans'); table([{ t: 'Item', w: 24 }, { t: 'Instalment', w: 13, n: 1 }, { t: 'Paid', w: 11 }, { t: 'Left to pay', w: 14, n: 1 }, { t: 'Principal', w: 14, n: 1 }, { t: 'True yearly', w: 12, n: 1 }, { t: 'Last one', w: 18 }], pl.map(([p, c]) => [p.name, money(p.inst), `${c.paidN} of ${p.n}`, money(c.left), money(c.liab), c.known ? pct(c.eff) : '', date(c.rows[p.n - 1].date)]), ['Total', '', '', money(pl.reduce((q, x) => q + x[1].left, 0)), money(pl.reduce((q, x) => q + x[1].liab, 0)), '', '']); }
  const gm = s.gam.map(g => [g, N.gamState(g, L)]).filter(x => !x[1].closed); if (gm.length) { h2('Savings circles'); table([{ t: 'Circle', w: 26 }, { t: 'Payment', w: 14, n: 1 }, { t: 'Paid', w: 12 }, { t: 'You collect', w: 15, n: 1 }, { t: 'On', w: 19 }, { t: 'Position', w: 15, n: 1 }], gm.map(([g, c]) => [g.name, money(g.amt), `${c.paidN} of ${g.n}`, money(c.pot), c.toGet ? date(c.getDate) : 'Collected', neg(c.pos)])); }
  const q = N.pnl(s, month + '-01', N.eom(month + '-01')); if (q.tin || q.tex) { h2('Income and spending, ' + mon(month)); const e = o => Object.entries(o).sort((a, b) => b[1] - a[1]); table([{ t: 'Item', w: 34 }, { t: 'Type', w: 14 }, { t: 'Amount', w: 18, n: 1 }, { t: 'Budget', w: 17, n: 1 }, { t: 'Left', w: 17, n: 1 }], [...e(q.inc).map(([k, v]) => [k, 'Income', money(v), '', '']), ...e(q.exp).map(([k, v]) => [k, 'Spending', money(v), s.bud[k] ? money(s.bud[k]) : '', s.bud[k] ? neg(s.bud[k] - v) : ''])], ['Income less spending', '', money(q.net), '', '']); }
  P.pages.forEach((c, i) => { P.c = c; P.text(`${i + 1} of ${P.pages.length}`, P.W / 2, 818, { z: 8.5, c: MUT, al: 'c' }); }); return P.out(nmA + ' ' + today);
}


function ics(s, today, months, fmt) {
  const esc = t => String(t).replace(/\\/g, '\\\\').replace(/[,;]/g, c => '\\' + c).replace(/\r?\n/g, ' '), fold = l => { let o = '', n = 0; for (const c of l) { const b = enc.encode(c).length; if (n + b > 73) { o += '\r\n '; n = 1; } o += c; n += b; } return o; }, st = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev = N.events(s, today, N.addMonths(today, months)).filter(e => !e.late && !e.onCard && (e.dir === 'out' || e.grp === 'gget')), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Millim//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Millim'];
  for (const e of ev) out.push('BEGIN:VEVENT', 'UID:' + e.key.replace('#', '-') + '@natiga', 'DTSTAMP:' + st, 'DTSTART;VALUE=DATE:' + e.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + N.addDays(e.date, 1).replace(/-/g, ''), 'SUMMARY:' + esc(`${e.grp === 'gget' ? 'Collect ' : ''}${e.name}: ${fmt.money(e.amt)} EGP`), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.name), 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT');
  out.push('END:VCALENDAR'); return { n: ev.length, text: out.map(fold).join('\r\n') + '\r\n' };
}
const E = { xlsx, pdf, ics, TYPE, GRP, TX, visual };
if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.E = E;
})(typeof self !== 'undefined' ? self : this);
