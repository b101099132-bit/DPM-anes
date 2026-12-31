/* ============================================================
 *  staff-survey-ppt.js — 員工滿意度問卷結果頁的「匯出 PPT」與「開放意見依構面分類」（2026-12-31）
 *  由 staff-survey.html 載入；用到該頁的全域：D、BG、ITEM、stat()、respondents()、val()、f2()、esc()
 *  簡報在瀏覽器裡用 PptxGenJS 產生，資料不外傳。版面與配色比照「麻醉部持續精進報告-20260728.pptx」。
 *  李醫師定案：中文標楷體、英文與數字 Calibri；預設本期對上一期、可自選對照期；
 *              開放意見依構面分類（一則回覆拆成多段，各段分到各自的構面，不把同一個人的意見集中）。
 * ============================================================ */
var PPT = { font: '標楷體', fontEn: 'Calibri',
  navy: '1F3864', ink: '242A33', blue: '1C7293', teal: '2AA198', line: 'D8E0EC', grey: '6B7280', card: 'F4F8FC', card2: 'EEF3FA',
  orange: 'B5651D', orangeBg: 'FBF3E9', green: '1A7A1A', greenBg: 'EAF3E6', red: 'B23A3A', prev: '9DB3D8', white: 'FFFFFF' };
var SS_ROLE_ORDER = ['主治醫師', '麻醉專科護理師', '麻醉護理師', '其他'], SS_YEARS_ORDER = ['未滿1年', '1–3年', '3–5年', '5–15年', '15年以上'], SS_SITE_ORDER = ['總院', '安康'];
var SS_LOW = 3.5, SS_LOW_SHARE = 0.2, SS_SMALL_N2 = 5;

/* ---------- 開放意見：拆段與分類 ---------- */
var SS_DIMS = [['A', 'A 工作與環境'], ['B', 'B 薪酬與績效'], ['C', 'C 團隊與溝通'], ['D', 'D 教育訓練與職涯'], ['E', 'E 整體評價（肯定與感謝）'], ['Z', '其他／未分類']];
var SS_DIM_COLOR = { A: '1C7293', B: 'B5651D', C: '2AA198', D: '6B4FA0', E: '1A7A1A', Z: '6B7280' };
var SS_KW = {   // 關鍵字（出現一次算一分；B、D 較專指，加權 2）
  A: ['工作量', '排班', '班表', '預班', '輪流', '人力', '正職', '休假', '拿假', '放假', '假日班', '加班', '序號', '流程', '行政', '設備', '儀器', '機器', '模組', '麻機', 'TOF', 'TCI', 'pump', '恢復室', 'POR', '腸胃鏡', '外圍', '麻醉評估', '麻評', '麻訪', '訪視', '同意書', '自費', '計價', '手術室', '開刀房', '分工', '備物', '流動', '支援', '工時', '病人安全', '照護品質', '提早上班', '工作分配'],
  B: ['薪', '績效', '獎金', '同酬', '點數', '加給', '補貼', '考績', '配籌', '津貼', '分配制度', '獎懲'],
  C: ['同事', '主管', '溝通', '氣氛', '氛圍', '小團體', '尊重', '態度', '衝突', '合作', '相處', '融洽', '謾罵', '造謠', '抹黑', '針對', '平等', '會談', '傾聽', '情緒', '糾紛', '互相', '吵鬧'],
  D: ['訓練', '教育', '進修', '職涯', '升遷', '專科', '個案討論', '知識', 'SNA', '麻訓', '學員', '學習', '教學'],
  E: ['謝謝', '感謝', '辛苦', '幸福', '幸運', '很好', '很棒', '滿意', '喜歡', '溫暖', '安心', '安全感', '保重', '天堂', '笑容', '用心', '復活']
};
var SS_ASK_RE = /希望|建議|應該|應給|待加強|改善|需要|問題|不足|不夠|太少|沒有|不要|不太|不公|差|可否|是否|能否|許願|但/;
var SS_EMPTY_RE = /^(無|沒有|沒|無意見|暫無|沒有想法|目前無特別意見|沒意見|none|no|n\/a|na|ok|-|\.|。)$/i;
function ssClean(t) { return String(t == null ? '' : t).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/[~～!！\s]+$/g, '').trim(); }
/* 一則回覆 → 多段。有「1. 2. 3.」「1、2、」這類依序編號就照編號拆（斷行接回同一段）；沒有編號就照斷行與分號拆 */
function ssSegments(text) {
  var t = String(text == null ? '' : text).replace(/\r/g, '');
  var marks = [], re = /(^|[\s。；;，,）)])([1-9])\s*(?:[.．、)）:：]|[-–—]{1,2})?\s*(?=\S)/g, m, want = 1;
  while ((m = re.exec(t))) {
    var num = +m[2], punct = /[.．、)）:：\-–—]/.test(m[0].slice(m[1].length + 1)), next = t.charAt(re.lastIndex);
    if (num === want && (punct || /[^\d\s.]/.test(next)) && (punct || m[1] === '' || /\s/.test(m[1]))) { marks.push({ at: m.index + m[1].length, end: re.lastIndex }); want++; }
  }
  var parts = [];
  if (marks.length >= 2) {
    if (marks[0].at > 0) parts.push(t.slice(0, marks[0].at));
    for (var i = 0; i < marks.length; i++) parts.push(t.slice(marks[i].end, i + 1 < marks.length ? marks[i + 1].at : t.length).replace(/\s*\n\s*/g, ''));
  } else parts = t.split(/\n+/);
  var out = [];
  parts.forEach(function (p) { p.split(/[；;]/).forEach(function (q) { var c = ssClean(q.replace(/\s+/g, ' ')).replace(/^[1-9]\s*[-–—.、．)）]+\s*/, ''); if (c && !SS_EMPTY_RE.test(c)) out.push(c); }); });
  return out;
}
function ssClassify(seg) {
  var s = seg.replace(/加班費|值班費/g, '＃');   // 避免「加班費」同時算到 A 的「加班」（這兩個詞另外算進 B）
  var hit = function (k) { return SS_KW[k].reduce(function (n, w) { return n + (s.toLowerCase().indexOf(w.toLowerCase()) >= 0 ? 1 : 0); }, 0); };
  var b = (seg.match(/加班費|值班費/g) || []).length;
  var sc = { A: hit('A'), B: (hit('B') + b) * 2, C: hit('C'), D: hit('D') * 2 }, e = hit('E');
  if (e > 0 && !SS_ASK_RE.test(seg)) return 'E';                      // 只有肯定、沒有提出要求 → 肯定與感謝
  if (e >= 2 && Math.max(sc.A, sc.B, sc.C, sc.D) <= 1) return 'E';       // 以感謝為主、順帶一句期許
  var best = 'Z', top = 0; ['B', 'D', 'A', 'C'].forEach(function (k) { if (sc[k] > top) { top = sc[k]; best = k; } });
  if (top > 0) return best;
  return e > 0 ? 'E' : (/公平|透明|公開|公正/.test(seg) ? 'C' : 'Z');   // 只講公平、透明的，先歸團隊與溝通（C3 公平處理）
}
function ssOvr() { try { return JSON.parse(localStorage.getItem('ss_dim_ovr') || '{}'); } catch (e) { return {}; } }
function ssSetOvr(key, dim) { var o = ssOvr(); o[key] = dim; try { localStorage.setItem('ss_dim_ovr', JSON.stringify(o)); } catch (e) {} }
/* 某期（可限定題目）的所有段落：[{ key, wave, rid, item, text, dim, auto }]；人工改過的分類存在這台瀏覽器 */
function ssOpenSegs(wave, item) {
  var ovr = ssOvr(), out = [];
  D.open.forEach(function (o) {
    if (o[0] !== wave || (item && o[2] !== item)) return;
    ssSegments(o[3]).forEach(function (seg, i) {
      var key = [o[0], o[1], o[2], i].join('|'), auto = ssClassify(seg);
      out.push({ key: key, wave: o[0], rid: o[1], item: o[2], text: seg, auto: auto, dim: ovr[key] || auto });
    });
  });
  return out;
}

