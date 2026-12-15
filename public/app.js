// Infinite Library — application shell: views, catalog, reader, account storage, librarian.
{
'use strict';
const ROOMS = window.IL_ROOMS, BOOKS = window.IL_BOOKS;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const book = id => BOOKS.find(b => b.id === id);
const ROOM_HINTS = [['forbidden', /horror|ghost|vampire|gothic|supernatural|occult/], ['science', /science|biology|physics|chemistry|astronomy|geology|natural history|evolution|zoology|botany|medicine/], ['cs', /computer|logic|machin|invent|technology|engineering|telegraph/], ['math', /mathemat|arithmetic|geometry|algebra|calculus|puzzle/], ['history', /history|war|biography|travel|exploration|ancient/], ['philosophy', /philosoph|ethic|religio|politic|psycholog|stoic/], ['art', /\bart\b|painting|architecture|music|sculpture|drawing|design/]];
function guessRoom(text) { const t = (text || '').toLowerCase(); for (const [r, rx] of ROOM_HINTS) if (rx.test(t)) return r; return 'literature'; }
// Make an online catalog book known to the whole app (catalog cards, reader, 3D personal shelf).
function registerBook(m) {
  if (!m || !m.id) return null; let b = book(m.id); if (b) return b;
  const subj = (m.subjects || []).concat(m.shelves || []);
  b = { id: String(m.id), room: m.room || guessRoom(subj.join(' ')), title: m.title || 'Book #' + m.id, author: m.author || 'Unknown', year: m.year ?? null,
    desc: m.desc || (subj.length ? 'Subjects: ' + subj.slice(0, 4).join('; ') + '.' : 'A public-domain book from Project Gutenberg.'), concepts: [], online: true, lang: m.lang || '' };
  BOOKS.push(b); return b;
}
const metaOf = id => { const b = book(id); return b && b.online ? { title: b.title, author: b.author, room: b.room, desc: b.desc, lang: b.lang } : {}; };
let sessionTag = '';
const accounts = 'BroadcastChannel' in window ? new BroadcastChannel('il_account') : null;
function resetAccount(notify = false) {
  if (notify) accounts?.postMessage('changed');
  document.body.hidden = true;
  location.reload();
}
if (accounts) accounts.onmessage = () => resetAccount();
addEventListener('pageshow', e => { if (e.persisted) resetAccount(); });
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || Store.mode === 'pending') return;
  try {
    const c = await api('/api/config');
    if ((c.tag || '') !== sessionTag) resetAccount();
  } catch {}
});
const api = async (url, opt = {}) => { const r = await fetch(url, { credentials: 'same-origin', ...opt, headers: { 'content-type': 'application/json', ...(sessionTag ? { 'X-Library-Session': sessionTag } : {}), ...(opt.headers || {}) } }); let j = null; try { j = await r.json(); } catch (_) {} if (!r.ok) { if (r.status === 401 && sessionTag) resetAccount(); const e = new Error((j && j.error) || 'HTTP ' + r.status); e.status = r.status; e.body = j; throw e; } return j; };
const room = id => ROOMS.find(r => r.id === id);
const yearStr = y => y == null ? '' : y < 0 ? `c. ${-y} BC` : String(y);
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const coarse = matchMedia('(pointer:coarse)').matches;
if (coarse) document.body.classList.add('coarse');
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 3200); }
function when(ts) { if (!ts) return ''; const d = new Date(ts), s = (Date.now() - ts) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); }

// ---------- covers ----------
function coverSVG(b) {
  const r = room(b.room); const base = shade(r.color, parseInt(b.id) % 5);
  const words = b.title.split(' '); const lines = []; let cur = '';
  const max = b.title.length > 40 ? 15 : 13;
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (t.length > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur);
  const fs = lines.length > 4 ? 18 : 22;
  return `<svg viewBox="0 0 256 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(b.title)} cover"><defs><linearGradient id="g${b.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs><rect width="256" height="360" fill="${base}"/><rect width="256" height="360" fill="url(#g${b.id})"/><rect x="0" width="10" height="360" fill="#000" opacity=".25"/><rect x="16" y="14" width="226" height="332" fill="none" stroke="#d8b46a" stroke-width="3"/><rect x="24" y="22" width="210" height="316" fill="none" stroke="#d8b46a" stroke-width="1"/>${lines.slice(0, 6).map((l, i) => `<text x="128" y="${86 + i * (fs + 9)}" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="600" font-size="${fs}" fill="#f2e2bc">${esc(l)}</text>`).join('')}<circle cx="128" cy="252" r="15" fill="none" stroke="#d8b46a" stroke-width="4"/><circle cx="128" cy="252" r="4" fill="#d8b46a"/><text x="128" y="310" text-anchor="middle" font-family="'EB Garamond', Georgia, serif" font-style="italic" font-size="17" fill="#d8b46a">${esc(b.author)}</text></svg>`;
}
function coverHTML(b) { return coverSVG(b); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255; let h = 0; const d = max - min; if (d) { const R = r / 255, G = g / 255, B = b / 255; h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4; h *= 60; if (h < 0) h += 360; } const s = Math.min(45, (d / (1 - Math.abs(max + min - 1) || 1)) * 100); return `hsl(${Math.round(h)},${Math.round(s)}%,${16 + k * 2}%)`; }

// ---------- account storage (server database) ----------
const Store = {
  mode: 'pending', docs: new Map(), guestKeys: new Set(), queue: [], chains: new Map(), listeners: [], name: '', user: null, ai: false,
  on(fn) { this.listeners.push(fn); }, emit() { this.listeners.forEach(f => f()); },
  async init() {
    try { const c = await api('/api/config'); ILPrivacy.setStorage(c.storage); sessionTag = c.tag || ''; this.registration = c.registration && c.policy === '2026-12-15.2';
      this.ai = c.ai; this.user = c.user; if (c.catalog) $('#catSize').textContent = c.catalog.toLocaleString(); } catch (e) { this.mode = 'offline'; this.emit(); return; }
    if (this.user) await this.loadDocs(); else { this.mode = 'guest'; this.emit(); }
    setMode();
  },
  async loadDocs(importGuest = false) {
    try {
      const { docs } = await api('/api/docs');
      // carry over only what was done while signed out, never another account's data
      const guest = importGuest && this.mode === 'guest' ? new Map([...this.guestKeys].filter(k => this.docs.has(k)).map(k => [k, this.docs.get(k)])) : new Map();
      this.guestKeys = new Set();
      this.docs = new Map(docs.map(d => [d.id, d.data])); this.name = this.user.name; this.mode = 'db';
      for (const [k, v] of guest) if (!this.docs.has(k)) this.set(k, v); // keep what was done before signing in
      for (const [, v] of this.docs) if (v && v.bookId && !book(v.bookId)) registerBook({ id: v.bookId, ...(v.meta || {}) });
      this.emit();
    } catch (e) { this.mode = 'offline'; this.emit(); toast('Could not load your saved library.'); }
  },
  set(id, data) {
    if (data && data.bookId && !data.meta && book(data.bookId)?.online) data = { ...data, meta: metaOf(data.bookId) };
    this.docs.set(id, data); if (this.mode === 'guest') this.guestKeys.add(id); this.emit(); if (this.mode === 'db') this.push('PUT', id, data);
  },
  del(id) { this.docs.delete(id); this.guestKeys.delete(id); this.emit(); if (this.mode === 'db') this.push('DELETE', id); },
  push(method, id, data) {
    const prev = this.chains.get(id) || Promise.resolve();
    const next = prev.then(() => api('/api/docs/' + encodeURIComponent(id), { method, keepalive: document.hidden, body: method === 'PUT' ? JSON.stringify(data) : '{}' }))
      .catch(e => { if (e.status === 401) { if (this.mode === 'db') { this.mode = 'guest'; this.user = null; this.docs = new Map(); this.guestKeys = new Set(); this.emit(); toast('Your session ended. Sign in again to keep saving.'); } } else toast(e.message === 'Your library storage is full.' ? e.message : 'A change could not be saved.'); });
    this.chains.set(id, next);
    next.finally(() => { if (this.chains.get(id) === next) this.chains.delete(id); });
  },
  all(prefix) { return [...this.docs.entries()].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => ({ id: k, ...v })); },
  get(id) { return this.docs.get(id); }
};
const progressOf = id => Store.get('p_' + id);
const isSaved = id => !!Store.get('s_' + id);
function recent() { return Store.all('h_').sort((a, b) => b.at - a.at); }

