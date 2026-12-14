// Turns a Project Gutenberg plain-text file into { chapters: [{ t, p: [paragraphs] }] }.
'use strict';

const PATS = [
  /^(CHAPTER|Chapter|CHAP\.|ГЛАВА|Глава)\s+[IVXLCDM0-9]+\b.*$/,
  /^(BOOK|Book|КНИГА|Книга)\s+[IVXLC0-9]+\b.*$/,
  /^(PART|Part|ЧАСТЬ|Часть)\s+[IVXLC0-9]+\b.*$/,
  /^(LETTER|Letter|LECTURE|Lecture|SECTION|Section|ESSAY|DISCOURSE|Discourse|CANTO|ACT|Act|STAVE|SCENE)\s+[IVXLC0-9]+\b.*$/,
  /^[IVXLC]+\.?$/,
  /^[IVXLC]+\.\s+[A-ZА-ЯЁ].{2,70}$/,
  /^\d{1,3}\.?$/,
  /^[A-ZА-ЯЁ][A-ZА-ЯЁ0-9 ,;:'’"“”.!?&()-]{3,70}$/
];
const MAJ = /^(BOOK|PART|VOLUME|Book|Part|Volume|FIRST|SECOND|THIRD|FOURTH|FIFTH|КНИГА|ЧАСТЬ|ТОМ)\b.{0,60}$/;
const JUNK = /^(printed in|contents|table of contents|footnotes|page$|preparer|recommended reading|press opinions|index$|transcriber|оглавление|содержание)/i;
const RV = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function clean(t) {
  t = t.replace(/\r/g, '').replace(/﻿/g, '');
  const a = t.match(/\*\*\* ?START OF[^\n]*?\*\*\*/), b = t.search(/\*\*\* ?END OF/);
  const s = a ? a.index + a[0].length : 0, e = b >= 0 ? b : t.length;
  return t.slice(s, e).replace(/^\n+|\n+$/g, '');
}
function paras(block) {
  return block.split(/\n\s*\n/).map(p => p.trim().replace(/\s*\n\s*/g, ' ')).filter(p => p && !/^\[(Illustration|Ilustration)[^\]]*\]$/.test(p));
}
const words = s => (s.match(/\S+/g) || []).length;
function segment(lines, rx) {
  const isHead = (l, i) => rx.test(l.trim()) && (i === 0 || lines[i - 1].trim() === '');
  const heads = [], majors = [];
  lines.forEach((l, i) => { if (isHead(l, i)) heads.push(i); if (MAJ.test(l.trim()) && (i === 0 || lines[i - 1].trim() === '')) majors.push(i); });
  const idx = heads.concat([lines.length]), chs = [];
  for (let k = 0; k < heads.length; k++) {
    let title = lines[heads[k]].trim(), st = heads[k] + 1, j = st;
    while (j < idx[k + 1] && !lines[j].trim()) j++;
    if (j < idx[k + 1]) { const nx = lines[j].trim(); if (nx.length > 4 && nx.length < 80 && !rx.test(nx) && nx.toUpperCase() === nx && /[A-ZА-ЯЁ]/.test(nx)) { title += ' ' + nx; st = j + 1; } }
    const bl = lines.slice(st, idx[k + 1]);
    if (bl.filter(l => rx.test(l.trim())).length >= 3) continue; // a table of contents
    const body = bl.join('\n'), ps = paras(body), nw = words(body);
    if (nw < 150 || nw / Math.max(1, ps.length) < 12 || JUNK.test(title)) continue;
    const mj = majors.filter(m => m < heads[k]);
    chs.push([title, body, nw, mj.length ? lines[mj[mj.length - 1]].trim() : '']);
  }
  const cnt = {}; chs.forEach(c => cnt[c[0]] = (cnt[c[0]] || 0) + 1);
  chs.forEach(c => { if (cnt[c[0]] > 1 && c[3] && c[3] !== c[0]) c[0] = c[3].replace(/\.$/, '') + ' — ' + c[0]; });
  return chs;
}
function tidy(t) {
  t = t.replace(/\s+/g, ' ').replace(/^[\s.\]]+|[\s.\]]+$/g, '');
  if (t === t.toUpperCase() && /[A-Za-z]/.test(t)) t = t.toLowerCase().replace(/(^|[\s(\-—"'“])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  return t.replace(/\b([ivxlc]+)\b/gi, m => /^[ivxlc]+$/i.test(m) && m.length < 8 && !/^(civil|lid|mix|vivid|ill|mill|mild|dim|did|mid|lil)$/i.test(m) ? m.toUpperCase() : m);
}
function num(tok) { if (/^\d+$/.test(tok)) return +tok; let t = 0; for (let i = 0; i < tok.length; i++) { const v = RV[tok[i]], n = RV[tok[i + 1]]; t += n > v ? -v : v; } return t; }
function ordn(title) { const b = title.replace(/\s\(\d+\)$/, ''); const toks = b.match(/\b([IVXLC]+|\d{1,3})\b/g); return [toks ? num(toks[toks.length - 1]) : null, b]; }
function dropToc(chs) {
  while (chs.length > 2) {
    const [o, b] = ordn(chs[0][0]); let k = 1;
    while (k < chs.length && ordn(chs[k][0])[1] === b) k++;
    if (k >= chs.length) break;
    const o2 = ordn(chs[k][0])[0];
    if (o && o2 && o > o2 + 1) chs = chs.slice(k); else break;
  }
  return chs;
}
function split(raw) {
  const t = clean(raw), lines = t.split('\n'), total = words(t);
  let best = null;
  PATS.forEach((rx, pi) => {
    const chs = segment(lines, rx); if (chs.length < 3) return;
    const cov = chs.reduce((s, c) => s + c[2], 0) / Math.max(1, total), avg = chs.reduce((s, c) => s + c[2], 0) / chs.length;
    if (cov < .6 || avg < 400 || avg > 40000) return;
    const sc = cov * 2 + Math.min(chs.length, 60) / 60 - (pi === PATS.length - 1 ? .5 : 0) - (pi === 6 ? .2 : 0);
    if (!best || sc > best[0]) best = [sc, chs];
  });
  let chs;
  if (best) chs = dropToc(best[1].map(c => [tidy(c[0]), c[1]]));
  else {
    chs = []; let cur = [], w = 0;
    for (const p of paras(t)) { cur.push(p); w += words(p); if (w > 4000) { chs.push(['Part ' + (chs.length + 1), cur.join('\n\n')]); cur = []; w = 0; } }
    if (cur.length) chs.push(['Part ' + (chs.length + 1), cur.join('\n\n')]);
  }
  const out = [];
  for (const [title, body] of chs) {
    let cur = [], w = 0, n = 1; const ps = paras(body);
    for (const p of ps) { cur.push(p); w += words(p); if (w > 8000) { out.push({ t: title + ' (' + n + ')', p: cur }); cur = []; w = 0; n++; } }
    if (cur.length) out.push({ t: title + (n > 1 ? ' (' + n + ')' : ''), p: cur });
  }
  const all = out.reduce((s, c) => s + words(c.p.join(' ')), 0);
  return { chapters: out, total_chapters: out.length, words: all, all_words: all };
}
module.exports = { split };