/* ---------- PptxGenJS 載入與下載 ---------- */
function pptLoad(msgId, run) {
  var say = function (t) { document.getElementById(msgId).textContent = t; };
  var go = function () { try { say('產生中…'); run(function (name) { say('已下載 ' + name); }); } catch (e) { say('匯出失敗：' + e); } };
  if (window.PptxGenJS) return go();
  say('載入簡報元件…');
  var sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
  sc.onload = go; sc.onerror = function () { say('簡報元件載入失敗，請檢查網路後再試'); }; document.head.appendChild(sc);
}
/* PptxGenJS 中英文只能同一種字型：產生後把「西文字型」改成 Calibri、「東亞字型」留標楷體，再下載 */
function pptSave(pptx, name, done) {
  if (typeof JSZip === 'undefined') { pptx.writeFile({ fileName: name }).then(function () { done(name + '（英文字型未能改成 ' + PPT.fontEn + '）'); }); return; }
  pptx.write({ outputType: 'arraybuffer' }).then(function (buf) { return JSZip.loadAsync(buf); }).then(function (zip) {
    var files = Object.keys(zip.files).filter(function (f) { return /^ppt\/(slides\/slide\d+|charts\/chart\d+)\.xml$/.test(f); });
    return Promise.all(files.map(function (f) {
      return zip.file(f).async('string').then(function (xml) {
        var chart = /charts\//.test(f);
        zip.file(f, xml.replace(new RegExp('<a:latin typeface="' + PPT.font + '"([^>]*)/>', 'g'), function () {
          return '<a:latin typeface="' + PPT.fontEn + '"' + (chart ? '' : ' pitchFamily="34" charset="0"') + '/>' + (chart ? '<a:ea typeface="' + PPT.font + '"/>' : '');
        }));
      });
    })).then(function () { return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' }); });
  }).then(function (blob) {
    var a = document.createElement('a'); a.download = name; a.href = URL.createObjectURL(blob); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000); done(name);
  }).catch(function (e) { pptx.writeFile({ fileName: name }).then(function () { done(name + '（英文字型未能改成 ' + PPT.fontEn + '：' + e + '）'); }); });
}
function pptDate() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()); }