let UI = null;
// ---------- views & routing ----------
const VIEWS = ['library', 'catalog', 'universe', 'mine'];
let view = null, worldReady = false, worldStarted = false;
function show(v, push) {
  if (!VIEWS.includes(v)) v = 'library';
  view = v;
  VIEWS.forEach(x => $('#v-' + x).classList.toggle('hidden', x !== v));
  $$('#nav button[data-v]').forEach(b => b.setAttribute('aria-current', b.dataset.v === v));
  if (push !== false && location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  if (v === 'library') { startWorld(); if (worldReady && $('#reader').classList.contains('hidden')) World.resume(); } else if (worldReady) World.pause();
  if (v === 'universe') { Universe.start(); } else Universe.stop();
  if (v === 'catalog') renderCatalog();
  if (v === 'mine') renderMine();
  $('#tip').classList.add('hidden');
  UI && UI.viewChanged(v);
}
$$('#nav button[data-v]').forEach(b => b.onclick = () => show(b.dataset.v));
addEventListener('hashchange', () => show(location.hash.slice(1), false));

// ---------- theme & quality ----------
const rootEl = document.documentElement;
function curTheme() { return rootEl.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }
function applyTheme(t) { rootEl.dataset.theme = t; $('#themeBtn').textContent = t === 'dark' ? 'Light' : 'Dark'; UI && UI.themeChanged(); }
$('#themeBtn').onclick = () => { const t = curTheme() === 'dark' ? 'light' : 'dark'; applyTheme(t); savePrefs({ theme: t }); };
const limitedDevice = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
let quality = limitedDevice ? 'low' : coarse ? (Math.min(screen.width, screen.height) >= 700 ? 'medium' : 'low') : 'high';
$('#quality').value = quality;
$('#quality').onchange = e => { quality = e.target.value; savePrefs({ quality }); if (worldReady) { World.setQuality(quality); toast('Graphics: ' + quality); } };
function savePrefs(p) { Store.set('prefs', { ...(Store.get('prefs') || {}), ...p, type: 'prefs' }); }
let prefsApplied = false;
function applyPrefs() {
  const p = Store.get('prefs'); if (!p || prefsApplied) return; prefsApplied = true;
  if (p.theme) applyTheme(p.theme);
  if (p.quality && p.quality !== quality) { quality = p.quality; $('#quality').value = quality; if (worldReady) World.setQuality(quality); }
  UI && UI.segs();
  if (p.rsize) rsize = p.rsize;
}
applyTheme(curTheme());

// ---------- 3D world ----------
function startWorld() {
  if (worldStarted) return; worldStarted = true;
  const bar = $('#loadBar'), msg = $('#loadMsg');
  if (!window.THREE || !window.World) { msg.textContent = 'The 3D engine could not load. The catalog, reader and librarian still work.'; return; }
  bar.style.width = '40%'; msg.textContent = 'Raising the rotunda and nine wings…';
  setTimeout(async () => {
    try {
      await World.init($('#gl'), {
        quality, map: drawMini,
        room: setRoom, hover: showTip, shelf: id => { activeRoom = id; show('catalog'); toast('Showing the ' + room(id).name); },
        openBook: id => { window.Sound && Sound.sfx('open'); openReader(id, { origin: '3d' }); }, toast,
        fly: on => UI.onFly(on), fps: f => { $('#fps').textContent = f + ' fps'; },
        built: info => { console.log('world built', info); }
      });
      worldReady = true; bar.style.width = '100%'; msg.textContent = 'Welcome.'; UI.worldReady();
      setTimeout(() => $('#loader').classList.add('hidden'), 350);
      World.setPersonal(Store.all('s_').sort((a, b) => b.at - a.at).map(s => s.bookId));
      if (view !== 'library') World.pause();
    } catch (e) { console.error(e); msg.textContent = 'The 3D view could not start on this device (' + (e.message || e) + '). Try the Low graphics setting, or use the Catalog.'; }
  }, 60);
}
const roomBtns = $('#rooms');
roomBtns.innerHTML = ROOMS.map(r => `<button data-r="${r.id}"><i style="background:${r.color}"></i>${esc(r.name)}</button>`).join('');
roomBtns.onclick = e => { const b = e.target.closest('button'); if (!b || !worldReady) return; World.travelTo(b.dataset.r); roomBtns.classList.remove('open'); $('#roomsToggle').setAttribute('aria-expanded', false); };
let cardT;
function setRoom(id) {
  const r = room(id); if (!r) return;
  $('#roomName').textContent = r.name; $('#roomBlurb').textContent = r.blurb; $('#roomDot').style.background = r.color; $('#roomDot').style.color = r.color;
  const c = $('#roomCard'); c.classList.remove('fade'); clearTimeout(cardT); cardT = setTimeout(() => c.classList.add('fade'), 5500);
  $$('#rooms button').forEach(b => b.setAttribute('aria-current', b.dataset.r === id));
}
setRoom('hall');
function showTip(d, at) {
  const tip = $('#tip');
  if (!d || !at || coarse) { tip.classList.add('hidden'); return; }
  if (d.kind === 'book') { const b = book(d.id); tip.innerHTML = `<b>${esc(b.title)}</b><div class="m">${esc(b.author)} · ${esc(room(b.room).short)} · ${yearStr(b.year)}</div><p>${esc(b.desc)}</p>`; }
  else tip.innerHTML = `<b>${esc(d.label)}</b>`;
  tip.classList.remove('hidden');
  const x = Math.min(innerWidth - tip.offsetWidth - 10, at[0] + 16), y = Math.min(innerHeight - tip.offsetHeight - 10, at[1] + 16);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
$('#gl').addEventListener('pointermove', e => { const t = $('#tip'); if (!t.classList.contains('hidden')) { t.style.left = Math.min(innerWidth - t.offsetWidth - 10, e.clientX + 16) + 'px'; t.style.top = Math.min(innerHeight - t.offsetHeight - 10, e.clientY + 16) + 'px'; } });

// minimap
const mini = $('#miniCv'), mg = mini.getContext('2d');
let lastMap;
function drawMini(pos, yaw, currentRoom) {
  if (lastMap && lastMap.room === currentRoom && Math.abs(lastMap.yaw - yaw) < .003 &&
      Math.hypot(lastMap.pos.x - pos.x, lastMap.pos.z - pos.z) < .03) return;
  const L = World.layout, s = 2.6, c = 170, st = World.state();
  lastMap = st;
  mg.clearRect(0, 0, 340, 340);
  const P = (x, z) => [c + x * s, c + z * s];
  World.WINGS.forEach((w, i) => {
    const corners = [[L.COR0, -L.CORW], [L.COR1, -L.CORW], [L.COR1, -L.WW], [L.W1, -L.WW], [L.W1, L.WW], [L.COR1, L.WW], [L.COR1, L.CORW], [L.COR0, L.CORW]];
    mg.beginPath(); corners.forEach(([a, l], k) => { const v = L.toWorld(i, a, l); const [x, y] = P(v.x, v.z); k ? mg.lineTo(x, y) : mg.moveTo(x, y); }); mg.closePath();
    mg.fillStyle = w.id === st.room ? hexA(w.color, .55) : 'rgba(212,168,87,.12)'; mg.fill(); mg.strokeStyle = hexA(w.color, .7); mg.lineWidth = 1.5; mg.stroke();
  });
  mg.beginPath(); mg.arc(c, c, L.HR * s, 0, 7); mg.fillStyle = st.room === 'hall' ? 'rgba(217,178,106,.45)' : 'rgba(212,168,87,.16)'; mg.fill(); mg.strokeStyle = 'rgba(217,178,106,.8)'; mg.stroke();
  const [px, py] = P(st.pos.x, st.pos.z), fx = -Math.sin(st.yaw), fz = -Math.cos(st.yaw);
  mg.fillStyle = 'rgba(255,240,200,.25)'; mg.beginPath(); mg.moveTo(px, py); mg.arc(px, py, 36, Math.atan2(fz, fx) - .5, Math.atan2(fz, fx) + .5); mg.closePath(); mg.fill();
  mg.fillStyle = '#fff3d0'; mg.beginPath(); mg.arc(px, py, 5, 0, 7); mg.fill();
}
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }
mini.onclick = e => {
  if (!worldReady) return; const r = mini.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 340 - 170, z = (e.clientY - r.top) / r.height * 340 - 170;
  const d = Math.hypot(x, z) / 2.6; if (d < World.layout.HR) return World.travelTo('hall');
  let a = Math.atan2(x, z); if (a < 0) a += Math.PI * 2; const i = Math.round(a / (Math.PI * 2 / 9)) % 9; World.travelTo(World.WINGS[i].id);
};
// ---------- immersive UI: control panel, joystick, quick settings, menu, immersive mode ----------
UI = (() => {
  const LS = 'il_ui', lib = $('#v-library'), body = document.body;
  const D = { ctlHidden: false, collapsed: false, pos: null, joy: true, map: true, immersive: false, sens: 1, light: 1, vol: .6, sound: false, fly: false, run: false };
  let u = { ...D }; try { u = { ...D, ...JSON.parse(ILPrivacy.device.getItem(LS) || '{}') }; } catch (_) {}
  const save = () => { try { ILPrivacy.device.setItem(LS, JSON.stringify(u)); } catch (_) {} };
  const set = (k, v) => { u[k] = v; save(); };

  // segmented controls with a sliding pill
  function seg(el, cur) {
    el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === cur));
    const on = el.querySelector('[aria-pressed=true]'), pill = el.querySelector('.pill');
    if (on && pill) { pill.style.left = on.offsetLeft + 'px'; pill.style.width = on.offsetWidth + 'px'; }
  }
  const segs = () => { seg($('#modeSeg'), u.fly ? 'fly' : 'walk'); seg($('#qQuality'), quality); seg($('#qTheme'), curTheme()); };

  // ---- sheets (menu, quick settings) ----
  const scrim = $('#scrim');
  function sheet(id, open) {
    const el = $(id), was = el.classList.contains('open'); open = open == null ? !was : open;
    ['#menu', '#qs'].forEach(x => { if (x !== id) $(x).classList.remove('open'); });
    el.classList.toggle('open', open); scrim.classList.toggle('open', open);
    $('#qsBtn').setAttribute('aria-expanded', id === '#qs' && open); $('#menuBtn').setAttribute('aria-expanded', id === '#menu' && open);
    if (open && id === '#qs') requestAnimationFrame(segs);
  }
  const closeSheets = () => { $('#menu').classList.remove('open'); $('#qs').classList.remove('open'); scrim.classList.remove('open'); };
  scrim.onclick = closeSheets;
  $('#qsBtn').onclick = () => sheet('#qs'); $('#qsClose').onclick = closeSheets;
  $('#menuBtn').onclick = () => sheet('#menu');
  $('#menuQs').onclick = () => sheet('#qs', true);
  $('#menu').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; closeSheets(); if (b.dataset.go === 'chat') $('#navChat').click(); else show(b.dataset.go); });
  $('#menuAuth').onclick = () => { closeSheets(); $('#authBtn').click(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });

  // ---- quick settings ----
  $('#qQuality').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('#quality').value = b.dataset.v; $('#quality').dispatchEvent(new Event('change')); seg($('#qQuality'), b.dataset.v); };
  $('#qTheme').onclick = e => { const b = e.target.closest('button'); if (!b) return; applyTheme(b.dataset.v); savePrefs({ theme: b.dataset.v }); seg($('#qTheme'), b.dataset.v); };
  const pct = v => Math.round(v * 100) + '%';
  const slider = (id, k, fn) => { const el = $(id); el.value = u[k]; $(id + 'V').textContent = pct(u[k]); el.oninput = () => { const v = +el.value; $(id + 'V').textContent = pct(v); set(k, v); fn(v); }; };
  slider('#qLight', 'light', v => worldReady && World.setLight(v));
  slider('#qSens', 'sens', v => worldReady && World.setSensitivity(v));
  // full screen
  const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  async function fullscreen(on) {
    try { if (on && !isFs()) await (document.documentElement.requestFullscreen ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.documentElement.webkitRequestFullscreen()); else if (!on && isFs()) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); }
    catch (_) { toast('Full screen was blocked by the browser.'); }
  }
  const fsSync = () => { $('#qFs').checked = isFs(); $('#fsBtn use').setAttribute('href', isFs() ? '#i-unfull' : '#i-full'); $('#fsBtn').setAttribute('aria-pressed', isFs()); setTimeout(() => worldReady && World.resize(), 120); };
  document.addEventListener('fullscreenchange', fsSync); document.addEventListener('webkitfullscreenchange', fsSync);
  if (!fsOK) { $('#qFs').disabled = true; $('#qFsNote').classList.remove('hidden'); $('#fsBtn').classList.add('hidden'); }
  $('#qFs').onchange = e => fullscreen(e.target.checked);
  $('#fsBtn').onclick = () => fullscreen(!isFs());
  // interface visibility
  const vis = () => {
    lib.classList.toggle('noctl', u.ctlHidden); lib.classList.toggle('nojoy', !u.joy); lib.classList.toggle('nomap', !u.map);
    $('#qCtl').checked = !u.ctlHidden; $('#qJoy').checked = u.joy; $('#qMap').checked = u.map; $('#qImm').checked = u.immersive;
    $('#ctl').classList.toggle('collapsed', u.collapsed); $('#ctlCol').setAttribute('aria-expanded', !u.collapsed); $('#ctlCol').setAttribute('aria-label', u.collapsed ? 'Expand controls' : 'Collapse controls');
  };
  $('#qCtl').onchange = e => { set('ctlHidden', !e.target.checked); vis(); };
  $('#qJoy').onchange = e => { set('joy', e.target.checked); vis(); };
  $('#qMap').onchange = e => { set('map', e.target.checked); vis(); };
  $('#qImm').onchange = e => immersive(e.target.checked);
  $('#qResetUi').onclick = () => { Object.assign(u, { ctlHidden: false, collapsed: false, pos: null, joy: true, map: true }); save(); placePanel(); vis(); immersive(false); toast('Interface layout reset'); };

  // ---- the control panel ----
  const ctl = $('#ctl');
  $('#ctlCol').onclick = () => { set('collapsed', !u.collapsed); vis(); requestAnimationFrame(() => { placePanel(); segs(); }); };
  $('#ctlHide').onclick = () => { set('ctlHidden', true); vis(); toast('Controls hidden · tap “Show controls” to bring them back'); };
  $('#showCtl').onclick = () => { set('ctlHidden', false); vis(); requestAnimationFrame(segs); };
  function placePanel() {
    if (!u.pos) { ctl.style.left = ctl.style.top = ''; ctl.style.right = ctl.style.bottom = ''; return; }
    const r = lib.getBoundingClientRect(), w = ctl.offsetWidth, h = ctl.offsetHeight, top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topH')) || 48;
    const x = Math.min(Math.max(8, u.pos.x * r.width), r.width - w - 8), y = Math.min(Math.max(top + 8, u.pos.y * r.height), r.height - h - 8);
    Object.assign(ctl.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
  }
  { // drag the panel by its grip
    const g = $('#ctlGrip'); let d = null;
    g.addEventListener('pointerdown', e => { e.preventDefault(); const r = ctl.getBoundingClientRect(); d = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false }; g.setPointerCapture(e.pointerId); });
    g.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; d.moved = true; const r = lib.getBoundingClientRect(); u.pos = { x: (e.clientX - d.dx) / r.width, y: (e.clientY - d.dy) / r.height }; placePanel(); });
    const end = e => { if (!d || e.pointerId !== d.id) return; if (d.moved) save(); d = null; };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('dblclick', () => { set('pos', null); placePanel(); });
  }
  addEventListener('resize', () => { placePanel(); segs(); });
  // movement mode
  $('#modeSeg').onclick = e => { const b = e.target.closest('button'); if (b && worldReady) World.setFly(b.dataset.v === 'fly'); };
  const runSync = () => { $('#runB').setAttribute('aria-pressed', u.run); worldReady && World.setRun(u.run); };
  $('#runB').onclick = () => { set('run', !u.run); runSync(); };
  const hold = (b, fn, stop) => {
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('held'); try { b.setPointerCapture(e.pointerId); } catch (_) {} fn(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, () => { b.classList.remove('held'); stop && stop(); }));
  };
  hold($('#upB'), () => worldReady && World.setVert(1), () => worldReady && World.setVert(0));
  hold($('#dnB'), () => worldReady && World.setVert(-1), () => worldReady && World.setVert(0));
  { // zoom: tap for one step, hold to keep zooming
    let zt = null; const zoom = d => { if (!worldReady) return; World.zoom(d); clearInterval(zt); zt = setInterval(() => World.zoom(d * .35), 90); };
    hold($('#zinB'), () => zoom(-6), () => clearInterval(zt)); hold($('#zoutB'), () => zoom(6), () => clearInterval(zt));
  }
  $('#resetB').onclick = () => { if (worldReady) { World.resetView(); toast('Camera reset'); } };
  $('#homeB').onclick = () => { if (worldReady) { World.goHome(); toast('Returning to the Grand Hall entrance'); } };
  function onFly(on) {
    u.fly = on; save(); ctl.classList.toggle('flying', on); seg($('#modeSeg'), on ? 'fly' : 'walk');
    $('#upB').disabled = $('#dnB').disabled = false; $('#joyLab').textContent = on ? 'Fly' : 'Walk';
  }

  // ---- joystick: smooth, diagonal, dead zone and response curve ----
  {
    const joy = $('#joy'), knob = joy.querySelector('.knob'), ar = { n: joy.querySelector('.n'), s: joy.querySelector('.s'), w: joy.querySelector('.w'), e: joy.querySelector('.e') };
    let id = null, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const tick = () => {
      cx += (tx - cx) * .35; cy += (ty - cy) * .35; // smoothing
      if (Math.abs(cx) < .002 && Math.abs(cy) < .002 && id === null) { cx = cy = 0; raf = 0; worldReady && World.setMove(0, 0); return; }
      worldReady && World.setMove(cx, cy); raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const mv = e => {
      const r = joy.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; let m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; m = 1; }
      knob.style.transform = `translate(${x * R * .62}px,${y * R * .62}px)`;
      const dz = .12, k = m < dz ? 0 : Math.pow((m - dz) / (1 - dz), 1.35) / (m || 1); // dead zone + gentle curve
      tx = x * k; ty = -y * k;
      ar.n.classList.toggle('on', ty > .3); ar.s.classList.toggle('on', ty < -.3); ar.e.classList.toggle('on', tx > .3); ar.w.classList.toggle('on', tx < -.3);
      kick();
    };
    joy.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (id !== null) return; id = e.pointerId; joy.setPointerCapture(id); joy.classList.add('active'); mv(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === id) { e.preventDefault(); mv(e); } });
    const end = e => { if (e.pointerId !== id) return; id = null; tx = ty = 0; knob.style.transform = ''; joy.classList.remove('active'); Object.values(ar).forEach(a => a.classList.remove('on')); kick(); };
    joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end); joy.addEventListener('lostpointercapture', end);
    joy.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // no page scroll or zoom while steering
  }
  // keep controls from leaking taps into the 3D scene behind them
  ['pointerdown', 'wheel'].forEach(t => [ctl, $('#showCtl'), $('#wing'), $('#mini')].forEach(el => el.addEventListener(t, e => e.stopPropagation(), { passive: true })));

  // ---- rooms dropdown ----
  $('#roomsToggle').onclick = () => { const o = !$('#rooms').classList.contains('open'); $('#rooms').classList.toggle('open', o); $('#roomsToggle').setAttribute('aria-expanded', o); };
  addEventListener('pointerdown', e => { if (!e.target.closest('#wing')) { $('#rooms').classList.remove('open'); $('#roomsToggle').setAttribute('aria-expanded', false); } }, true);

  // ---- immersive mode ----
  let peekT = null;
  function immersive(on) {
    set('immersive', on); body.classList.toggle('immersive', on && view === 'library'); body.classList.remove('peek'); $('#qImm').checked = on;
    $('#immBtn').setAttribute('aria-pressed', on); if (on) { closeSheets(); toast('Immersive mode · tap the screen to show the interface'); }
    requestAnimationFrame(() => { placePanel(); segs(); });
  }
  function peek() { if (!body.classList.contains('immersive')) return; body.classList.add('peek'); clearTimeout(peekT); peekT = setTimeout(() => body.classList.remove('peek'), 3500); }
  $('#immBtn').onclick = () => immersive(!u.immersive);
  $('#immExit').onclick = () => immersive(false);
  lib.addEventListener('pointerdown', e => { if (!e.target.closest('#ctl,#joy')) peek(); });
  lib.addEventListener('mousemove', e => { if (e.clientY < 70) peek(); });
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return; if (view !== 'library' || !$('#reader').classList.contains('hidden')) return;
    if (e.code === 'KeyI') immersive(!u.immersive);
    else if (e.code === 'KeyH' && worldReady) World.goHome();
    else if (e.key === '?') sheet('#qs');
  });

  // ---- library ambience (quiet hall: distant wind and a crackling fire) ----
  let soundOn = false;
  async function ambience() {
    if (!window.RoomAudio) return;
    const amb = window.Sound ? Sound.state.amb.on : u.sound;
    const want = amb && view === 'library' && $('#reader').classList.contains('hidden') && !(window.RoomBook && RoomBook.state.open);
    if (want && !soundOn) {
      soundOn = true; const ok = await RoomAudio.start();
      if (!ok) { soundOn = false; toast('Sound is not supported in this browser.'); window.Sound && Sound.setAmbience(false); return; }
      RoomAudio.setMix({}); RoomAudio.setAuto({ fire: .35, wind: .14 }); RoomAudio.setVolume(.8); RoomAudio.setMuted(false);
    } else if (!want && soundOn) { soundOn = false; if (!(window.RoomBook && RoomBook.state.open)) RoomAudio.setMuted(true); }
  }

  // ---- contextual: hide movement controls while a book is opening; keep state in sync ----
  setInterval(() => { if ((window.Sound ? Sound.state.amb.on : u.sound) || soundOn) ambience(); if (!worldReady || view !== 'library') return; const st = World.state(); lib.classList.toggle('bookfocus', st.openBook); }, 300);
  setTimeout(() => $('#help').classList.add('fade'), 12000);

  // first paint
  vis(); placePanel(); runSync(); if (u.immersive) immersive(true);
  requestAnimationFrame(segs); document.fonts && document.fonts.ready.then(segs);
  return {
    onFly, segs, ambience, closeSheets,
    worldReady() { World.setLight(u.light); World.setSensitivity(u.sens); World.setRun(u.run); if (u.fly) World.setFly(true); onFly(World.fly); },
    viewChanged(v) { body.dataset.view = v; body.classList.toggle('immersive', u.immersive && v === 'library'); $$('#menu [data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go === v)); ambience(); requestAnimationFrame(segs); },
    themeChanged() { seg($('#qTheme'), curTheme()); }
  };
})();

// ---------- catalog ----------
let activeRoom = '', authorF = '';
const authors = [...new Set(BOOKS.filter(b => !b.online).map(b => b.author))].sort((a, b) => a.split(' ').pop().localeCompare(b.split(' ').pop()));
$('#author').innerHTML += authors.map(a => `<option>${esc(a)}</option>`).join('');
$('#author').onchange = e => { authorF = e.target.value; renderCatalog(); };
$('#q').oninput = () => renderCatalog(); $('#sort').onchange = () => renderCatalog(); $('#lang').onchange = () => { lastQ = null; renderCatalog(); };
const RU = { 'толстой': 'tolstoy', 'достоевский': 'dostoyevsky', 'чехов': 'chekhov', 'пушкин': 'pushkin', 'гоголь': 'gogol', 'тургенев': 'turgenev', 'лермонтов': 'lermontov', 'шекспир': 'shakespeare', 'диккенс': 'dickens', 'дюма': 'dumas', 'гюго': 'hugo', 'жюль верн': 'jules verne', 'верн': 'verne', 'дарвин': 'darwin', 'платон': 'plato', 'аристотель': 'aristotle', 'гомер': 'homer', 'данте': 'dante', 'гёте': 'goethe', 'гете': 'goethe', 'кафка': 'kafka', 'уайльд': 'wilde', 'по': 'poe', 'конан дойл': 'conan doyle', 'марк твен': 'mark twain', 'ницше': 'nietzsche', 'кант': 'kant', 'война и мир': 'war and peace', 'преступление и наказание': 'crime and punishment', 'анна каренина': 'anna karenina' };
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
function latin(q) { const l = q.toLowerCase().trim(); if (!/[а-яё]/.test(l)) return null; if (RU[l]) return RU[l]; return l.split(/\s+/).map(w => RU[w] || w.replace(/ий$/, 'y').replace(/[а-яё]/g, c => TR[c] ?? c)).join(' '); }
let lastQ = null, onT = null, onCtl = null;
function onlineSearch(q) {
  const box = $('#online'), lang = $('#lang').value, key = q + '|' + lang;
  if (key === lastQ) return; lastQ = key; clearTimeout(onT); if (onCtl) onCtl.abort();
  if (q.length < 2) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="sec"><h2>Project Gutenberg</h2><span class="count">Searching…</span></div>`;
  onT = setTimeout(async () => {
    onCtl = new AbortController(); const alt = latin(q);
    try {
      const go = query => api('/api/search?' + new URLSearchParams({ q: query, lang, limit: 40 }), { signal: onCtl.signal });
      let r = await go(q); if (!r.results.length && alt) r = await go(alt);
      if (!r.results.length && lang !== 'all') { const r2 = await go(alt || q).catch(() => null); if (r2) r = r2; }
      const res = r.results.filter(m => !BOOKS.some(b => b.id === m.id && !b.online));
      res.forEach(registerBook);
      box.innerHTML = `<div class="sec"><h2>Project Gutenberg</h2><span class="count">${r.total.toLocaleString()} match${r.total === 1 ? '' : 'es'}${r.total > 40 ? ' · showing the best 40' : ''}${alt && r.results.length ? ' · searched for “' + esc(alt) + '”' : ''}</span></div>` +
        (res.length ? `<div class="grid">${res.map(m => card(book(m.id))).join('')}</div>` : `<div class="empty">No public-domain books found for “${esc(q)}”. Books still under copyright (most published after 1930) are not on Project Gutenberg.</div>`);
    } catch (e) { if (e.name !== 'AbortError') box.innerHTML = `<div class="empty">The online catalog could not be reached (${esc(e.message)}).</div>`; }
  }, 350);
}
function renderCats() {
  const counts = {}; BOOKS.forEach(b => { if (!b.online) counts[b.room] = (counts[b.room] || 0) + 1; });
  $('#cats').innerHTML = `<button class="chip" data-r="" aria-pressed="${!activeRoom}">All subjects</button>` + ROOMS.filter(r => counts[r.id]).map(r => `<button class="chip" data-r="${r.id}" aria-pressed="${activeRoom === r.id}"><i style="background:${r.color}"></i>${esc(r.short)} <span class="muted">${counts[r.id]}</span></button>`).join('');
}
$('#cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; activeRoom = b.dataset.r; renderCatalog(); };
function card(b, small) {
  const p = progressOf(b.id);
  return `<button class="bk" data-b="${b.id}"><div class="cov">${coverHTML(b)}</div>${p ? `<div class="prog"><i style="width:${Math.round(p.pct * 100)}%"></i></div>` : ''}<b>${esc(b.title)}</b><span>${esc(b.author)}${small || b.year == null ? '' : ' · ' + yearStr(b.year)}</span></button>`;
}
function matches(b, q) {
  if (!q) return true; const hay = (b.title + ' ' + b.author + ' ' + b.desc + ' ' + b.concepts.join(' ') + ' ' + room(b.room).name).toLowerCase();
  return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
}
function renderCatalog() {
  renderCats();
  const q = $('#q').value.trim(), sort = $('#sort').value;
  let list = BOOKS.filter(b => !b.online && (!activeRoom || b.room === activeRoom) && (!authorF || b.author === authorF) && matches(b, q));
  const order = ROOMS.map(r => r.id);
  list.sort(sort === 'title' ? (a, b) => a.title.localeCompare(b.title) : sort === 'year' ? (a, b) => a.year - b.year : (a, b) => order.indexOf(a.room) - order.indexOf(b.room));
  $('#grid').innerHTML = list.length ? list.map(b => card(b)).join('') : `<div class="empty">Nothing on our curated shelves matches${q ? ' — see the online catalog below' : ''}.</div>`;
  $('#count').textContent = `${list.length} of ${BOOKS.filter(b => !b.online).length} on our shelves`;
  onlineSearch(q);
  const rec = recent().slice(0, 10).map(h => book(h.bookId)).filter(Boolean);
  $('#contRow').innerHTML = rec.length ? `<div class="sec"><h2>Continue reading</h2></div><div class="shelf">${rec.map(b => card(b, true)).join('')}</div>` : '';
}
document.addEventListener('click', e => { const b = e.target.closest('.bk[data-b]'); if (b) openDetail(b.dataset.b); });

// ---------- detail ----------
function openDetail(id) {
  const b = book(id); if (!b) return; const r = room(b.room), p = progressOf(id), colls = Store.all('c_');
  $('#detailBody').innerHTML = `<button class="btn icon ghost x" data-a="close" aria-label="Close">✕</button>
    <div class="cov">${coverHTML(b)}</div>
    <div><h2>${esc(b.title)}</h2><div class="by">${esc(b.author)}${b.year != null ? ' · ' + yearStr(b.year) : ''}</div>
    <p>${esc(b.desc)}</p>
    <div class="tags">${b.online ? `<span class="tag">Online · Project Gutenberg</span>${b.lang ? `<span class="tag">${esc(b.lang)}</span>` : ''}` : `<span class="tag" style="border-color:${r.color}">${esc(r.name)}</span>`}${b.concepts.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>
    ${p ? `<div class="prog" style="margin-bottom:6px"><i style="width:${Math.round(p.pct * 100)}%"></i></div><div class="muted" style="font-size:13px;margin-bottom:12px">${Math.round(p.pct * 100)}% read · ${esc(p.chTitle || '')}</div>` : ''}
    <div class="acts">
      <button class="btn pri" data-a="read">${p ? 'Continue reading' : 'Start reading'}</button>
      <button class="btn" data-a="save">${isSaved(id) ? '✓ On your shelf' : 'Save to my shelf'}</button>
      ${b.online && !isSaved(id) ? '' : `<button class="btn" data-a="3d">Find in 3D</button>`}
      ${b.online ? '' : `<button class="btn" data-a="uni">In the Universe</button>`}
      <button class="btn" data-a="ask">Ask the Librarian</button>
    </div>
    <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <select id="dColl" aria-label="Add to collection"><option value="">Add to a collection…</option>${colls.map(c => `<option value="${esc(c.id)}">${esc(c.name)}${(c.books || []).includes(id) ? ' ✓' : ''}</option>`).join('')}<option value="__new">New collection…</option></select>
      <input type="text" id="dNew" class="hidden" placeholder="Collection name" maxlength="60"><button class="btn hidden" id="dNewOk">Create</button>
    </div>
    <p class="muted" style="font:13px var(--sans);margin-top:14px">Public domain · text from <a href="https://www.gutenberg.org/ebooks/${b.id}" style="color:var(--gold)">Project Gutenberg #${b.id}</a></p></div>`;
  $('#detail').classList.remove('hidden');
  $('#dColl').onchange = e => { const v = e.target.value; if (v === '__new') { $('#dNew').classList.remove('hidden'); $('#dNewOk').classList.remove('hidden'); $('#dNew').focus(); } else if (v) { toggleInColl(v, id); openDetail(id); } };
  $('#dNewOk').onclick = () => { const n = $('#dNew').value.trim(); if (!n) return; const cid = 'c_' + rid(); Store.set(cid, { type: 'collection', name: n, books: [id], at: Date.now() }); toast('Created “' + n + '”'); openDetail(id); };
  $('#detailBody').onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') return closeDetail();
    if (a === 'read') { closeDetail(); openReader(id, { origin: view }); }
    if (a === 'save') { toggleSave(id); openDetail(id); }
    if (a === '3d') { closeDetail(); show('library'); const go = () => worldReady ? (b.online ? World.travelTo('personal') : World.openBookById(id)) : setTimeout(go, 300); setTimeout(go, 200); }
    if (a === 'uni') { closeDetail(); show('universe'); Universe.focus('b:' + id); }
    if (a === 'ask') { closeDetail(); openChat({ bookId: id, prompt: `Tell me about ${b.title} and what I should look for as I read it.` }); }
  };
}
function closeDetail() { $('#detail').classList.add('hidden'); }
$('#detail').addEventListener('click', e => { if (e.target.id === 'detail') closeDetail(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#detail').classList.contains('hidden')) closeDetail(); else if (!$('#chat').classList.contains('hidden')) closeChat(); else if (!$('#reader').classList.contains('hidden')) closeReader(); } });

function toggleSave(id) { if (isSaved(id)) { Store.del('s_' + id); toast('Removed from your shelf'); } else { Store.set('s_' + id, { type: 'saved', bookId: id, at: Date.now() }); toast('Saved to your shelf — it now stands in the Personal Library'); } }
function toggleInColl(cid, id) { const c = Store.get(cid); if (!c) return; const books = (c.books || []).includes(id) ? c.books.filter(x => x !== id) : [...(c.books || []), id]; Store.set(cid, { ...c, books }); toast((books.includes(id) ? 'Added to “' : 'Removed from “') + c.name + '”'); }

// ---------- reader ----------
const cache = new Map();
let R = null, rsize = 20, saveT = null;
async function loadBook(id, onProg) {
  if (cache.has(id)) return cache.get(id);
  const b = book(id); const res = await fetch(b && !b.online ? 'books/' + id + '.json' : '/api/text/' + id);
  if (!res.ok) { let m = 'HTTP ' + res.status; try { m = (await res.json()).error || m; } catch (_) {} throw new Error(m); }
  let text;
  if (res.body && res.body.getReader) {
    const rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProg && onProg(got); }
    const all = new Uint8Array(got); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } text = new TextDecoder().decode(all);
  } else text = await res.text();
  const data = JSON.parse(text); cache.set(id, data); return data;
}
// Animate the cover while the book loads, then fly through the fold once WebGL is ready.
let flight;
function beginFlight(b, alreadyOpen) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = document.createElement('div');
  el.id = 'bookFlight';
  el.innerHTML = '<div class="flightVolume" aria-hidden="true"><div class="flightPage"></div>' +
    '<div class="flightLeaf"></div>'.repeat(5) + '<div class="flightCover">' + coverSVG(b) +
    '</div></div><div class="flightGlow"></div><button type="button">Пропустить ›</button>';
  document.body.append(el);
  const volume=el.firstElementChild, glow=volume.nextElementSibling;
  const animate=(node,frames,duration,delay=0,easing='ease-in-out') =>
    node.animate(frames,{duration,delay,easing,fill:'both'});
  const opening=alreadyOpen ? 0 : 1080;
  let release;
  const unfolded=new Promise(resolve=>{release=resolve;});
  const unfold=animate(volume,[{transform:'translateX(0) rotateX(14deg) rotateY(-17deg) scale(.8)'},
    {transform:'translateX(50%) rotateX(9deg)'}],opening);
  unfold.onfinish=release;
  animate(volume.lastElementChild,[{transform:'translateZ(7px) rotateY(0)'},{transform:'translateZ(0) rotateY(-179deg)'}],opening*.73,opening*.14);
  [...volume.querySelectorAll('.flightLeaf')].reverse().forEach((leaf,i)=>{
    animate(leaf,[{transform:'translateZ('+(5-i)+'px) rotateY(0)'},{transform:'translateZ(4px) rotateY(-174deg)'}],opening*.54,opening*(.29+i*.07));
  });
  const stop=(skip=true)=>{
    if (!el.isConnected) return;
    release(); el.remove(); flight=null;
    document.removeEventListener('keydown',key,true);
    if (skip && window.Room?.ready) Room.finishEntry();
  };
  function key(e) {
    if (['Escape','Enter',' '].includes(e.key)) { e.preventDefault(); stop(); }
    e.stopImmediatePropagation();
  }
  document.addEventListener('keydown',key,true);
  el.onclick=stop;
  const start=performance.now();
  return {stop, unfolded, print(ch,pi){
    const excerpt=ch.p.slice(pi,pi+18).join(' ').replace(/_/g,'').slice(0,2200);
    const right=volume.firstElementChild;
    right.textContent=excerpt;
    const left=document.createElement('span');
    left.textContent=b.title;
    right.nextElementSibling.append(left);
  }, enter(){
    if (!el.isConnected) return;
    const wait=Math.max(0,opening+150-(performance.now()-start));
    const dive=animate(volume,[{transform:'translateX(50%) rotateX(9deg)'},{transform:'translateX(50%) rotateX(0deg) translateZ(1000px)'}],710,wait,'cubic-bezier(.48,.01,.8,.4)');
    animate(glow,[{opacity:0,transform:'scale(.12)'},{opacity:1,transform:'scale(3.6)'}],570,wait+105,'ease-in');
    for(let i=0;i<44;i++){
      const ray=document.createElement('i'); ray.className='flightRay'; el.append(ray);
      const angle='rotate('+i*137.5+'deg) ';
      animate(ray,[{opacity:0,transform:angle+'translateY(1vmin) scaleY(.02)'},{opacity:.85,offset:.55},{opacity:0,transform:angle+'translateY(66vmax) scaleY(2)'}],490,wait+120+Math.random()*240,'ease-in');
    }
    dive.onfinish=()=>{
      if (!el.isConnected) return;
      window.Room?.enterStudy();
      animate(el,[{opacity:1},{opacity:0}],420).onfinish=()=>stop(false);
    };
  }};
}
async function openReader(id, opts = {}) {
  let b = book(id); if (!b) { try { b = registerBook(await api('/api/book/' + id)); } catch (_) { return toast('Book not found.'); } }
  if (worldReady) World.pause();
  flight?.stop();
  const immersive=window.RoomBook && opts.mode !== 'text' && (opts.mode === 'room' || Store.get('prefs')?.reader !== 'text') && opts.hit == null;
  const useFlight = immersive && opts.mode !== 'room';
  if (useFlight) flight=beginFlight(b,opts.origin==='3d' && !!World._W.openBook);
  $('#reader').classList.remove('hidden', 'tocopen'); $('#rTitle').textContent = b.title; $('#rSub').textContent = b.author + ' · ' + room(b.room).name;
  $('#text').innerHTML = `<h2>${esc(b.title)}</h2><p class="muted" style="text-align:center;text-indent:0" id="rLoad">Opening the book…</p>`;
  $('#toc').innerHTML = ''; $('#rside').classList.add('hidden');
  const request = { id, b, data: null, ch: 0, origin: opts.origin || view };
  R = request;
  Store.set('h_' + id, { type: 'history', bookId: id, at: Date.now() });
  let data;
  try { data = await loadBook(id, n => { const l = $('#rLoad'); if (l) l.textContent = `Opening the book… ${Math.round(n / 1024)} KB`; }); }
  catch (e) { if (R !== request) return; flight?.stop(); $('#text').innerHTML = `<h2>${esc(b.title)}</h2><p style="text-indent:0">This book could not be loaded (${esc(e.message)}). Check your connection and try again.</p>`; return; }
  if (R !== request) return;
  R.data = data;
  const p = progressOf(id);
  const ch = opts.chapter ?? (p ? p.ch : 0), pi = opts.pi ?? (opts.chapter != null ? 0 : p ? p.pi : 0), w = opts.w ?? (opts.chapter != null || opts.pi != null ? 0 : p ? p.w || 0 : 0);
  if (immersive) {
    const chapter=Math.min(ch,data.chapters.length-1);
    if (flight) {
      flight.print(data.chapters[chapter],pi);
      await flight.unfolded;
      if (R !== request) return;
    }
    openRoom(b,data,chapter,pi,w,!useFlight);
    return;
  }
  renderToc(); goChapter(Math.min(ch, data.chapters.length - 1), pi, opts.hit);
  updateChatCtx();
}
// ---------- reading room ----------
let roomSaveT = null;
function roomMarks(id) { return Store.all('b_').filter(m => m.bookId === id).map(m => ({ id: m.id, ch: m.ch, pi: m.pi, w: m.w || 0, label: m.label })); }
function openRoom(b, data, ch, pi, w, animate) {
  $('#reader').classList.add('hidden'); R.room = true; savePrefs({ reader: 'room' });
  const intro = flight;
  RoomBook.open({ animate, book: b, data, ch, pi, w, marks: roomMarks(b.id), settings: Store.get('room') || null, quality, cb: {
    location: loc => { R.ch = loc.ch; R.loc = loc; R.pct = loc.pct; clearTimeout(roomSaveT); roomSaveT = setTimeout(() => { const prev = progressOf(b.id); if (prev && prev.ch === loc.ch && prev.pi === loc.pi && (prev.w || 0) === loc.w) return; Store.set('p_' + b.id, { type: 'progress', bookId: b.id, ch: loc.ch, pi: loc.pi, w: loc.w, pct: loc.pct, chTitle: loc.chTitle, at: Date.now() }); }, 1200); updateChatCtx(); },
    mark: m => { const id = 'b_' + rid(); m.id = id; Store.set(id, { type: 'bookmark', bookId: b.id, ch: m.ch, pi: m.pi, w: m.w, label: m.label, at: Date.now() }); toast('Bookmarked'); },
    unmark: m => { if (m.id) Store.del(m.id); toast('Bookmark removed'); },
    settings: st => Store.set('room', { type: 'room', ...st }),
    notes: () => Store.all('n_').filter(n => n.bookId === b.id),
    rooms: () => Store.all('r_').map(r => ({ id: r.id, name: r.name, cfg: r.cfg || {} })),
    newRoomId: () => 'r_' + rid(),
    saveRoom: r => Store.set(r.id, { type: 'room-design', name: r.name, cfg: r.cfg, at: Date.now() }),
    deleteRoom: id => Store.del(id),
    addNote: n => { Store.set('n_' + rid(), { type: 'note', bookId: b.id, ch: n.ch, pi: n.pi, w: n.w, chTitle: n.chTitle, text: n.text, at: Date.now() }); },
    delNote: id => { Store.del(id); toast('Note deleted'); },
    ask: () => openChat({ bookId: b.id }),
    toast,
    textView: loc => { savePrefs({ reader: 'text' }); openReader(b.id, { origin: R ? R.origin : view, chapter: loc.ch, pi: loc.pi, mode: 'text' }); },
    close: () => { clearTimeout(roomSaveT); if (R && R.loc) { const loc = R.loc; Store.set('p_' + b.id, { type: 'progress', bookId: b.id, ch: loc.ch, pi: loc.pi, w: loc.w, pct: loc.pct, chTitle: loc.chTitle, at: Date.now() }); } afterReaderClose(); }
  } }).then(() => {
    if (intro) requestAnimationFrame(() => requestAnimationFrame(intro.enter));
  }).catch(err => { intro?.stop(); console.error(err); });
  updateChatCtx();
}
function afterReaderClose() {
  flight?.stop();
  if (!R) return; const o = R.origin; R = null; updateChatCtx();
  if (worldReady) World.closeBook();
  if (o === '3d' || view === 'library') { if (view !== 'library') show('library'); else if (worldReady) World.resume(); }
  else if (view === 'catalog') renderCatalog(); else if (view === 'mine') renderMine();
  setTimeout(() => UI && UI.ambience(), 400);
}
function renderToc() {
  if (!R || !R.data) return;
  const marks = Store.all('b_').filter(m => m.bookId === R.id).sort((a, b) => a.ch - b.ch || a.pi - b.pi);
  $('#toc').innerHTML = `<h4>Contents</h4>` + R.data.chapters.map((c, i) => `<button data-ch="${i}" aria-current="${i === R.ch}">${esc(c.t)}</button>`).join('') + (marks.length ? `<h4>Bookmarks</h4>` + marks.map(m => `<button class="bmk" data-ch="${m.ch}" data-pi="${m.pi}">❑ ${esc(m.label)}</button>`).join('') : '');
}
$('#toc').onclick = e => { const b = e.target.closest('button[data-ch]'); if (!b) return; goChapter(+b.dataset.ch, +(b.dataset.pi || 0)); $('#reader').classList.remove('tocopen'); };
function paraNode(text) {
  const p = document.createElement('p'); const parts = text.split(/_([^_]{1,300})_/);
  parts.forEach((t, i) => { if (!t) return; if (i % 2) { const em = document.createElement('em'); em.textContent = t; p.appendChild(em); } else p.appendChild(document.createTextNode(t)); });
  return p;
}
function goChapter(i, pi, hit) {
  if (!R || !R.data) return; const d = R.data; i = Math.max(0, Math.min(d.chapters.length - 1, i)); R.ch = i;
  const c = d.chapters[i], art = $('#text'); art.style.setProperty('--rsize', rsize + 'px');
  art.textContent = '';
  const h = document.createElement('h2'); h.textContent = c.t; art.appendChild(h);
  const frag = document.createDocumentFragment(); c.p.forEach(t => frag.appendChild(paraNode(t))); art.appendChild(frag);
  if (i === d.chapters.length - 1) {
    const end = document.createElement('div'); end.className = 'end';
    const more = d.total_chapters > d.chapters.length;
    end.innerHTML = more ? `This edition includes the first ${d.chapters.length} of ${d.total_chapters} sections (${d.words.toLocaleString()} of ${d.all_words.toLocaleString()} words). The full public-domain text is at <a href="https://www.gutenberg.org/ebooks/${R.id}" style="color:var(--gold)">Project Gutenberg</a>.` : `The end. Source: <a href="https://www.gutenberg.org/ebooks/${R.id}" style="color:var(--gold)">Project Gutenberg #${R.id}</a>, public domain.`;
    art.appendChild(end);
  }
  $$('#toc button[data-ch]:not(.bmk)').forEach(b => b.setAttribute('aria-current', +b.dataset.ch === i));
  const cur = $(`#toc button[data-ch="${i}"]:not(.bmk)`); if (cur) cur.scrollIntoView({ block: 'nearest' });
  const page = $('#page'); page.scrollTop = 0;
  requestAnimationFrame(() => {
    const ps = art.querySelectorAll('p'); const target = ps[pi || 0];
    if (pi && target) page.scrollTop = target.offsetTop - 30;
    if (hit != null && ps[hit]) { ps[hit].classList.add('hit'); page.scrollTop = ps[hit].offsetTop - 120; }
    onScroll();
  });
  $('#rCh').textContent = `${i + 1} / ${d.chapters.length}`;
  $('#rPrev').disabled = i === 0; $('#rNext').disabled = i === d.chapters.length - 1;
  updateChatCtx();
}
function topPara() { const page = $('#page'), ps = $('#text').querySelectorAll('p'); for (let k = 0; k < ps.length; k++) if (ps[k].offsetTop + ps[k].offsetHeight > page.scrollTop + 40) return k; return 0; }
function onScroll() {
  if (!R || !R.data) return; const page = $('#page'); const frac = page.scrollHeight > page.clientHeight ? page.scrollTop / (page.scrollHeight - page.clientHeight) : 1;
  const pct = Math.min(1, (R.ch + frac) / R.data.chapters.length);
  $('#rBar').style.width = (pct * 100).toFixed(1) + '%'; $('#rPct').textContent = Math.round(pct * 100) + '%';
  R.pct = pct; clearTimeout(saveT); saveT = setTimeout(saveProgress, 1500);
}
function saveProgress() { if (!R || !R.data) return; clearTimeout(saveT); const prev = progressOf(R.id); const pi = topPara(); if (prev && prev.ch === R.ch && prev.pi === pi) return; Store.set('p_' + R.id, { type: 'progress', bookId: R.id, ch: R.ch, pi, pct: Math.max(R.pct || 0, 0), chTitle: R.data.chapters[R.ch].t, at: Date.now() }); }
$('#page').addEventListener('scroll', onScroll, { passive: true });
$('#rPrev').onclick = () => { saveProgress(); goChapter(R.ch - 1, 0); };
$('#rNext').onclick = () => { saveProgress(); goChapter(R.ch + 1, 0); };
$('#rToc').onclick = () => { if (innerWidth <= 760) $('#reader').classList.toggle('tocopen'); else $('#reader').classList.toggle('notoc'); };
$('#rSmall').onclick = () => { rsize = Math.max(15, rsize - 1); $('#text').style.setProperty('--rsize', rsize + 'px'); savePrefs({ rsize }); };
$('#rBig').onclick = () => { rsize = Math.min(30, rsize + 1); $('#text').style.setProperty('--rsize', rsize + 'px'); savePrefs({ rsize }); };
$('#rBack').onclick = () => closeReader();
$('#rMark').onclick = () => {
  if (!R || !R.data) return; const pi = topPara(); const p = $('#text').querySelectorAll('p')[pi];
  const label = R.data.chapters[R.ch].t + ' — ' + (p ? p.textContent.slice(0, 60).trim() + '…' : '');
  Store.set('b_' + rid(), { type: 'bookmark', bookId: R.id, ch: R.ch, pi, label, at: Date.now() }); renderToc(); toast('Bookmarked');
};
$('#rNote').onclick = () => sidePanel('notes');
$('#rFind').onclick = () => sidePanel('find');
$('#rAsk').onclick = () => openChat({ bookId: R && R.id });
function closeReader() {
  if (R && R.room) return RoomBook.close();
  saveProgress(); $('#reader').classList.add('hidden'); $('#rside').classList.add('hidden');
  afterReaderClose();
}
$('#rRoom').onclick = () => { if (!R || !R.data) return; saveProgress(); const id = R.id, o = R.origin, pi = topPara(), ch = R.ch; $('#reader').classList.add('hidden'); R = null; openReader(id, { origin: o, chapter: ch, pi, mode: 'room' }); };
function sidePanel(kind) {
  const s = $('#rside'); if (!s.classList.contains('hidden') && s.dataset.k === kind) { s.classList.add('hidden'); return; }
  s.dataset.k = kind; s.classList.remove('hidden');
  if (kind === 'notes') {
    const notes = Store.all('n_').filter(n => n.bookId === R.id).sort((a, b) => b.at - a.at);
    s.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><h3>Notes</h3><button class="btn icon ghost" data-x aria-label="Close">✕</button></div>
      <p class="muted" style="font-size:13px;margin:0 0 8px">On: ${esc(R.data.chapters[R.ch].t)}</p>
      <textarea id="noteIn" placeholder="Write a note on this passage…" maxlength="4000"></textarea>
      <button class="btn pri" id="noteSave" style="margin:8px 0 16px">Save note</button>
      <div class="list">${notes.map(n => `<div class="item"><div class="tx"><small>${esc(n.chTitle)} · ${when(n.at)}</small><p>${esc(n.text)}</p></div><div style="display:flex;flex-direction:column;gap:4px"><button class="btn icon ghost" data-go="${n.ch}" data-pi="${n.pi}" aria-label="Go to passage">→</button><button class="btn icon ghost" data-del="${esc(n.id)}" aria-label="Delete note">✕</button></div></div>`).join('') || '<p class="muted">No notes yet for this book.</p>'}</div>`;
    $('#noteSave').onclick = () => { const t = $('#noteIn').value.trim(); if (!t) return; Store.set('n_' + rid(), { type: 'note', bookId: R.id, ch: R.ch, pi: topPara(), chTitle: R.data.chapters[R.ch].t, text: t, at: Date.now() }); toast('Note saved'); s.classList.add('hidden'); sidePanel('notes'); };
  } else {
    s.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><h3>Search this book</h3><button class="btn icon ghost" data-x aria-label="Close">✕</button></div><input type="search" id="findIn" placeholder="A word or phrase" style="width:100%"><div class="hitlist" id="hits" style="margin-top:10px"></div>`;
    const inp = $('#findIn'); inp.focus(); let ft;
    inp.oninput = () => { clearTimeout(ft); ft = setTimeout(() => {
      const q = inp.value.trim().toLowerCase(), out = $('#hits'); out.textContent = ''; if (q.length < 2) return;
      let n = 0;
      R.data.chapters.forEach((c, ci) => c.p.forEach((t, pi) => { if (n >= 80) return; const k = t.toLowerCase().indexOf(q); if (k < 0) return; n++;
        const b = document.createElement('button'); b.dataset.go = ci; b.dataset.pi = pi; b.dataset.hit = '1';
        const sm = document.createElement('small'); sm.textContent = c.t; b.appendChild(sm);
        const a = Math.max(0, k - 60); b.appendChild(document.createTextNode((a ? '…' : '') + t.slice(a, k))); const m = document.createElement('mark'); m.textContent = t.slice(k, k + q.length); b.appendChild(m); b.appendChild(document.createTextNode(t.slice(k + q.length, k + q.length + 80) + '…'));
        out.appendChild(b); }));
      if (!n) out.innerHTML = '<p class="muted">No matches in this edition.</p>'; else if (n >= 80) out.insertAdjacentHTML('afterbegin', '<p class="muted" style="font-size:13px">Showing the first 80 matches.</p>');
    }, 200); };
  }
  s.onclick = e => {
    if (e.target.closest('[data-x]')) return s.classList.add('hidden');
    const g = e.target.closest('[data-go]'); if (g) { const hit = g.dataset.hit ? +g.dataset.pi : null; goChapter(+g.dataset.go, hit == null ? +g.dataset.pi : 0, hit); if (innerWidth < 760) s.classList.add('hidden'); }
    const d = e.target.closest('[data-del]'); if (d) { Store.del(d.dataset.del); s.classList.add('hidden'); sidePanel('notes'); }
  };
}
addEventListener('pagehide', saveProgress);