/* ---------- 共用版面 ---------- */
function pptNew() { var p = new PptxGenJS(); p.layout = 'LAYOUT_WIDE'; return p; }   // 13.33 × 7.5 吋
function T(o) { return Object.assign({ fontFace: PPT.font, color: PPT.ink }, o); }
function pptCover(pptx, kicker, title, sub, foot) {
  var s = pptx.addSlide(); s.background = { color: PPT.navy };
  s.addShape(pptx.ShapeType.ellipse, { x: 10.4, y: 0.35, w: 2.5, h: 2.5, fill: { color: PPT.blue }, line: { color: PPT.blue } });
  s.addShape(pptx.ShapeType.ellipse, { x: 9.9, y: 4.55, w: 2.85, h: 2.85, fill: { color: PPT.teal }, line: { color: PPT.teal } });
  s.addText(kicker, T({ x: 0.9, y: 2.0, w: 9, h: 0.5, fontSize: 18, color: 'CADCFC' }));
  s.addText(title, T({ x: 0.9, y: 2.55, w: 9.2, h: 1.2, fontSize: 40, bold: true, color: PPT.white }));
  s.addText(sub, T({ x: 0.9, y: 3.95, w: 9.2, h: 1.0, fontSize: 18, color: 'CADCFC', valign: 'top' }));
  s.addText(foot, T({ x: 0.9, y: 6.5, w: 8, h: 0.4, fontSize: 13, color: '9DB3D8' }));
  return s;
}
function pptPage(pptx, title, sub, footer) {
  var s = pptx.addSlide(); s.background = { color: PPT.white };
  s.addText(title, T({ x: 0.6, y: 0.4, w: 12.1, h: 0.7, fontSize: 30, bold: true, color: PPT.navy }));
  if (sub) s.addText(sub, T({ x: 0.62, y: 1.08, w: 12.1, h: 0.4, fontSize: 15, color: PPT.blue }));
  s.addText(footer || '', T({ x: 0.6, y: 7.05, w: 10, h: 0.3, fontSize: 10, color: PPT.grey, italic: true }));
  s.slideNumber = { x: 12.3, y: 7.05, w: 0.6, h: 0.3, fontFace: PPT.fontEn, fontSize: 10, color: PPT.grey };
  return s;
}
function pptCard(pptx, s, x, y, w, h, fill) {
  s.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: w, h: h, rectRadius: 0.06, fill: { color: fill || PPT.card }, line: { color: PPT.line, width: 0.75 },
    shadow: { type: 'outer', color: PPT.navy, opacity: 0.18, blur: 8, offset: 2, angle: 90 } });
}
function sgn(d) { return (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d).toFixed(2); }
function arrow(d) { return d > 0.005 ? '▲' : d < -0.005 ? '▼' : '—'; }
function dcol(d) { return d > 0.005 ? PPT.green : d < -0.005 ? PPT.red : PPT.grey; }