// ---------- my library ----------
let mtab = 'saved';
$('#mtabs').onclick = e => { const b = e.target.closest('button'); if (b) { mtab = b.dataset.t; renderMine(); } };
function renderMine() {
  $$('#mtabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === mtab));
  const saved = Store.all('s_').sort((a, b) => b.at - a.at), colls = Store.all('c_').sort((a, b) => b.at - a.at), hist = recent(), marks = Store.all('b_').sort((a, b) => b.at - a.at), notes = Store.all('n_').sort((a, b) => b.at - a.at);
  const prog = Store.all('p_'); const finished = prog.filter(p => p.pct > .97).length;
  const words = prog.reduce((s, p) => { const c = cache.get(p.bookId); return s + (c ? c.words * p.pct : 0); }, 0);
  $('#stats').innerHTML = [[saved.length, 'books on your shelf'], [hist.length, 'books opened'], [finished, 'finished'], [marks.length, 'bookmarks'], [notes.length, 'notes']].map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('');
  $('#storeNote').innerHTML = Store.mode === 'db' ? '' : Store.mode === 'pending' ? `<div class="notice">Connecting to your account…</div>` : `<div class="notice">You are browsing as a guest, so nothing is saved yet. <button class="btn pri" style="margin-left:8px" onclick="document.getElementById('authBtn').click()">Sign in</button></div>`;
  $('#mineSub').textContent = Store.mode === 'db' ? `Saved to ${Store.name ? Store.name + '’s' : 'your'} account. Only you can see it.` : 'Your shelf, your notes, your reading life.';
  const body = $('#mbody'); const bookRow = (id, extra, act) => { const b = book(id); if (!b) return ''; return `<div class="item"><div style="width:52px;flex:none" class="cov">${coverHTML(b)}</div><div class="tx"><b>${esc(b.title)}</b> <span class="muted">· ${esc(b.author)}</span>${extra || ''}</div>${act || ''}<button class="btn" data-open="${b.id}">Read</button></div>`; };
  if (mtab === 'saved') body.innerHTML = saved.length ? `<div class="grid">${saved.map(s => book(s.bookId) && card(book(s.bookId))).join('')}</div>` : `<div class="empty">Your shelf is empty. Open any book and choose “Save to my shelf” — it will also appear in the Personal Library in 3D.</div>`;
  if (mtab === 'history') body.innerHTML = hist.length ? `<div class="list">${hist.map(h => { const p = progressOf(h.bookId); return bookRow(h.bookId, `<div class="muted" style="font-size:13px;margin-top:4px">Opened ${when(h.at)}${p ? ' · ' + Math.round(p.pct * 100) + '% · ' + esc(p.chTitle || '') : ''}</div>${p ? `<div class="prog" style="margin-top:6px"><i style="width:${Math.round(p.pct * 100)}%"></i></div>` : ''}`); }).join('')}</div>` : `<div class="empty">Books you open will be listed here.</div>`;
  if (mtab === 'bookmarks') body.innerHTML = marks.length ? `<div class="list">${marks.map(m => { const b = book(m.bookId); return b ? `<div class="item"><div class="tx"><b>${esc(b.title)}</b><p>${esc(m.label)}</p><small>${when(m.at)}</small></div><button class="btn" data-goto="${m.bookId}" data-ch="${m.ch}" data-pi="${m.pi}">Open</button><button class="btn icon ghost" data-del="${esc(m.id)}" aria-label="Delete bookmark">✕</button></div>` : ''; }).join('')}</div>` : `<div class="empty">Use the ❑ button while reading to mark a place.</div>`;
  if (mtab === 'notes') body.innerHTML = notes.length ? `<div class="list">${notes.map(n => { const b = book(n.bookId); return b ? `<div class="item"><div class="tx"><small>${esc(b.title)} · ${esc(n.chTitle)} · ${when(n.at)}</small><p>${esc(n.text)}</p></div><button class="btn" data-goto="${n.bookId}" data-ch="${n.ch}" data-pi="${n.pi}">Open</button><button class="btn icon ghost" data-del="${esc(n.id)}" aria-label="Delete note">✕</button></div>` : ''; }).join('')}</div>` : `<div class="empty">Use the ✎ button while reading to write notes on a passage.</div>`;
  if (mtab === 'words') {
    const vs = Store.all('v_').sort((a, b) => b.at - a.at);
    body.innerHTML = vs.length ? `<div class="list">${vs.map(v => { const b = book(v.bookId); return `<div class="item"><div class="tx"><b style="font:600 18px var(--serif)">${esc(v.word)}</b> ${v.phonetic ? `<span class="muted" style="font-size:13px">${esc(v.phonetic)}</span>` : ''}<p style="margin:2px 0">${esc(v.translation)}${v.alternatives && v.alternatives.length ? ` <span class="muted">· ${v.alternatives.map(esc).join(' · ')}</span>` : ''}</p>${v.ctx ? `<small style="font-style:italic">“${esc(v.ctx.slice(0, 160))}”</small><br>` : ''}<small>${b ? esc(b.title) + ' · ' : ''}${when(v.at)}</small></div><button class="btn ghost" data-del="${esc(v.id)}">Remove</button></div>`; }).join('')}</div>`
      : `<div class="empty">No saved words yet. While reading, press and hold any word (or double-click it in the text view) and tap “Save word”.</div>`;
  }
  if (mtab === 'collections') {
    body.innerHTML = `<form id="newColl" style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap"><input type="text" id="ncName" placeholder="New collection name, e.g. Summer reading" maxlength="60" style="flex:1 1 220px"><button class="btn pri">Create collection</button></form>` +
      (colls.length ? colls.map(c => `<section class="coll"><header><h3>${esc(c.name)}</h3><div style="display:flex;gap:6px"><button class="btn ghost" data-ren="${esc(c.id)}">Rename</button><button class="btn ghost" data-delc="${esc(c.id)}">Delete</button></div></header>${(c.books || []).length ? `<div class="shelf">${c.books.map(id => book(id) ? `<div style="flex:0 0 130px;position:relative">${card(book(id), true)}<button class="btn icon ghost" style="position:absolute;top:4px;right:4px;background:var(--panel)" data-rm="${esc(c.id)}" data-b2="${id}" aria-label="Remove from collection">✕</button></div>` : '').join('')}</div>` : `<p class="muted">Empty. Add books from any book’s detail card.</p>`}</section>`).join('') : `<div class="empty">Group books into collections — a course, a theme, a reading list.</div>`);
    $('#newColl').onsubmit = e => { e.preventDefault(); const n = $('#ncName').value.trim(); if (!n) return; Store.set('c_' + rid(), { type: 'collection', name: n, books: [], at: Date.now() }); toast('Created “' + n + '”'); };
  }
}
$('#mbody').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.open) openReader(t.dataset.open, { origin: 'mine' });
  if (t.dataset.goto) openReader(t.dataset.goto, { origin: 'mine', chapter: +t.dataset.ch, pi: +t.dataset.pi });
  if (t.dataset.del) Store.del(t.dataset.del);
  if (t.dataset.delc) { const c = Store.get(t.dataset.delc); if (t.dataset.confirm) Store.del(t.dataset.delc); else { t.dataset.confirm = 1; t.textContent = 'Delete “' + c.name + '”?'; t.classList.add('pri'); setTimeout(() => { if (t.isConnected) { delete t.dataset.confirm; t.textContent = 'Delete'; t.classList.remove('pri'); } }, 3500); } }
  if (t.dataset.rm) { e.stopPropagation(); toggleInColl(t.dataset.rm, t.dataset.b2); }
  if (t.dataset.ren) { const c = Store.get(t.dataset.ren); const h = t.closest('.coll').querySelector('h3'); const inp = document.createElement('input'); inp.type = 'text'; inp.value = c.name; inp.maxLength = 60; h.replaceWith(inp); inp.focus(); const done = () => { const v = inp.value.trim(); if (v && v !== c.name) Store.set(t.dataset.ren, { ...c, name: v }); else renderMine(); }; inp.onblur = done; inp.onkeydown = k => { if (k.key === 'Enter') inp.blur(); }; }
}, true);


// ---------- music & sounds panel ----------
document.addEventListener('click', e => { const b = e.target.closest('[data-sound-open]'); if (!b || !window.Sound) return; e.preventDefault(); e.stopPropagation(); UI && UI.closeSheets(); Sound.open(); }, true);

// ---------- dictionary: saved words and lookups in the plain-text reader ----------
const vocabId = w => { let h = 2166136261; for (const c of w.toLowerCase()) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return 'v_' + h.toString(36); };
if (window.Dict) {
  Dict.isSaved = w => !!Store.get(vocabId(w));
  Dict.onSave = e => { Store.set(vocabId(e.word), { type: 'vocab', word: e.word, form: e.form, translation: e.translation || '', alternatives: e.alternatives || [], to: e.to, phonetic: e.phonetic || '', ctx: e.ctx || '', bookId: e.bookId || '', at: Date.now() }); toast('Saved to My Library → Words'); };
  Dict.onRemove = w => { Store.del(vocabId(w)); toast('Removed from your words'); };
  const txt = $('#text');
  txt.addEventListener('dblclick', e => { if (e.target.closest('h2,button')) return; Dict.at(e.clientX, e.clientY, { from: (R && R.b && R.b.lang) || 'en', bookId: R && R.id }); });
  Dict.holdToLookup(txt, (x, y) => Dict.at(x, y, { from: (R && R.b && R.b.lang) || 'en', bookId: R && R.id }));
}