/* ---------- 各期比較：資料 ---------- */
function ssFilt() { return { role: val('fRole'), site: val('fSite'), years: val('fYears') }; }
function ssFiltText(f) {
  var a = []; if (f.role) a.push(f.role); if (f.site) a.push(f.site + '院區'); if (f.years) a.push('年資 ' + f.years);
  return a.length ? a.join('、') : '全體同仁';
}
function ssWaveName(code) { var w = D.waves.filter(function (x) { return x.code === code; })[0]; return (w && w.name) || code; }
function ssCoreItems() { return D.items.filter(function (i) { return !/^(BG|O|X)/.test(i.code) && i.current; }).sort(function (a, b) { return a.order - b.order; }); }
function ssLowShare(wave, code, filt) {
  var v = D.scores.filter(function (s) {
    if (s[0] !== wave || s[2] !== code) return false; var b = BG[s[0] + '#' + s[1]] || {};
    return (!filt.role || b.role === filt.role) && (!filt.site || b.site === filt.site) && (!filt.years || b.years === filt.years);
  });
  return v.length ? v.filter(function (s) { return s[3] <= 2; }).length / v.length : 0;
}
function ssMean(a) { a = a.filter(function (x) { return typeof x === 'number'; }); return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
function ssModel(cur, prev, filt) {
  var rows = ssCoreItems().map(function (it) {
    var c = stat(cur, it.code, filt), p = prev ? stat(prev, it.code, filt) : { n: 0 };
    var r = { code: it.code, title: it.title, dim: it.dim, cur: c.n ? c.avg : null, prev: p.n ? p.avg : null };
    r.d = r.cur !== null && r.prev !== null ? r.cur - r.prev : null;
    r.low = r.cur !== null && (r.cur < SS_LOW || ssLowShare(cur, it.code, filt) >= SS_LOW_SHARE);
    return r;
  }).filter(function (r) { return r.cur !== null; });
  var dims = []; rows.forEach(function (r) { if (!dims.some(function (d) { return d.dim === r.dim; })) dims.push({ dim: r.dim }); });
  dims.forEach(function (d) {
    var rs = rows.filter(function (r) { return r.dim === d.dim; });
    d.cur = ssMean(rs.map(function (r) { return r.cur; })); d.prev = ssMean(rs.map(function (r) { return r.prev; }));
    d.d = d.cur !== null && d.prev !== null ? d.cur - d.prev : null;
  });
  var kpi = function (w) { if (!w) return null; var e1 = stat(w, 'E1', filt), e2 = stat(w, 'E2', filt), e3 = stat(w, 'E3', filt);
    return { n: respondents(w, filt), e1: e1.n ? e1.avg : null, nps: e2.n ? e2.nps : null, e3: e3.n ? e3.avg : null }; };
  var cmp = rows.filter(function (r) { return r.d !== null; });
  return { cur: cur, prev: prev, curName: ssWaveName(cur), prevName: prev ? ssWaveName(prev) : '', filt: filt, who: ssFiltText(filt), rows: rows, dims: dims, k: kpi(cur), kp: kpi(prev), cmp: cmp,
    up: cmp.filter(function (r) { return r.d > 0.005; }).sort(function (a, b) { return b.d - a.d; }), down: cmp.filter(function (r) { return r.d < -0.005; }).sort(function (a, b) { return a.d - b.d; }),
    flat: cmp.filter(function (r) { return Math.abs(r.d) <= 0.005; }), low: rows.filter(function (r) { return r.low; }), all: ssMean(rows.map(function (r) { return r.cur; })) };
}
/* 分組差異：只放「本期至少有兩組有人」的分組方式；每組：人數、全題平均、較對照期、E1、E3 */
function ssGroups(cur, prev) {
  var out = [], defs = [['職別', 'role', 2, SS_ROLE_ORDER], ['院區', 'site', 4, SS_SITE_ORDER], ['年資', 'years', 3, SS_YEARS_ORDER]], codes = ssCoreItems().map(function (i) { return i.code; });
  var one = function (label, cat, filt) {
    var n = respondents(cur, filt); if (!n) return null;
    var avg = function (w) { return ssMean(codes.map(function (c) { var s = stat(w, c, filt); return s.n ? s.avg : null; })); };
    var a = avg(cur), b = prev && respondents(prev, filt) ? avg(prev) : null, e1 = stat(cur, 'E1', filt), e3 = stat(cur, 'E3', filt);
    return { cat: cat, label: label, n: n, all: a, d: a !== null && b !== null ? a - b : null, e1: e1.n ? e1.avg : null, e3: e3.n ? e3.avg : null };
  };
  out.push(one('全體', '', {}));
  var skipped = [];
  defs.forEach(function (df) {
    var vals = []; D.bg.forEach(function (r) { if (r[0] === cur && r[df[2]] && vals.indexOf(r[df[2]]) < 0) vals.push(r[df[2]]); });
    vals.sort(function (a, b) { var i = df[3].indexOf(a), j = df[3].indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
    if (vals.length < 2) { skipped.push(df[0]); return; }
    var rows = vals.map(function (v) { var f = {}; f[df[1]] = v; return one(v, df[0], f); }).filter(Boolean);
    var hi = rows.reduce(function (m, r) { return r.all > m.all ? r : m; }, rows[0]), lo = rows.reduce(function (m, r) { return r.all < m.all ? r : m; }, rows[0]);
    if (hi !== lo) { hi.tag = '同類最高'; lo.tag = '同類最低'; }
    out = out.concat(rows);
  });
  return { rows: out.filter(Boolean), skipped: skipped };
}

/* ---------- 各期比較：簡報 ---------- */
function pptCompare() {
  pptLoad('pptMsg1', function (done) {
    var cur = val('cCur'), prev = val('cPrev'), filt = ssFilt();
    if (!cur) throw '請選本期';
    var M = ssModel(cur, prev === cur ? '' : prev, filt);
    if (!M.rows.length) throw '這個篩選條件在 ' + M.curName + ' 沒有資料';
    var pptx = pptNew(), has = !!M.prev && M.cmp.length > 0, foot = '耕莘醫院麻醉部｜員工滿意度調查｜' + M.curName + (has ? ' 對照 ' + M.prevName : '') + '｜' + M.who;
    var small = M.k.n < SS_SMALL_N2 ? '（本組僅 ' + M.k.n + ' 人，數值易受單一填答影響）' : '';

    // 1 封面
    pptCover(pptx, '耕莘醫院麻醉部', '員工滿意度調查結果', M.curName + (has ? '　對照　' + M.prevName : '') + '\n對象：' + M.who + '　｜　回覆 ' + M.k.n + ' 份', pptDate().replace(/(\d{4})(\d{2})(\d{2})/, '$1 年 $2 月 $3 日製表'));

    // 2 關鍵指標
    var s = pptPage(pptx, '關鍵指標', M.curName + (has ? '　vs　' + M.prevName : '') + '　｜　' + M.who + small, foot);
    var cards = [
      ['回覆數', String(M.k.n), M.kp && M.kp.n ? M.prevName + ' ' + M.kp.n + ' 人' : '', PPT.grey],
      ['整體滿意 E1', M.k.e1 === null ? '—' : M.k.e1.toFixed(2), M.kp && M.kp.e1 !== null && M.k.e1 !== null ? arrow(M.k.e1 - M.kp.e1) + ' ' + sgn(M.k.e1 - M.kp.e1) + '（' + M.kp.e1.toFixed(2) + '）' : '', M.kp && M.kp.e1 !== null && M.k.e1 !== null ? dcol(M.k.e1 - M.kp.e1) : PPT.grey],
      ['推薦淨值', M.k.nps === null ? '—' : Math.round(M.k.nps * 100) + '%', M.kp && M.kp.nps !== null && M.k.nps !== null ? arrow(M.k.nps - M.kp.nps) + ' ' + (M.k.nps - M.kp.nps >= 0 ? '+' : '−') + Math.abs(Math.round((M.k.nps - M.kp.nps) * 100)) + 'pt（' + Math.round(M.kp.nps * 100) + '%）' : '', M.kp && M.kp.nps !== null && M.k.nps !== null ? dcol(M.k.nps - M.kp.nps) : PPT.grey],
      ['留任意向 E3', M.k.e3 === null ? '—' : M.k.e3.toFixed(2), M.kp && M.kp.e3 !== null && M.k.e3 !== null ? arrow(M.k.e3 - M.kp.e3) + ' ' + sgn(M.k.e3 - M.kp.e3) + '（' + M.kp.e3.toFixed(2) + '）' : '', M.kp && M.kp.e3 !== null && M.k.e3 !== null ? dcol(M.k.e3 - M.kp.e3) : PPT.grey]
    ];
    cards.forEach(function (c, i) {
      var x = 0.6 + i * 3.06;
      pptCard(pptx, s, x, 1.75, 2.9, 2.0);
      s.addText(c[0], T({ x: x, y: 1.9, w: 2.9, h: 0.4, fontSize: 15, color: PPT.grey, align: 'center' }));
      s.addText(c[1], T({ x: x, y: 2.3, w: 2.9, h: 0.9, fontSize: 40, bold: true, color: PPT.navy, align: 'center' }));
      s.addText(c[2], T({ x: x, y: 3.2, w: 2.9, h: 0.4, fontSize: 14, color: c[3], align: 'center', bold: i > 0 }));
    });
    var facts = [];
    if (has) {
      facts.push('可與' + M.prevName + '直接比較的 ' + M.cmp.length + ' 題中，' + M.up.length + ' 題上升、' + M.down.length + ' 題下降' + (M.flat.length ? '、' + M.flat.length + ' 題持平' : '') + '。');
      var dc = M.dims.filter(function (d) { return d.d !== null; });
      if (dc.length) facts.push(dc.length + ' 個可比較的構面中，' + dc.filter(function (d) { return d.d > 0.005; }).length + ' 個上升、' + dc.filter(function (d) { return d.d < -0.005; }).length + ' 個下降。');
    } else facts.push('本期各題平均 ' + (M.all === null ? '—' : M.all.toFixed(2)) + '（共 ' + M.rows.length + ' 題）；沒有可對照的期別。');
    facts.push(M.low.length ? '低分警示 ' + M.low.length + ' 題（平均低於 ' + SS_LOW + '，或 1–2 分占比達 20%）：' + M.low.map(function (r) { return r.code + ' ' + r.title; }).join('、') + '。'
      : '本期沒有低分警示（沒有題目平均低於 ' + SS_LOW + '，也沒有題目 1–2 分占比達 20%）。');
    pptCard(pptx, s, 0.6, 4.05, 12.1, 2.7);
    s.addText(facts.map(function (t, i) { return { text: t, options: { bullet: true, breakLine: i < facts.length - 1, paraSpaceAfter: 8 } }; }), T({ x: 0.85, y: 4.2, w: 11.6, h: 2.4, fontSize: 17, valign: 'top' }));

    // 3 進步與退步
    if (has) {
      s = pptPage(pptx, '變化最大的題目', M.curName + '　vs　' + M.prevName + '　｜　' + M.who + small, foot);
      [['進步最多', M.up, PPT.green, PPT.greenBg, 0.6], ['退步最多', M.down, PPT.red, PPT.orangeBg, 6.75]].forEach(function (g) {
        pptCard(pptx, s, g[4], 1.75, 5.95, 4.9, g[3]);
        s.addText(g[0], T({ x: g[4] + 0.25, y: 1.9, w: 5.4, h: 0.45, fontSize: 20, bold: true, color: g[2] }));
        var list = g[1].slice(0, 5);
        if (!list.length) s.addText(g[0] === '進步最多' ? '沒有上升的題目' : '沒有下降的題目', T({ x: g[4] + 0.25, y: 2.5, w: 5.4, h: 0.5, fontSize: 16, color: PPT.grey }));
        list.forEach(function (r, i) {
          var y = 2.5 + i * 0.8;
          s.addText(r.code + '　' + r.title, T({ x: g[4] + 0.25, y: y, w: 5.45, h: 0.4, fontSize: 16, bold: true, fit: 'shrink' }));
          s.addText([{ text: r.prev.toFixed(2) + ' → ' + r.cur.toFixed(2) + '　　', options: { color: PPT.grey } }, { text: arrow(r.d) + ' ' + sgn(r.d), options: { color: g[2], bold: true } }], T({ x: g[4] + 0.25, y: y + 0.36, w: 5.45, h: 0.35, fontSize: 15 }));
        });
      });
    }

    // 4 各構面
    s = pptPage(pptx, '各構面平均', M.curName + (has ? '　vs　' + M.prevName : '') + '　｜　' + M.who + small, foot);
    var labels = M.dims.map(function (d) { return d.dim; }), series = [];
    if (has) series.push({ name: M.prevName, labels: labels, values: M.dims.map(function (d) { return d.prev === null ? 0 : +d.prev.toFixed(2); }) });
    series.push({ name: M.curName, labels: labels, values: M.dims.map(function (d) { return +d.cur.toFixed(2); }) });
    s.addChart(pptx.ChartType.bar, series, { x: 0.5, y: 1.65, w: 7.7, h: 5.2, barDir: 'col', barGrouping: 'clustered', barGapWidthPct: 60, valAxisMinVal: 1, valAxisMaxVal: 5, valAxisMajorUnit: 1,
      chartColors: has ? [PPT.prev, PPT.blue] : [PPT.blue], showLegend: true, legendPos: 'b', legendFontFace: PPT.font, legendFontSize: 13,
      catAxisLabelFontFace: PPT.font, catAxisLabelFontSize: 12, valAxisLabelFontFace: PPT.font, valAxisLabelFontSize: 11, valGridLine: { color: PPT.line, size: 0.75 },
      showValue: true, dataLabelFormatCode: '0.00', dataLabelFontFace: PPT.font, dataLabelFontSize: 11, dataLabelColor: PPT.ink });
    pptCard(pptx, s, 8.45, 1.75, 4.25, 4.9);
    s.addText(has ? '各構面變化' : '各構面平均', T({ x: 8.7, y: 1.9, w: 3.8, h: 0.45, fontSize: 18, bold: true, color: PPT.navy }));
    M.dims.forEach(function (d, i) {
      var y = 2.5 + i * 0.78;
      s.addText(d.dim, T({ x: 8.7, y: y, w: 3.8, h: 0.36, fontSize: 15 }));
      s.addText(d.prev === null ? [{ text: d.cur.toFixed(2) + (has ? '（對照期無資料）' : ''), options: { color: PPT.blue, bold: true } }]
        : [{ text: d.prev.toFixed(2) + ' → ' + d.cur.toFixed(2) + '　', options: { color: PPT.blue, bold: true } }, { text: arrow(d.d) + ' ' + sgn(d.d), options: { color: dcol(d.d), bold: true } }], T({ x: 8.7, y: y + 0.33, w: 3.8, h: 0.36, fontSize: 15 }));
    });

    // 5 各題變化
    var order = has ? M.cmp.slice().sort(function (a, b) { return b.d - a.d; }).concat(M.rows.filter(function (r) { return r.d === null; })) : M.rows.slice().sort(function (a, b) { return b.cur - a.cur; });
    s = pptPage(pptx, has ? '各題變化' : '各題平均', has ? M.curName + '　vs　' + M.prevName + '；依進步幅度排序，括號內為變化量　｜　' + M.who : M.curName + '；由高到低　｜　' + M.who, foot);
    var cats = order.map(function (r) { return r.code + ' ' + r.title.replace(/。$/, '') + (has ? (r.d === null ? '（對照期無此題）' : '（' + sgn(r.d) + '）') : ''); }), ser = [];
    if (has) ser.push({ name: M.prevName, labels: cats, values: order.map(function (r) { return r.prev === null ? 0 : +r.prev.toFixed(2); }) });
    ser.push({ name: M.curName, labels: cats, values: order.map(function (r) { return +r.cur.toFixed(2); }) });
    s.addChart(pptx.ChartType.bar, ser, { x: 0.4, y: 1.55, w: 12.5, h: 5.4, barDir: 'bar', barGrouping: 'clustered', barGapWidthPct: 40, catAxisOrientation: 'maxMin', valAxisMinVal: 1, valAxisMaxVal: 5, valAxisMajorUnit: 1,
      chartColors: has ? [PPT.prev, PPT.blue] : [PPT.blue], showLegend: has, legendPos: 'b', legendFontFace: PPT.font, legendFontSize: 12,
      catAxisLabelFontFace: PPT.font, catAxisLabelFontSize: order.length > 16 ? 10 : 11, valAxisLabelFontFace: PPT.font, valAxisLabelFontSize: 10, valGridLine: { color: PPT.line, size: 0.75 },
      showValue: true, dataLabelFormatCode: '0.00', dataLabelFontFace: PPT.font, dataLabelFontSize: 9, dataLabelColor: PPT.ink });

    // 6 分組差異（有篩選對象時不放，因為整份已經是該分組）
    if (!filt.role && !filt.site && !filt.years) {
      var G = ssGroups(cur, has ? M.prev : '');
      if (G.rows.length > 1) {
        s = pptPage(pptx, '分組差異', M.curName + '　｜　全題平均＝各題平均的平均' + (has ? '；較對照期＝與' + M.prevName + '同一分組相比' : ''), foot);
        var hd = function (t, al) { return { text: t, options: { bold: true, color: PPT.white, fill: { color: PPT.navy }, fontFace: PPT.font, fontSize: 14, align: al || 'center', valign: 'middle' } }; };
        var tbl = [[hd('分組', 'left'), hd('人數'), hd('全題平均')].concat(has ? [hd('較對照期')] : []).concat([hd('整體滿意 E1'), hd('留任 E3'), hd('備註', 'left')])];
        var lastCat = null;
        G.rows.forEach(function (r) {
          var b = { fontFace: PPT.font, fontSize: 13, valign: 'middle', color: PPT.ink, align: 'center' }, top = r.cat !== lastCat && lastCat !== null; lastCat = r.cat;
          var fill = r.cat === '' ? { fill: { color: PPT.card2 } } : {}, num = function (v, red) { return { text: v === null ? '—' : v.toFixed(2), options: Object.assign({}, b, fill, red && v !== null && v < SS_LOW ? { color: PPT.red, bold: true } : {}) }; };
          var note = [r.n < SS_SMALL_N2 ? '人數少於 5' : '', r.tag || ''].filter(Boolean).join('；');
          var line = [{ text: (r.cat ? r.cat + '｜' : '') + r.label, options: Object.assign({}, b, fill, { align: 'left', bold: true }) }, { text: r.n + (r.n < SS_SMALL_N2 ? '＊' : ''), options: Object.assign({}, b, fill) }, num(r.all, true)];
          if (has) line.push({ text: r.d === null ? '—' : arrow(r.d) + ' ' + sgn(r.d), options: Object.assign({}, b, fill, { color: r.d === null ? PPT.grey : dcol(r.d), bold: true }) });
          line.push(num(r.e1, true), num(r.e3, true), { text: note, options: Object.assign({}, b, fill, { align: 'left', fontSize: 11, color: r.tag === '同類最低' ? PPT.orange : PPT.grey }) });
          tbl.push(line);
        });
        var rh = Math.min(0.4, 4.75 / tbl.length);
        s.addTable(tbl, { x: 0.6, y: 1.65, w: 12.1, colW: has ? [3.0, 0.9, 1.4, 1.5, 1.6, 1.3, 2.4] : [3.4, 1.0, 1.6, 1.8, 1.5, 2.8], rowH: rh, border: { type: 'solid', color: PPT.line, pt: 0.75 } });
        s.addText('＊人數少於 5 人：平均值容易受單一填答影響，也較容易推測填答者，對外呈現前請斟酌。備註的最高、最低是同一種分組方式內的全題平均比較。' + (G.skipped.length ? '　本期' + G.skipped.join('、') + '只有一組有資料，未列。' : ''), T({ x: 0.6, y: 6.72, w: 12.1, h: 0.3, fontSize: 11, color: PPT.grey }));
      }
    }

    // 7 附錄：各構面逐題
    M.dims.forEach(function (d) {
      var rs = M.rows.filter(function (r) { return r.dim === d.dim; }), PER = 8;
      for (var i = 0; i < rs.length; i += PER) {
        var pages = Math.ceil(rs.length / PER);
        var sl = pptPage(pptx, '附錄｜' + d.dim + (pages > 1 ? '（' + (i / PER + 1) + '/' + pages + '）' : ''), M.curName + (has ? '　vs　' + M.prevName : '') + '　｜　' + M.who, foot);
        var h2 = function (t, al) { return { text: t, options: { bold: true, color: PPT.white, fill: { color: PPT.navy }, fontFace: PPT.font, fontSize: 15, align: al || 'center', valign: 'middle' } }; };
        var tb = [[h2('題目', 'left')].concat(has ? [h2(M.prevName)] : []).concat([h2(M.curName)]).concat(has ? [h2('變化')] : [])];
        rs.slice(i, i + PER).forEach(function (r) {
          var b = { fontFace: PPT.font, fontSize: 15, valign: 'middle', color: PPT.ink, align: 'center' };
          var line = [{ text: r.code + '　' + r.title, options: Object.assign({}, b, { align: 'left' }) }];
          if (has) line.push({ text: r.prev === null ? '—' : r.prev.toFixed(2), options: Object.assign({}, b, { color: PPT.grey }) });
          line.push({ text: r.cur.toFixed(2), options: Object.assign({}, b, { bold: true }, r.low ? { fill: { color: PPT.orangeBg }, color: PPT.orange } : {}) });
          if (has) line.push({ text: r.d === null ? '—' : arrow(r.d) + ' ' + sgn(r.d), options: Object.assign({}, b, { bold: true, color: r.d === null ? PPT.grey : dcol(r.d) }) });
          tb.push(line);
        });
        sl.addTable(tb, { x: 0.6, y: 1.7, w: 12.1, colW: has ? [7.3, 1.6, 1.6, 1.6] : [9.6, 2.5], rowH: 0.55, border: { type: 'solid', color: PPT.line, pt: 0.75 } });
        sl.addText('橘色底＝低分警示（平均低於 ' + SS_LOW + '，或 1–2 分占比達 20%）', T({ x: 0.6, y: 6.7, w: 12.1, h: 0.3, fontSize: 11, color: PPT.grey }));
      }
    });
    var name = '滿意度結果_' + M.curName + (has ? '對照' + M.prevName : '') + '_' + M.who.replace(/[、\s]+/g, '') + '_' + pptDate() + '.pptx';
    pptSave(pptx, name.replace(/[\\/:*?"<>|()（）]/g, ''), done);
  });
}

/* ---------- 開放意見：簡報（依構面） ---------- */
function pptOpen() {
  pptLoad('pptMsg2', function (done) {
    var w = val('oWave'), it = (val('oItem') || '').split(' ')[0], segs = ssOpenSegs(w, it);
    if (!segs.length) throw '沒有意見可匯出';
    var wname = ssWaveName(w), pptx = pptNew(), foot = '耕莘醫院麻醉部｜員工滿意度調查｜' + wname + '｜開放意見';
    var counts = SS_DIMS.map(function (d) { return [d[1], segs.filter(function (x) { return x.dim === d[0]; }).length]; }).filter(function (c) { return c[1]; });
    pptCover(pptx, '耕莘醫院麻醉部', '員工滿意度調查｜開放意見', wname + '　｜　依構面分類，共 ' + segs.length + ' 則\n' + counts.map(function (c) { return c[0].replace(/（.*）/, '') + ' ' + c[1]; }).join('　'), '以下為同仁填答原文，尚未去識別化；對外呈現前請先處理');
    SS_DIMS.forEach(function (d) {
      var texts = segs.filter(function (x) { return x.dim === d[0]; }).map(function (x) { return x.text; });
      if (!texts.length) return;
      var pages = [], cur = [], used = 0;   // 每頁約 13 行（18 級字一行約 44 個中文字）
      texts.forEach(function (t) { var need = Math.ceil(t.length / 44) + 0.4; if (cur.length && used + need > 13) { pages.push(cur); cur = []; used = 0; } cur.push(t); used += need; });
      if (cur.length) pages.push(cur);
      pages.forEach(function (pg, i) {
        var s = pptPage(pptx, d[1] + (pages.length > 1 ? '（' + (i + 1) + '/' + pages.length + '）' : ''), wname + '　｜　本構面 ' + texts.length + ' 則', foot);
        s.addShape(pptx.ShapeType.rect, { x: 0.6, y: 1.7, w: 0.09, h: 4.55, fill: { color: SS_DIM_COLOR[d[0]] }, line: { color: SS_DIM_COLOR[d[0]] } });
        pptCard(pptx, s, 0.69, 1.7, 12.01, 4.55);
        var big = pg.length === 1 && pg[0].length > 380;
        s.addText(pg.map(function (t) { return { text: t, options: { bullet: true, breakLine: true, paraSpaceAfter: 7 } }; }), T({ x: 0.95, y: 1.85, w: 11.5, h: 4.25, fontSize: big ? 14 : 18, valign: 'top', fit: 'shrink' }));
        s.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 6.4, w: 12.1, h: 0.5, rectRadius: 0.05, fill: { color: PPT.orangeBg }, line: { color: 'EBD9C1', width: 0.75 } });
        s.addText('處理路徑／回應：', T({ x: 0.8, y: 6.4, w: 11.7, h: 0.5, fontSize: 14, color: PPT.orange, bold: true, valign: 'middle' }));
      });
    });
    pptSave(pptx, ('滿意度開放意見_' + wname + (it ? '_' + it : '') + '_依構面_' + pptDate() + '.pptx').replace(/[\\/:*?"<>|()（）]/g, ''), done);
  });
}