// ---------- universe ----------
Universe.init($('#uv'), { select: n => uPanel(n) });

$('#uregions').innerHTML = ROOMS.filter(r => !['hall', 'personal'].includes(r.id)).map(r => `<button class="chip" data-n="r:${r.id}"><i style="background:${r.color}"></i>${esc(r.short)}</button>`).join('');
$('#uregions').onclick = e => { const b = e.target.closest('button'); if (b) Universe.focus(b.dataset.n); };
const uq = $('#uq'), results = $('#uresults');
function clearSearch() { results.classList.add('hidden'); }
function chooseResult(id) { clearSearch(); uq.value=''; uq.blur(); Universe.focus(id); }
uq.oninput = () => {
  const matches = Universe.search(uq.value);
  results.innerHTML = matches.map(n => '<button data-n="'+esc(n.id)+'"><span>'+esc(n.label)+'</span><small>'+n.type+'</small></button>').join('') || '<p>No matches</p>';
  results.classList.toggle('hidden', !uq.value.trim());
};
uq.onfocus = uq.oninput;
results.onclick = e => { const b=e.target.closest('button'); if(b) chooseResult(b.dataset.n); };
$('#ufind').onkeydown = e => {
  if (e.key==='Escape') { clearSearch(); uq.blur(); }
  if (e.key==='Enter' && e.target===uq) {
    const n=Universe.search(uq.value)[0]; if(n) chooseResult(n.id); else toast('No matches');
  }
  if (e.key==='ArrowDown'||e.key==='ArrowUp') {
    e.preventDefault();
    const next=e.target===uq?results.firstElementChild:e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling;
    (next||uq).focus();
  }
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#ufind')) clearSearch()});
$('#ulayer').onchange=e=>Universe.layer(e.target.value);
$('#uzIn').onclick = () => Universe.zoom(1.4); $('#uzOut').onclick = () => Universe.zoom(1 / 1.4); $('#uzReset').onclick = () => Universe.reset();
function uPanel(n) {
  const p = $('#upanel'); p.scrollTop=0; if (!n) return p.classList.add('hidden');
  p.classList.remove('hidden');
  const nb = [...n.nb]; const li = arr => `<ul>${arr.map(x => `<li><button data-n="${esc(x.id)}">${x.type === 'book' ? '▪' : x.type === 'author' ? '◆' : x.type === 'room' ? '●' : '·'} ${esc(x.label)}</button></li>`).join('')}</ul>`;
  let h = `<button data-back class="uback">← Back</button><div style="display:flex;justify-content:space-between;gap:8px"><h3>${esc(n.label)}</h3><button class="btn icon ghost" data-close aria-label="Close" style="color:#e9cf93;border-color:rgba(212,168,87,.3)">✕</button></div>`;
  if (n.type === 'book') { const b = n.book; h += `<div class="k">${esc(b.author)}${b.year != null ? ' · ' + yearStr(b.year) : ''} · ${esc(room(b.room).name)}</div><p>${esc(b.desc)}</p><div class="acts"><button class="btn pri" data-read="${b.id}">Read</button><button class="btn" data-det="${b.id}" style="background:transparent;color:#efe6d4">Details</button></div><div class="k" style="margin-top:14px">Author and subject</div>${li(nb.filter(x => x.type !== 'concept'))}<div class="k">Ideas in this book</div>${li(nb.filter(x => x.type === 'concept'))}`;
    const rel = new Map(); nb.filter(x => x.type === 'concept').forEach(c => c.nb.forEach(o => { if (o.type === 'book' && o !== n) rel.set(o, (rel.get(o) || 0) + 1); }));
    const top = [...rel.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(e => e[0]); if (top.length) h += `<div class="k">Connected books</div>${li(top)}`; }
  else if (n.type === 'room') h += `<div class="k">Subject region · ${nb.length} books</div><p>${esc(n.room.blurb)}</p>${li(nb)}<button class="btn" data-walk="${n.room.id}" style="background:transparent;color:#efe6d4">Walk to this wing in 3D</button>`;
  else if (n.type === 'author') h += `<div class="k">Author</div>${li(nb)}`;
  else { const rooms = new Set(nb.map(b => b.book && room(b.book.room).short)); h += `<div class="k">Concept · appears in ${nb.length} book${nb.length > 1 ? 's' : ''} across ${rooms.size} subject${rooms.size > 1 ? 's' : ''}</div>${li(nb)}<button class="btn" data-askc="${esc(n.label)}" style="background:transparent;color:#efe6d4">Ask the Librarian about “${esc(n.label)}”</button>`; }
  p.innerHTML = h;
}
$('#upanel').onclick = e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.close != null) return Universe.reset();
  if (t.dataset.back != null) return Universe.back();
  if (t.dataset.n) Universe.focus(t.dataset.n);
  if (t.dataset.read) openReader(t.dataset.read, { origin: 'universe' });
  if (t.dataset.det) openDetail(t.dataset.det);
  if (t.dataset.walk) { show('library'); const go = () => worldReady ? World.travelTo(t.dataset.walk) : setTimeout(go, 300); setTimeout(go, 100); }
  if (t.dataset.askc) openChat({ prompt: `Explain the idea of “${t.dataset.askc}” and how the books in this library connect through it.` });
};

// ---------- librarian ----------
const Chat = { msgs: [], sample: undefined, busy: false, ctrl: null };
async function getSample() { return Store.ai && Store.user ? true : null; }
function setMode() { const m = $('#mode'); const on = Store.ai && !Chat.demoForced; m.textContent = on ? (Store.user ? 'AI · Claude' : 'AI · sign in') : 'Demo mode'; m.classList.toggle('on', on && !!Store.user); m.title = on ? 'Answers come from Claude through the Anthropic API.' : 'No AI key is configured on this server, so a built-in, rule-based librarian answers.'; }
function updateChatCtx() { const c = $('#ctx'); c.textContent = R && R.data ? `Reading: ${R.b.title} — ${R.data.chapters[R.ch || 0].t}` : 'Ask about any book in the catalog, an idea, or how subjects connect.'; }
function openChat(o = {}) {
  $('#chat').classList.remove('hidden'); updateChatCtx(); getSample();
  if (!Chat.msgs.length && !$('#msgs').children.length) greet();
  if (o.prompt) send(o.prompt);
  else $('#cin').focus();
}
function closeChat() { $('#chat').classList.add('hidden'); }
$('#navChat').onclick = () => $('#chat').classList.contains('hidden') ? openChat() : closeChat();
$('#chatX').onclick = closeChat;
function greet() {
  const d = addMsg('a', 'Welcome to the Infinite Library. I can recommend books from our shelves, explain hard ideas, summarise chapters, answer questions about what you are reading, and trace connections between subjects.');
  const s = document.createElement('div'); s.className = 'sugg';
  ['I like strange ideas about space and dimensions', 'Summarise the chapter I am reading', 'How are logic and computing connected here?', 'What should I read after Frankenstein?'].forEach(t => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => send(t); s.appendChild(b); });
  d.appendChild(s);
}
function addMsg(who, text) {
  const d = document.createElement('div'); d.className = 'msg ' + who; fillMsg(d, text); $('#msgs').appendChild(d); $('#msgs').scrollTop = 1e9; return d;
}
function fillMsg(d, text) {
  d.textContent = '';
  String(text).split(/\[\[(\w+)\]\]/).forEach((t, i) => {
    if (i % 2) { const b = book(t); if (!b) { d.appendChild(document.createTextNode('#' + t)); return; } if (b) { const x = document.createElement('button'); x.className = 'bref'; x.textContent = b.title; x.onclick = () => openDetail(b.id); d.appendChild(x); } }
    else d.appendChild(document.createTextNode(t.replace(/\*\*(.+?)\*\*/g, '$1')));
  });
}
$('#cform').onsubmit = e => { e.preventDefault(); const v = $('#cin').value.trim(); if (v) { $('#cin').value = ''; send(v); } };
$('#cin').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#cform').requestSubmit(); } };

function catalogBrief() { return BOOKS.map(b => `[[${b.id}]] ${b.title} — ${b.author} (${yearStr(b.year)}; ${room(b.room).name}). ${b.desc} Ideas: ${b.concepts.join(', ')}.`).join('\n'); }
function context() {
  if (!R || !R.data) return 'The reader is not currently reading a book.';
  const c = R.data.chapters[R.ch]; const pi = R.room && R.loc ? R.loc.pi : topPara(); const excerpt = c.p.slice(Math.max(0, pi - 2), pi + 6).join('\n\n').slice(0, 3500);
  return `The reader currently has [[${R.id}]] ${R.b.title} open at section ${R.ch + 1} of ${R.data.chapters.length}, titled "${c.t}". Visible passage:\n"""${excerpt}"""`;
}
const TOOLS = [
  { name: 'search_catalog', description: 'Search the library catalog by words in title, author, description or ideas. Returns matching books with ids.', inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    execute: ({ query }) => { const r = BOOKS.filter(b => matches(b, query)); return (r.length ? r : BOOKS.filter(b => query.toLowerCase().split(/\s+/).some(w => w.length > 3 && (b.title + b.desc + b.concepts.join(' ')).toLowerCase().includes(w)))).slice(0, 8).map(b => ({ id: b.id, title: b.title, author: b.author, subject: room(b.room).name, ideas: b.concepts })); } },
  { name: 'list_sections', description: 'List the section (chapter) titles of a book in this library.', inputSchema: { type: 'object', properties: { bookId: { type: 'string' } }, required: ['bookId'] },
    execute: async ({ bookId }) => { const d = await loadBook(bookId); return { title: book(bookId).title, sections: d.chapters.map((c, i) => ({ index: i, title: c.t, words: c.p.join(' ').split(/\s+/).length })), note: d.total_chapters > d.chapters.length ? 'Edition holds the first part of the book only.' : '' }; } },
  { name: 'read_section', description: 'Read the text of one section of a public-domain book in this library, 2500 words at a time. part=0 is the start.', inputSchema: { type: 'object', properties: { bookId: { type: 'string' }, index: { type: 'integer' }, part: { type: 'integer' } }, required: ['bookId', 'index'] },
    execute: async ({ bookId, index, part }) => { const d = await loadBook(bookId); const c = d.chapters[index]; if (!c) throw new Error('No such section'); const words = c.p.join('\n\n').split(/ +/); const k = (part || 0) * 2500; return { title: c.t, part: part || 0, more: words.length > k + 2500, text: words.slice(k, k + 2500).join(' ') }; } },
  { name: 'open_book', description: 'Open a book in the reader for the person, optionally at a section index. Use when they ask to open or read something.', inputSchema: { type: 'object', properties: { bookId: { type: 'string' }, index: { type: 'integer' } }, required: ['bookId'] },
    execute: ({ bookId, index }) => { if (!book(bookId)) throw new Error('Unknown book'); setTimeout(() => openReader(bookId, { chapter: index ?? undefined, origin: view }), 50); return 'opened'; } }
];
async function send(text) {
  if (Chat.busy) return;
  addMsg('u', text); Chat.msgs.push({ role: 'user', content: text });
  const out = addMsg('a', '…'); Chat.busy = true; $('#csend').disabled = true;
  try {
    if (!Store.ai || Chat.demoForced) { const r = await demoAnswer(text); fillMsg(out, r); Chat.msgs.push({ role: 'assistant', content: r }); return; }
    if (!Store.user) { const r = await demoAnswer(text); fillMsg(out, 'Sign in to talk with the AI librarian. Meanwhile, the demo librarian answers:\n\n' + r); return; }
    let t = 0; const tick = setInterval(() => fillMsg(out, 'Searching the stacks' + '.'.repeat(1 + (t++ % 3))), 500);
    let res; try { res = await api('/api/librarian', { method: 'POST', body: JSON.stringify({ messages: Chat.msgs.slice(-12), context: context() }) }); } finally { clearInterval(tick); }
    (res.text.match(/\[\[(\d+)\]\]/g) || []).forEach(m => { const id = m.slice(2, -2); if (!book(id)) api('/api/book/' + id).then(x => { registerBook(x); fillMsg(out, res.text); }).catch(() => {}); });
    fillMsg(out, res.text || '(no answer)'); Chat.msgs.push({ role: 'assistant', content: res.text || '' });
    (res.actions || []).forEach(a => { if (a.type === 'open') openReader(a.bookId, { chapter: a.index ?? undefined, origin: view }); });
  } catch (e) {
    if (e.body && e.body.demo) { Store.ai = false; setMode(); const r = await demoAnswer(text); fillMsg(out, r); }
    else if (e.status === 401) { Store.user = null; fillMsg(out, 'Please sign in to use the AI librarian.'); }
    else fillMsg(out, 'Something went wrong while answering: ' + e.message + '. You can try again.');
  } finally { Chat.busy = false; $('#csend').disabled = false; $('#msgs').scrollTop = 1e9; }
}

// demo librarian: rule-based, works offline, clearly labelled
const STOP = new Set('the a an of and or to in on for with about is are was be i me my you your what which who how why can could would should do does it this that these those some any book books read reading like love want more something tell explain please next after into from by as at its their our we us than then so'.split(' '));
function terms(t) { return t.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)); }
function score(b, ws) { const hay = (b.title + ' ' + b.author + ' ' + b.desc + ' ' + b.concepts.join(' ') + ' ' + room(b.room).name).toLowerCase(); return ws.reduce((s, w) => s + (hay.includes(w) ? (b.concepts.some(c => c.includes(w)) ? 3 : 1) : hay.includes(w.slice(0, -1)) && w.length > 4 ? .5 : 0), 0); }
function summarize(paras, n) {
  const text = paras.join(' '); const sents = text.match(/[^.!?]+[.!?]+["’”]?/g) || [text];
  const freq = {}; terms(text).forEach(w => freq[w] = (freq[w] || 0) + 1);
  const sc = sents.map((s, i) => [i, terms(s).reduce((a, w) => a + (freq[w] || 0), 0) / Math.sqrt(terms(s).length + 1), s.trim()]).filter(x => x[2].length > 40 && x[2].length < 400);
  return sc.sort((a, b) => b[1] - a[1]).slice(0, n).sort((a, b) => a[0] - b[0]).map(x => x[2]);
}
async function demoAnswer(q) {
  const ql = q.toLowerCase(), ws = terms(q);
  const named = BOOKS.filter(b => ql.includes(b.title.toLowerCase().split(/[:,]/)[0].replace(/^the /, '')) || ql.includes(b.author.toLowerCase().split(' ').pop()));
  const tag = '(Demo mode — a built-in librarian, not AI.)\n\n';
  if (/summar|recap|what happens|gist/.test(ql)) {
    const target = named[0] || (R && R.b);
    if (!target) return tag + 'Open a book first, or name one — for example “summarise Flatland” — and I will pick out the key sentences of its current section.';
    const d = await loadBook(target.id); const p = progressOf(target.id); const ch = R && R.id === target.id ? R.ch : (p ? p.ch : 0); const c = d.chapters[ch];
    return tag + `Key sentences from “${c.t}” in [[${target.id}]], chosen by word frequency:\n\n` + summarize(c.p, 4).map(s => '— ' + s).join('\n\n');
  }
  if (/connect|link|relat|between|common/.test(ql)) {
    const rs = ROOMS.filter(r => ql.includes(r.short.toLowerCase()) || ql.includes(r.id));
    let set = named.length > 1 ? named : rs.length ? BOOKS.filter(b => rs.some(r => r.id === b.room)) : named.length ? named : null;
    if (!set) set = BOOKS.filter(b => score(b, ws) > 0);
    const cnt = {}; set.forEach(b => b.concepts.forEach(c => (cnt[c] = cnt[c] || new Set()).add(b)));
    const shared = Object.entries(cnt).filter(([, s]) => s.size > 1).sort((a, b) => b[1].size - a[1].size).slice(0, 4);
    if (!shared.length) return tag + 'I could not find shared ideas between those. Try the Universe view, which draws every connection between subjects, authors and concepts.';
    return tag + 'Threads that run between them:\n\n' + shared.map(([c, s]) => `“${c}” links ${[...s].slice(0, 4).map(b => `[[${b.id}]]`).join(', ')}.`).join('\n\n') + '\n\nOpen the Universe tab to see these links drawn as a map.';
  }
  if (/explain|what is|what are|meaning of|define/.test(ql) && R && R.data) {
    const key = ws.filter(w => !['explain', 'mean', 'meaning', 'define'].includes(w))[0];
    if (key) { const hits = []; R.data.chapters.forEach((c, ci) => c.p.forEach(p => { if (hits.length < 3 && p.toLowerCase().includes(key)) hits.push([c.t, p.slice(0, 320)]); }));
      if (hits.length) return tag + `I cannot explain ideas in my own words without the AI, but here is where ${R.b.title} discusses “${key}”:\n\n` + hits.map(([t, p]) => `${t}: “${p}…”`).join('\n\n'); }
  }
  let base = named.length ? named[0] : null;
  const pool = BOOKS.filter(b => !base || b.id !== base.id).map(b => [b, base ? b.concepts.filter(c => base.concepts.includes(c)).length * 3 + (b.room === base.room ? 1 : 0) : score(b, ws)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (!pool.length) return tag + 'I could not match that to our shelves. Try naming a subject (science, history, logic…), an idea (evolution, justice, dimensions…) or a book you liked.';
  return tag + (base ? `If you liked [[${base.id}]], try:` : 'From our shelves:') + '\n\n' + pool.map(([b]) => `[[${b.id}]] by ${b.author} — ${b.desc}`).join('\n\n');
}

// ---------- accounts ----------
let regMode = false;
function authUI() {
  $('#aSwitch').classList.toggle('hidden', !Store.registration);
  $('#pauseNotice').hidden = !!Store.registration;
  $('#agreeLine').classList.toggle('hidden', !regMode);
  $('#transferLine').classList.toggle('hidden', !regMode);
  $('#transfer').required = regMode;
  $('#transfer').checked = false;
  $('#agree').required = regMode;
  $('#agree').checked = false;
  $('#importLine').classList.toggle('hidden', !Store.guestKeys.size);
  $('#importGuest').checked = false;
  $('#aName').classList.toggle('hidden', !regMode);
  $('#aPass').autocomplete = regMode ? 'new-password' : 'current-password';
  ILPrivacy.authLabels(regMode);
  $('#aErr').textContent = '';
}
$('#authBtn').onclick = async () => {
  if (Store.user) {
    try {
      await Promise.all(Store.chains.values());
      await api('/api/logout', { method: 'POST', body: '{}' });
      resetAccount(true);
    } catch { toast('Could not sign out. Check your connection and retry.'); }
    return;
  }
  $('#authForm').reset();
  regMode = false; authUI(); $('#auth').classList.remove('hidden'); $('#aEmail').focus();
};
$('#authX').onclick = () => $('#auth').classList.add('hidden');
$('#auth').addEventListener('click', e => { if (e.target.id === 'auth') $('#auth').classList.add('hidden'); });
$('#aSwitch').onclick = () => { regMode = !regMode; authUI(); };
$('#authForm').onsubmit = async e => {
  e.preventDefault(); $('#aErr').textContent = ''; $('#aGo').disabled = true;
  try {
    if (Store.guestKeys.size && !$('#importGuest').checked && !confirm('Continue without importing? This tab’s guest changes will be discarded.')) return;
    const r = await api(regMode ? '/api/register' : '/api/login', { method: 'POST', body: JSON.stringify({ email: $('#aEmail').value, password: $('#aPass').value, name: $('#aName').value, ...(regMode ? { adult: $('#agree').checked, transfer: $('#transfer').checked, policy: '2026-12-15.2' } : {}) }) });
    if (regMode) {
      try { sessionStorage.setItem('il_show_notice', '1'); } catch {}
    }
    sessionTag = r.tag;
    accounts?.postMessage('changed');
    if (!$('#importGuest').checked) return resetAccount();
    Store.user = r.user; $('#auth').classList.add('hidden'); $('#authForm').reset();
    prefsApplied = false;
    await Store.loadDocs(true);
    ILPrivacy.registrationNotice();
    toast('Signed in as ' + r.user.name);
  } catch (err) { $('#aErr').textContent = err.message; } finally { $('#aGo').disabled = false; }
};

$('#exportAccount').onclick = async () => {
  try {
    await Promise.all(Store.chains.values());
    const profile = await api('/api/account');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(profile, null, 2)], {type:'application/json'}));
    a.download = 'infinite-library.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } catch (e) { $('#accountError').textContent = e.message; }
};
$('#removeAccount').onsubmit = async event => {
  event.preventDefault();
  $('#deleteAccount').disabled = true;
  try {
    await api('/api/account', { method: 'DELETE', body: JSON.stringify({password: $('#confirmPassword').value}) });
    resetAccount(true);
  } catch (e) { $('#accountError').textContent = e.message; }
  finally { $('#confirmPassword').value = ''; $('#deleteAccount').disabled = false; }
};

// ---------- boot ----------
Store.on(() => {
  applyPrefs();
  $('#accountTools').hidden = !Store.user;
  $('#authBtn').disabled = Store.mode === 'pending';
  const a = $('#acct');
  a.innerHTML = Store.mode === 'db' ? `<b>${esc(Store.name || 'Your account')}</b> · library saved` : Store.mode === 'pending' ? 'Connecting…' : Store.mode === 'offline' ? 'Offline · not saving' : 'Guest · sign in to save';
  $('#authBtn').textContent = Store.user ? 'Sign out' : 'Sign in'; setMode();
  $('#menuWho').innerHTML = a.innerHTML; $('#menuAuth').textContent = $('#authBtn').textContent;
  if (worldReady) World.setPersonal(Store.all('s_').sort((x, y) => y.at - x.at).map(s => s.bookId));
  if (view === 'mine') renderMine();
  if (view === 'catalog' && !document.activeElement.matches('input,select')) renderCatalog();
  if (R && R.data) renderToc();
  if (window.RoomBook && RoomBook.state.open) RoomBook.refreshNotes();
});
// iOS Safari: block pinch / double-tap page zoom (it breaks the 3D controls and the reading room).
['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
// CSS touch-action removes double-tap zoom without discarding quick taps on different buttons.
$('#authBtn').disabled = true;
Store.init().then(() => { if (Store.user) ILPrivacy.registrationNotice(); });
show(location.hash.slice(1) || 'library', false);
}
