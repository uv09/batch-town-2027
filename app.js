/* SoAC Niwas 2027: a shared New Year town for a whole batch. Plain script, no build step.
   Data: homes/<userId> (each person writes their own home), claims/<name key> (each name belongs to one account),
   lane/meta and lane/roster (host only), chat/<userId> and songs/<userId> (each writes their own, the host can tidy),
   mail/<userId>/m/<id> (letters and postcards, readable only by that person), mod/<userId>/m/<id> (who sent a postcard:
   the host can read it only once the postcard is reported), reports/<userId>/m/<id>, blocked/<userId> (host only),
   data/users/<id>/capsule (private time capsule).
   Live moments (fireworks, knocks) go through the room. The walkable 3D town is world.js, loaded after three.js. */
{
'use strict';
const BASE = document.currentScript?.src || location.href;
/* the runtime is fire.js (Firebase): everyone signs in with Google or with email and a password */
const WEB = !!(window.claude && window.claude.web);

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const clipML = (s, n) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim().slice(0, n);
const norm = s => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const keys = a => a.map(x => x[0]);
const pick = (v, list, d) => (list.includes(v) ? v : d);
const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rot = s => ((hash(s) % 70) / 10 - 3.5).toFixed(1);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const short = (s, n = 32) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const initial = n => ([...String(n).trim()][0] || '?').toUpperCase();
const lc = v => v.charAt(0).toLowerCase() + v.slice(1);
const HEX = /^#[0-9a-f]{6}$/i;
const col = (c, d) => (HEX.test(String(c)) ? c : d);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage off */ } }
};

/* ---------- fixed content ---------- */
const NY = new Date(2027, 0, 1).getTime();
const OPEN = new Date(2027, 11, 31).getTime();
const WALLS = [['#ff8fab', 'Rose'], ['#ffcf5c', 'Marigold'], ['#7ed6c9', 'Aqua'], ['#8fc3ff', 'Sky'], ['#c3b1ff', 'Lilac'], ['#ffad7a', 'Apricot'], ['#f4e4c8', 'Cream'], ['#ff7b6b', 'Coral']];
const ROOFS = [['#c2385a', 'Berry'], ['#2f6f8f', 'Slate blue'], ['#8a4a2f', 'Terracotta'], ['#4a3a6b', 'Plum'], ['#d9822b', 'Saffron'], ['#1f5a52', 'Deep teal']];
const DOORS = [['#5b3a29', 'Walnut'], ['#b23a48', 'Red'], ['#2d5d7b', 'Blue'], ['#e0a526', 'Mustard'], ['#33323f', 'Charcoal']];
const RS = [['gable', 'Pointed'], ['round', 'Rounded'], ['flat', 'Terrace']];
const CATS = [['travel', 'Travel', '#8fc3ff'], ['career', 'Career', '#ffcf5c'], ['health', 'Health', '#a8e6b8'], ['love', 'Love & friends', '#ff9fb8'], ['learn', 'Learning', '#c9b8ff'], ['money', 'Money', '#f2df8a'], ['calm', 'Calm', '#bfe7ef'], ['fun', 'Fun', '#ffb38a']];
const CATK = keys(CATS);
const catOf = k => CATS.find(c => c[0] === k) || CATS[7];
const FAVS = [['food', 'Comfort food', 'Maggi at 2 a.m.'], ['drink', 'Chai or coffee?', 'Cutting chai'], ['song', 'Song on repeat', 'Golden Hour'], ['show', 'Show you always rewatch', 'Friends'], ['place', 'Place you dream of', 'Ladakh'], ['joy', 'Small thing that makes you happy', 'Sunsets from the terrace']];
const STAMPS = ['moon', 'lantern', 'star', 'heart'];
const STARTERS = [['Take a solo trip', 'travel'], ['Read 12 books', 'learn'], ['Run my first 10K', 'health'], ['Cook 5 dishes from home', 'fun'], ['Save for something big', 'money'], ['Call home every Sunday', 'love'], ['Sleep before 1 a.m.', 'calm'], ['Land work I’m proud of', 'career']];
const FORTUNES = [
  'A plan you have been circling gets its first real page in February.',
  'Your 2 a.m. idea is better than your 2 p.m. doubt.',
  'Say yes to the trip. Pack lighter than you think.',
  'One brave message changes your whole summer.',
  'You will finish something you were sure you would abandon.',
  'A friend in SoAC Niwas will need your advice soon. Give it kindly.',
  'Drink the water. Call home. Book the ticket.',
  'You will laugh until it hurts at least once a month. Non-negotiable.',
  'The December version of you is proud of the one reading this.',
  'Your comfort zone is being renovated. Expect noise, then a better view.',
  'Something small you start in March is something big by October.',
  'Save the screenshot. You will want proof of how far you came.',
  'A door you knocked on in 2026 opens in 2027.',
  'Lucky number: however many homes are lit in SoAC Niwas.'
];
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const AVS = [['girl', 'Girl'], ['boy', 'Boy']];
const AVK = keys(AVS);
/* songs play inside the town: YouTube (the whole song, for everyone), Spotify (the whole song only for people logged in
   to Spotify in this browser, otherwise a 30-second preview) and Apple Music (previews) */
const YT_RE = /^https:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/;
const YTL_RE = /^https:\/\/(?:www\.|m\.|music\.)?youtube\.com\/(?:playlist|watch)\?(?:[^#\s]*&)?list=([A-Za-z0-9_-]{10,80})/;
const SP_RE = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-zA-Z]{2})?\/)?(track|album|playlist|episode)\/([A-Za-z0-9]{22})(?![A-Za-z0-9])/;
const AM_RE = /^https:\/\/music\.apple\.com\/[a-z]{2}\/(?:album|playlist|song)\/[A-Za-z0-9%._~-]+\/[A-Za-z0-9.]+(?:\?i=\d+)?$/;
function parseMusic(u) {
  u = String(u || '').trim();
  let m;
  if ((m = u.match(YT_RE))) return { k: 'yt', id: m[1] };
  if ((m = u.match(YTL_RE))) return { k: 'ytl', id: m[1] };
  if ((m = u.match(SP_RE))) return { k: 'sp', type: m[1], uri: `spotify:${m[1]}:${m[2]}` };
  if (AM_RE.test(u)) return { k: 'am', src: 'https://embed.music.apple.com/' + u.slice(24) };
  return null;
}
const CHAT_MAX = 300, CHAT_KEEP = 40, SONGS_MAX = 10;
const CAP = 88, MAIL_MAX = 2000, CARD_MAX = 400; /* plots on the avenue; longest letter and postcard */
const FAVFORT = {
  food: v => `${v} will taste best after a win. Expect several.`,
  drink: v => `Someone will hand you ${lc(v)} exactly when you need it.`,
  song: v => `“${v}” becomes the soundtrack of a very good day.`,
  show: v => `A rewatch of ${v} rescues a rough Sunday. Allow it.`,
  place: v => `This is the year ${v} stops being a someday.`,
  joy: v => `More ${lc(v)}. Fewer meetings that should have been texts.`
};

/* ---------- state ---------- */
const S = {
  view: 'lane', visit: null,
  me: { id: null, name: '', color: '', owner: false },
  canWrite: null, ro: false, noDb: false, dbErr: false, slow: false,
  homes: {}, claims: {}, roster: null, meta: {}, capsule: undefined,
  got: { homes: false, claims: false }, ready: false,
  peers: [], seen: new Set(),
  sound: ls.get('bt-sound') !== 'off', gest: false, t0: Date.now(),
  ci: null, pend: null, celebrated: ls.get('bt-cel') === '1',
  lastBoom: 0, lastKnock: 0, lastFortune: '', fortFor: null,
  chat: { docs: {}, raw: {}, got: false, err: false, open: false, ready: false, seen: new Set(), read: +ls.get('bt-chat-read') || 0, sends: [], lastToast: 0 },
  songs: {}, songsGot: false,
  mail: { items: {}, got: false, ready: false, seen: new Set(), lastSend: 0, mark: 0, rep: new Set() },
  reports: {}, blocked: {}, revealed: {}, spotFix: null
};
let db = null, room = null, user = null;
const SUB = { cap: null, mail: null, chat: null, rep: null, blk: null };

const myHome = () => (S.me.id ? S.homes[S.me.id] : null);
const host = () => S.meta.host || 'the host';
const Host = () => S.meta.host || 'The host';
const nameOf = id => S.homes[id]?.name || 'a friend';
const canMove = () => !!(db && S.me.id && !S.ro && !S.noDb);
const member = () => !!myHome() || S.me.owner;
/* each name belongs to one account: claims/<key> holds it, and the batch list (if the host saved one) is keyed the same way */
const nkey = s => norm(s).slice(0, 60);
const rosterOn = () => !!(S.roster && Object.keys(S.roster).length);
const when = at => (at ? new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '');
/* every house is named by the person who lives in it (homes/<id>/house); a home without one shows its owner's name */
const houseOf = h => (h && h.house) || `${(h && h.name) || 'Friend'}’s home`;

/* ---------- cleaning what comes from the store (it is other people's input) ---------- */
function cleanFavs(f) { const o = {}; for (const [k] of FAVS) o[k] = clip(f && f[k], 60); return o; }
/* a character's look, saved as one short code (avatar.js decodes it) */
const AKV = v => (typeof v === 'string' && /^a[0-9a-z]{15}$/.test(v) ? v : '');
function cleanHome(d) {
  d = d && typeof d === 'object' ? d : {};
  const pins = {}, cheers = {};
  for (const [k, p] of Object.entries(d.pins || {})) if (p && typeof p === 'object' && p.t) pins[k] = { t: clip(p.t, 140), c: pick(p.c, CATK, 'fun'), at: +p.at || 0, done: +p.done || 0 };
  for (const [k, v] of Object.entries(d.cheers || {})) if (v) cheers[k] = +v || 1;
  return {
    name: clip(d.name, 30) || 'Friend', house: clip(d.house, 30), word: clip(d.word, 18), rk: typeof d.rk === 'string' ? d.rk.slice(0, 60) : '',
    wall: pick(d.wall, keys(WALLS), WALLS[0][0]), roof: pick(d.roof, keys(ROOFS), ROOFS[0][0]), door: pick(d.door, keys(DOORS), DOORS[0][0]), rs: pick(d.rs, keys(RS), 'gable'),
    av: pick(d.av, AVK, ''), lk: AKV(d.lk), favs: cleanFavs(d.favs), spot: Number.isInteger(d.spot) && d.spot >= 0 && d.spot < 400 ? d.spot : -1,
    pins, cheers, at: +d.at || 0
  };
}
function cleanMeta(d) {
  d = d && typeof d === 'object' ? d : {};
  const link = String(d.link || ''), pl = String(d.pl || '');
  return { host: clip(d.host, 30), note: clip(d.note, 160), link: /^https:\/\/\S+$/.test(link) ? link.slice(0, 300) : '', pl: parseMusic(pl) ? pl.trim().slice(0, 300) : '' };
}
function cleanRoster(d) {
  if (!d || typeof d !== 'object') return null;
  const o = {};
  for (const [k, v] of Object.entries(d)) if (typeof v === 'string' && v.trim() && k.length <= 60) o[k] = clip(v, 30);
  return Object.keys(o).length ? o : null;
}
function cleanChat(d) {
  d = d && typeof d === 'object' ? d : {};
  const m = {};
  let raw = 0;
  for (const [k, v] of Object.entries(d.m || {})) { raw++; if (v && typeof v === 'object' && typeof v.t === 'string' && v.t.trim()) m[k] = { t: clip(v.t, CHAT_MAX), at: +v.at || 0 }; }
  return { n: clip(d.n, 30), m, raw };
}
function cleanSongs(d) {
  d = d && typeof d === 'object' ? d : {};
  const s = {};
  for (const [k, v] of Object.entries(d.s || {})) if (v && typeof v === 'object' && typeof v.t === 'string' && v.t.trim()) s[k] = { t: clip(v.t, 80), a: clip(v.a, 60), u: parseMusic(v.u) ? String(v.u).trim().slice(0, 300) : '', at: +v.at || 0 };
  return { n: clip(d.n, 30), s };
}
/* a letter (k 'l': signed, f and n say who sent it) or a postcard (k 'p': nothing on it says who sent it) */
function cleanMail(d) {
  if (!d || typeof d !== 'object' || typeof d.t !== 'string' || !d.t.trim()) return null;
  const card = d.k === 'p';
  return { k: card ? 'p' : 'l', t: clipML(d.t, card ? CARD_MAX : MAIL_MAX), s: pick(d.s, STAMPS, 'star'), f: card ? '' : clip(d.f, 128), n: card ? '' : clip(d.n, 30) || 'A friend', at: +d.at || 0 };
}

/* ---------- sound (made on the fly, only after the viewer has touched the page) ---------- */
let AC = null;
function audio() {
  if (!S.sound || !S.gest) return null;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume().catch(() => {});
  } catch { return null; }
  return AC;
}
function blip(f, dur, vol, type = 'sine', to = 0, delay = 0) {
  const a = audio(); if (!a || !vol) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq) {
  const a = audio(); if (!a || !vol) return;
  const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(a.destination); s.start();
}
function whistle(v) { blip(420, 0.55, v * 0.22, 'sine', 1300); }
function pop(v) { noise(0.9, v, 1400); noise(0.25, v * 0.5, 5000); }
function chime() { blip(880, 0.9, 0.12); blip(1320, 1, 0.08, 'sine', 0, 0.09); }
function sparkleSnd() { blip(1568, 0.3, 0.06); blip(2093, 0.4, 0.05, 'sine', 0, 0.07); }
function knockSnd() { blip(150, 0.13, 0.4, 'triangle', 80); blip(150, 0.13, 0.4, 'triangle', 80, 0.17); }
function setSoundBtn() {
  const b = $('#snd');
  b.setAttribute('aria-pressed', String(S.sound));
  b.title = S.sound ? 'Sound is on' : 'Sound is off';
  $('#sndI').innerHTML = `<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${S.sound ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>' : '<path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'}`;
}
function toggleSound() { S.sound = !S.sound; ls.set('bt-sound', S.sound ? 'on' : 'off'); setSoundBtn(); if (S.sound) chime(); }

/* ---------- drawings ---------- */
function houseSVG(o) {
  const W = col(o.wall, '#ff8fab'), R = col(o.roof, '#c2385a'), D = col(o.door, '#5b3a29'), lit = !!o.lit, inside = o.inside || 0;
  const wf = lit ? '#ffd36b' : '#163842', wh = lit ? '#fff1bd' : '#1f4a55';
  const win = (x, y, who) => `<rect x="${x}" y="${y}" width="40" height="40" rx="5" fill="${wf}"/><rect x="${x + 4}" y="${y + 4}" width="14" height="14" rx="2" fill="${wh}" opacity=".75"/>${who ? `<circle cx="${x + 23}" cy="${y + 22}" r="6.5" fill="#3a2414" opacity=".6"/><path d="M${x + 12} ${y + 40}q11-17 22 0z" fill="#3a2414" opacity=".6"/>` : ''}<path d="M${x + 20} ${y}v40M${x} ${y + 20}h40" stroke="rgba(0,0,0,.28)" stroke-width="3"/><rect x="${x - 4}" y="${y + 38}" width="48" height="5" rx="2" fill="#000" opacity=".28"/>`;
  const roofs = {
    gable: `<rect x="136" y="48" width="20" height="46" fill="${R}"/><rect x="132" y="44" width="28" height="8" rx="2" fill="#000" opacity=".3"/><path d="M8 112 100 34 192 112Z" fill="${R}"/><path d="M100 34 192 112H100Z" fill="#000" opacity=".16"/><path d="M8 112 100 34" stroke="#fff" stroke-opacity=".3" stroke-width="3"/><rect x="4" y="108" width="192" height="9" rx="3" fill="${R}"/><rect x="4" y="113" width="192" height="4" fill="#000" opacity=".25"/>`,
    round: `<path d="M14 114C14 50 56 32 100 32s86 18 86 82Z" fill="${R}"/><path d="M100 32c44 0 86 18 86 82H100Z" fill="#000" opacity=".16"/><path d="M14 114C14 50 56 32 100 32" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/><circle cx="100" cy="27" r="7" fill="${lit ? '#ffcf5c' : R}"/><rect x="10" y="110" width="180" height="8" rx="3" fill="#000" opacity=".22"/>`,
    flat: `<rect x="30" y="66" width="16" height="16" rx="2" fill="#a0522d"/><circle cx="34" cy="62" r="8" fill="#4f9d5a"/><circle cx="43" cy="59" r="7" fill="#5fb36a"/><rect x="138" y="58" width="30" height="24" rx="5" fill="#2b3a40"/><rect x="134" y="80" width="38" height="4" fill="#1d282c"/><rect x="12" y="84" width="176" height="30" rx="4" fill="${R}"/><rect x="100" y="84" width="88" height="30" fill="#000" opacity=".16"/><rect x="12" y="84" width="176" height="5" fill="#fff" opacity=".22"/>`
  };
  const door = o.open
    ? `<path d="M80 246V204q0-22 20-22t20 22v42z" fill="#ffe08a"/><path d="M80 246V204q0-22 12-21v63z" fill="${D}"/>`
    : `<path d="M80 246V204q0-22 20-22t20 22v42z" fill="${D}"/><path d="M100 182q20 0 20 22v42h-20z" fill="#000" opacity=".18"/><circle cx="111" cy="218" r="2.6" fill="#ffd36b"/>`;
  const lantern = `<path d="M138 190h14M146 190v8" stroke="#2a2a2a" stroke-width="2"/>${lit ? '<circle cx="146" cy="208" r="17" fill="#ffb43b" opacity=".28"/>' : ''}<rect x="140" y="198" width="12" height="18" rx="3" fill="${lit ? '#ffb43b' : '#40545a'}"/><rect x="138" y="196" width="16" height="4" rx="1" fill="#2a2a2a"/><rect x="138" y="214" width="16" height="3" rx="1" fill="#2a2a2a"/>`;
  const gift = o.gift ? '<rect x="92" y="38" width="16" height="208" fill="#ff5f8f"/><rect x="104" y="38" width="4" height="208" fill="#000" opacity=".15"/><rect x="22" y="160" width="156" height="14" fill="#ff5f8f"/><rect x="22" y="170" width="156" height="4" fill="#000" opacity=".15"/><path d="M100 36c-10-16-34-18-30-4 3 10 20 8 30 4zm0 0c10-16 34-18 30-4-3 10-20 8-30 4z" fill="#ff5f8f"/><path d="M100 36c-6 8-12 18-16 26m16-26c6 8 12 18 16 26" stroke="#ff5f8f" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="100" cy="36" r="7" fill="#e0457a"/>' : '';
  return `<svg viewBox="0 0 200 252" aria-hidden="true" focusable="false"><ellipse cx="100" cy="247" rx="94" ry="6" fill="#000" opacity=".35"/><rect x="22" y="104" width="156" height="142" fill="${W}"/><rect x="132" y="104" width="46" height="142" fill="#000" opacity=".13"/><rect x="22" y="104" width="4" height="142" fill="#fff" opacity=".25"/>${lit ? '<circle cx="58" cy="146" r="36" fill="#ffd36b" opacity=".16"/><circle cx="142" cy="146" r="36" fill="#ffd36b" opacity=".16"/>' : ''}${roofs[o.rs] || roofs.gable}${win(38, 124, inside > 0)}${win(122, 124, inside > 1)}${door}<rect x="74" y="243" width="52" height="5" rx="2" fill="#000" opacity=".3"/>${lantern}${gift}</svg>`;
}
function plotSVG() {
  return '<svg viewBox="0 0 200 252" aria-hidden="true" focusable="false"><ellipse cx="100" cy="247" rx="80" ry="6" fill="#000" opacity=".3"/><path d="M30 246V116l70-64 70 64v130" fill="rgba(255,243,227,.05)" stroke="#fff3e3" stroke-opacity=".5" stroke-width="3" stroke-dasharray="9 8"/><circle cx="100" cy="168" r="26" fill="#ffc14d"/><path d="M100 154v28M86 168h28" stroke="#2a1a05" stroke-width="6" stroke-linecap="round"/></svg>';
}
const ICONS = {
  food: '<path d="M22 14q-4 6 0 12M32 10q-4 6 0 12M42 14q-4 6 0 12" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="34" rx="25" ry="6" fill="#ffd08a"/><path d="M7 34h50a25 22 0 0 1-50 0z" fill="#ff7b6b"/><path d="M32 34h25a25 22 0 0 1-25 22z" fill="#000" opacity=".15"/><rect x="22" y="54" width="20" height="5" rx="2" fill="#d65a4a"/>',
  drink: '<path d="M24 6q-3 5 0 10M34 6q-3 5 0 10" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M44 28h6a8 8 0 0 1 0 16h-6" stroke="#8fc3ff" stroke-width="5" fill="none"/><rect x="14" y="20" width="32" height="36" rx="6" fill="#8fc3ff"/><rect x="31" y="20" width="15" height="36" rx="6" fill="#000" opacity=".14"/><ellipse cx="30" cy="22" rx="14" ry="3" fill="#9a6a45"/>',
  song: '<circle cx="32" cy="32" r="27" fill="#1d1d24"/><circle cx="32" cy="32" r="21" fill="none" stroke="#3a3a46" stroke-width="1.5"/><circle cx="32" cy="32" r="15" fill="none" stroke="#3a3a46" stroke-width="1.5"/><circle cx="32" cy="32" r="9" fill="#ff5f8f"/><circle cx="32" cy="32" r="2" fill="#fff"/><path d="M14 20a22 22 0 0 1 12-10" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>',
  show: '<path d="M24 8l8 10 8-10" stroke="#c3b1ff" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="6" y="18" width="52" height="36" rx="7" fill="#c3b1ff"/><rect x="12" y="23" width="40" height="26" rx="4" fill="#20263a"/><path d="M17 28h12" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/><rect x="20" y="54" width="6" height="5" fill="#8e7fcc"/><rect x="38" y="54" width="6" height="5" fill="#8e7fcc"/>',
  place: '<g transform="rotate(-6 32 32)"><rect x="5" y="12" width="54" height="40" rx="4" fill="#f4e4c8"/><rect x="9" y="16" width="34" height="32" rx="2" fill="#8fc3ff"/><circle cx="34" cy="24" r="4" fill="#ffcf5c"/><path d="M9 48l11-16 8 10 6-7 9 13z" fill="#2f6f8f"/><path d="M20 32l3 4h-6z" fill="#fff"/><rect x="47" y="18" width="9" height="11" fill="#ff8fab"/><path d="M47 35h9M47 40h7" stroke="#c9b394" stroke-width="2"/></g>',
  joy: '<rect x="20" y="6" width="24" height="7" rx="2" fill="#c48f57"/><path d="M18 14h28q6 6 6 16v20q0 8-8 8H20q-8 0-8-8V30q0-10 6-16z" fill="#bfe7ef" fill-opacity=".25" stroke="#bfe7ef" stroke-width="2"/><circle cx="27" cy="38" r="3" fill="#ffd36b"/><circle cx="37" cy="29" r="2.5" fill="#ffd36b"/><circle cx="36" cy="46" r="3.5" fill="#ffd36b"/><circle cx="26" cy="26" r="2" fill="#fff3b0"/><path d="M19 22v20" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"/>'
};
const STAMP = {
  moon: '<rect width="32" height="40" fill="#2f6f8f"/><circle cx="16" cy="18" r="9" fill="#fff1c9"/><circle cx="20" cy="15" r="8" fill="#2f6f8f"/><circle cx="7" cy="33" r="1.2" fill="#fff"/><circle cx="26" cy="30" r="1" fill="#fff"/>',
  lantern: '<rect width="32" height="40" fill="#c2385a"/><path d="M16 5v4" stroke="#fff3e3" stroke-width="1.5"/><rect x="10" y="9" width="12" height="3" rx="1" fill="#4a1022"/><path d="M11 12h10l-1 15h-8z" fill="#ffc14d"/><rect x="10" y="27" width="12" height="3" rx="1" fill="#4a1022"/><path d="M16 30v5" stroke="#ffc14d" stroke-width="1.5"/>',
  star: '<rect width="32" height="40" fill="#4a3a6b"/><path d="M16 8l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L6 15.2l7.1-.6z" fill="#ffc14d"/>',
  heart: '<rect width="32" height="40" fill="#ff8fab"/><path d="M16 31S6 24.5 6 17.5A5 5 0 0 1 16 15a5 5 0 0 1 10 2.5C26 24.5 16 31 16 31z" fill="#c2385a"/>'
};
const stampSVG = s => `<svg viewBox="0 0 32 40" aria-hidden="true">${STAMP[s] || STAMP.star}</svg>`;
function envelopeSVG(open) {
  return open
    ? '<svg viewBox="0 -44 220 184" aria-hidden="true"><rect x="6" y="0" width="208" height="134" rx="8" fill="#e6cda6"/><path d="M6 2 110-40 214 2z" fill="#ead2ae"/><rect x="26" y="-22" width="168" height="110" rx="3" fill="#fff7ea"/><path d="M42-4h120M42 12h136M42 28h100" stroke="#e8d3b5" stroke-width="3" stroke-linecap="round"/><path d="M6 30l104 66 104-66v96q0 8-8 8H14q-8 0-8-8z" fill="#f3dfc1"/><path d="M6 30l104 66 104-66" fill="none" stroke="#e0c69f" stroke-width="2"/></svg>'
    : '<svg viewBox="0 -6 220 146" aria-hidden="true"><rect x="6" y="0" width="208" height="134" rx="8" fill="#f3dfc1"/><path d="M6 128l86-66M214 128l-86-66" stroke="#e0c69f" stroke-width="2"/><path d="M6 8q0-8 8-8h192q8 0 8 8L110 76z" fill="#ead2ae"/><path d="M6 8l104 68L214 8" fill="none" stroke="#d9bf98" stroke-width="2"/><circle cx="110" cy="76" r="19" fill="#c2385a"/><circle cx="110" cy="76" r="13" fill="none" stroke="#8f1f3e" stroke-width="2"/><path d="M110 67l2.6 5.6 6 .6-4.6 4 1.4 6-5.4-3.2-5.4 3.2 1.4-6-4.6-4 6-.6z" fill="#8f1f3e"/></svg>';
}
const cookieSVG = () => '<svg viewBox="0 0 120 84" aria-hidden="true"><ellipse cx="60" cy="77" rx="44" ry="5" fill="#000" opacity=".25"/><path d="M8 56C6 26 36 8 60 20 84 8 114 26 112 56 98 46 78 46 60 62 42 46 22 46 8 56z" fill="#e8b45f"/><path d="M60 20c5 14 4 30 0 42" stroke="#c98d3a" stroke-width="3" fill="none"/><path d="M20 42c8-12 22-18 32-15" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M60 62c18-16 38-16 52-6" stroke="#c98d3a" stroke-width="2.5" fill="none"/></svg>';
const jarSVG = full => `<svg class="jar" viewBox="0 0 64 76" aria-hidden="true"><rect x="18" y="4" width="28" height="9" rx="2" fill="#c48f57"/>${full ? '<path d="M18 9h28" stroke="#ff5f8f" stroke-width="4"/>' : ''}<path d="M16 14h32q7 7 7 18v28q0 10-10 10H19q-10 0-10-10V32q0-11 7-18z" fill="#bfe7ef" fill-opacity=".22" stroke="#bfe7ef" stroke-width="2"/>${full ? '<g transform="rotate(-8 32 47)"><rect x="22" y="34" width="20" height="26" rx="3" fill="#fff7ea"/><path d="M25 40h12M25 46h14M25 52h9" stroke="#d9c3a3" stroke-width="2"/></g>' : ''}<circle cx="24" cy="30" r="2" fill="#ffd36b"/><circle cx="42" cy="26" r="1.6" fill="#ffd36b"/><circle cx="44" cy="60" r="2.2" fill="#ffd36b"/><path d="M17 26v22" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></svg>`;
const keySVG = () => '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="40" cy="40" r="24" fill="none" stroke="#ffc14d" stroke-width="12"/><path d="M57 57l44 44M86 86l10-10M96 96l8-8" stroke="#ffc14d" stroke-width="12" stroke-linecap="round"/><circle cx="40" cy="40" r="24" fill="none" stroke="#fff3c4" stroke-width="3" stroke-dasharray="20 131"/></svg>';
function lightsHTML(count) {
  const c = ['#ffc14d', '#ff5f8f', '#7ed6c9', '#8fc3ff'];
  let b = '';
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) / count, y = 4 + 26 * Math.sin(Math.PI * ((x * 4) % 1));
    b += `<i class="bulb" style="left:${(x * 100).toFixed(2)}%;top:${y.toFixed(1)}px;--c:${c[i % 4]};animation-delay:${((i % 5) * 0.37).toFixed(2)}s"></i>`;
  }
  return `<svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q125 56 250 4T500 4T750 4T1000 4" fill="none" stroke="#0c262d" stroke-width="2.5"/></svg>${b}`;
}

/* ---------- connecting to the shared lane ---------- */
function connect() {
  const C = window.claude;
  if (!C || typeof C.use !== 'function') { S.noDb = true; renderAll(); return; }
  if (C.web) { C.ready.then(rt => { if (rt) linkUp(C); else { S.noDb = true; renderAll(); } }); return; }
  linkUp(C);
}
function linkUp(C) {
  C.use('user').then(u => { user = u; return u ? whoami() : null; }).catch(() => {});
  C.use('db').then(d => { db = d; if (d) subscribe(); else { S.noDb = true; renderAll(); } }).catch(() => { S.noDb = true; renderAll(); });
  C.use('room').then(r => { room = r; if (r) joinRoom(); }).catch(() => {});
  setTimeout(() => { if (!S.got.homes) { S.slow = true; renderAll(); } }, 10000);
}
async function whoami() {
  const m = await user.me();
  S.me = { id: m.id || null, name: clip(m.name, 40), color: m.color || '', owner: !!m.isOwner };
  const cw = await user.can('data.write');
  S.canWrite = cw;
  if (cw === false && !S.me.owner) S.ro = true;
  subPrivate();
  afterData();
  pushPresence();
}
function subscribe() {
  const fail = () => { S.dbErr = true; renderAll(); };
  db.collection('homes').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) next[d.id] = cleanHome(d.data());
    S.homes = next;
    if (!snap.metadata.fromCache) S.got.homes = true;
    afterData();
  }, fail);
  db.collection('claims').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) { const v = d.exists ? d.data() : null; if (typeof v === 'string') next[d.id] = v; }
    S.claims = next;
    if (!snap.metadata.fromCache) S.got.claims = true;
    afterData();
    if (S.ci && $('#ciMatch')) showMatches();
  }, () => { S.got.claims = true; });
  db.doc('lane/meta').onSnapshot(s => { S.meta = s.exists ? cleanMeta(s.data()) : {}; afterData(); }, () => {});
  db.doc('lane/roster').onSnapshot(s => {
    S.roster = s.exists ? cleanRoster(s.data()) : null;
    afterData();
    if (S.ci && $('#ciMatch')) { if (S.ci.ros !== rosterOn()) renderCI(); else showMatches(); }
  }, () => {});
  db.collection('songs').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) next[d.id] = cleanSongs(d.data());
    S.songs = next;
    if (!snap.metadata.fromCache) S.songsGot = true;
    renderSongs();
  }, () => {});
  subPrivate();
}
/* what only you can read (your mailbox, your time capsule), the town chat once you've moved in, and for the host, the reports */
function subPrivate() {
  if (!db || !S.me.id) return;
  const me = S.me.id;
  if (!SUB.cap) SUB.cap = db.doc('data/users/' + me + '/capsule').onSnapshot(s => {
    const d = s.exists ? s.data() : null;
    S.capsule = d ? { t: clipML(d.t, 4000), at: +d.at || 0 } : null;
    if (S.view === 'home' && S.visit === me) renderCapsule(true);
  }, () => { S.capsule = null; });
  if (!SUB.mail) try { S.mail.rep = new Set(JSON.parse(ls.get('bt-rep-' + me) || '[]')); } catch { /* none yet */ }
  if (!SUB.mail) SUB.mail = db.collection('mail/' + me + '/m').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) { const m = cleanMail(d.data()); if (m) next[d.id] = m; }
    S.mail.items = next;
    if (!snap.metadata.fromCache) S.mail.got = true;
    mailTick();
  }, () => { S.mail.got = true; mailTick(); });
  if (!SUB.chat && member()) SUB.chat = db.collection('chat').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) next[d.id] = cleanChat(d.data());
    S.chat.docs = next;
    if (!snap.metadata.fromCache) S.chat.got = true;
    chatTick();
  }, () => { S.chat.err = true; renderChat(); });
  if (S.me.owner && !SUB.rep) {
    SUB.rep = db.collection('reports').onSnapshot(snap => {
      const next = {};
      for (const d of snap.docs) if (d.exists) for (const [id, r] of Object.entries((d.data() || {}).m || {})) {
        if (r && typeof r === 'object') next[d.id + '~' + id] = { to: d.id, id, k: r.k === 'p' ? 'p' : 'l', t: clipML(r.t, MAIL_MAX), n: clip(r.n, 30), f: clip(r.f, 128), at: +r.at || 0 };
      }
      S.reports = next;
      studioRefresh('reports');
      if (S.view === 'home' && S.visit === me) renderDesk(true);
    }, () => {});
    SUB.blk = db.collection('blocked').onSnapshot(snap => {
      const next = {};
      for (const d of snap.docs) if (d.exists) { const v = d.data(); next[d.id] = clip(typeof v === 'string' ? v : '', 30) || 'Someone'; }
      S.blocked = next;
      studioRefresh('people');
    }, () => {});
  } else if (!S.me.owner && !SUB.blk) SUB.blk = db.doc('blocked/' + me).onSnapshot(s => { if (s.exists !== S.ro) { S.ro = s.exists; renderAll(); } }, () => {});
}
let rafData = 0;
function afterData() { if (!rafData) rafData = requestAnimationFrame(() => { rafData = 0; dataTick(); }); }
function dataTick() {
  const fresh = [];
  for (const e of events()) if (!S.seen.has(e.k)) { S.seen.add(e.k); fresh.push(e); }
  if (S.ready) announce(fresh);
  else if (S.got.homes) S.ready = true;
  if (S.pend && S.got.homes) { const p = S.pend; S.pend = null; if (S.homes[p]) goHome(p); }
  subPrivate();
  fixSpot();
  renderAll();
  studioRefresh('people');
  if (S.ci && S.ready && $('#ov').hidden && canMove() && !S.ciShown) { S.ciShown = true; openCheckin(S.ci.edit); }
  else if (S.ready && S.got.claims && !myHome() && !S.autoCI && $('#ov').hidden && canMove()) { S.autoCI = true; openCheckin(false); }
}
/* if two people ever picked the same plot at the same moment, the later one quietly takes the plot everyone sees them on */
function fixSpot() {
  const h = myHome(), sp = spotOf(S.me.id);
  if (!h || sp === undefined || h.spot === sp || S.spotFix === sp || S.ro) return;
  S.spotFix = sp;
  save(() => db.doc('homes/' + S.me.id).update({ spot: sp }), true).catch(() => {});
}

/* ---------- your mailbox: letters (signed) and postcards (anonymous). Only you can read mail/<you>. ---------- */
const mailSeenKey = () => 'bt-mail-' + S.me.id;
function mailList() { return Object.entries(S.mail.items).map(([id, m]) => ({ id, ...m })).sort((a, b) => b.at - a.at); }
function mailUnread() { const seen = +ls.get(mailSeenKey()) || 0; return mailList().filter(m => m.at > seen).length; }
function markMailSeen() { const top = mailList().reduce((m, x) => Math.max(m, x.at), 0); if (top > (+ls.get(mailSeenKey()) || 0)) ls.set(mailSeenKey(), String(top)); }
const atMyHome = () => S.view === 'home' && !!S.me.id && S.visit === S.me.id;
function mailTick() {
  const M = S.mail, fresh = [];
  for (const id of Object.keys(M.items)) if (!M.seen.has(id)) { M.seen.add(id); fresh.push(M.items[id]); }
  if (!M.ready) {
    if (M.got) {
      M.ready = true;
      const n = mailUnread();
      if (n && !atMyHome()) toast(n === 1 ? 'Something new is waiting in your mailbox.' : `${n} new letters and postcards are waiting at your home.`, { act: 'Read', fn: () => goHome(S.me.id) });
    }
  } else if (fresh.length) {
    const m = fresh[0];
    toast(fresh.length > 1 ? `${fresh.length} new letters and postcards for you.` : m.k === 'p' ? 'Someone left you a postcard.' : `${m.n} left you a letter.`, atMyHome() ? {} : { act: 'Read', fn: () => goHome(S.me.id) });
    chime();
  }
  if (atMyHome()) renderMail(S.me.id, myHome(), true);
  renderMailBadge();
}
function renderMailBadge() {
  const n = atMyHome() || !S.mail.ready ? 0 : mailUnread(), b = $('#mailN');
  if (!b) return;
  b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n);
  $('#hHome').setAttribute('aria-label', n ? `My home, ${n} new in your mailbox` : 'My home');
}

/* ---------- what happened on the lane ---------- */
function events() {
  const ev = [];
  for (const [id, h] of Object.entries(S.homes)) {
    ev.push({ k: 'm' + id, at: h.at, t: h.house ? `${h.name} moved into ${h.house}` : `${h.name} moved in`, who: id, kind: 'move' });
    for (const [pid, p] of Object.entries(h.pins)) {
      ev.push({ k: 'p' + id + pid, at: p.at, t: `${h.name} pinned “${short(p.t)}”`, who: id, kind: 'pin' });
      if (p.done) ev.push({ k: 'd' + id + pid + p.done, at: p.done, t: `${h.name} did it: “${short(p.t)}”`, who: id, kind: 'done' });
    }
    for (const [key, at] of Object.entries(h.cheers)) {
      const cut = key.lastIndexOf('~'), ou = key.slice(0, cut), p = S.homes[ou]?.pins[key.slice(cut + 1)];
      if (p) ev.push({ k: 'h' + id + key, at, t: `${h.name} cheered ${S.homes[ou].name}’s “${short(p.t, 26)}”`, who: id, to: ou, kind: 'cheer' });
    }
  }
  return ev.sort((a, b) => b.at - a.at);
}
function announce(list) {
  const me = S.me.id;
  let n = 0;
  for (const e of list.sort((a, b) => a.at - b.at)) {
    if (e.who === me) continue;
    if (n++ >= 3) break;
    if (e.kind === 'cheer' && e.to === me) { toast(`${nameOf(e.who)} cheered your dream`); sparkleSnd(); }
    else if (e.kind === 'move') {
      toast(e.t + '. Another home just lit up.', { act: 'Visit', fn: () => goHome(e.who) });
      const sp = spotOf(e.who);
      if (w3() && S.view === 'lane' && sp !== undefined) W.api.flare(sp, nameOf(e.who)); else launch(0.5, 0.22, 42, nameOf(e.who), 0.2);
    }
    else toast(e.t);
  }
}

/* ---------- who is here right now ---------- */
function joinRoom() {
  const no = () => {};
  room.onPeers(ch => { S.peers = ch.peers.filter(p => p.kind !== 'agent'); schedPeers(); }, no);
  room.on('boom', m => {
    if (m.sameTab) return;
    const d = m.data || {};
    if (S.view !== 'lane') return;
    if (w3()) W.api.boom({ x: num(d.x, 0, 1, 0.5), y: num(d.y, 0, 1, 0.3), h: num(d.h, 0, 360, 40), r: d.r === undefined || d.r === null ? null : num(d.r, 0, 200, 20) }, whoName(m), 0.18);
    else launch(num(d.x, 0.05, 0.95, 0.5), num(d.y, 0.06, 0.7, 0.3), num(d.h, 0, 360, 40), whoName(m), 0.18);
  }, no);
  room.on('knock', m => {
    if (m.sameTab) return;
    const d = m.data || {};
    if (S.me.id && d.to === S.me.id) { knockSnd(); toast(`${whoName(m)} is knocking at your door`, S.view === 'home' && S.visit === S.me.id ? {} : { act: 'Go home', fn: () => goHome(S.me.id) }); }
    if (S.view === 'home' && S.visit === d.to && d.to !== S.me.id) knockAnim(whoName(m));
  }, no);
  room.on('cheer', m => { if (m.sameTab) return; const d = m.data || {}; if (S.view === 'home' && S.visit === d.home) popPin(String(d.pin || '')); }, no);
  if (room.watchPos) room.watchPos(onPos);
  pushPresence();
}

/* ---------- everyone walking the 3D town, live ----------
   Your screen sends where your character stands while you walk (world.js decides when, fire.js keeps it at pos/<you>)
   and hears only the people in your part of town. They arrive here and go to the world with their name, colours and character. */
const CROWD = { peers: {}, on: false };
function mpLook(uid) {
  const h = S.homes[uid], p = S.peers.find(x => x.by === uid);
  return { name: h?.name || clip(p?.presence?.n, 24) || 'Friend', shirt: h?.wall || '#8fc3ff', scarf: h?.roof || '#ff5f8f', av: h?.av || '', lk: h?.lk || '' };
}
function mpApply(uid) {
  if (!w3()) return;
  const d = CROWD.peers[uid];
  if (!d) { W.api.remote(uid, null); return; }
  W.api.remote(uid, { x: num(d.x, -400, 400, 0), z: num(d.z, -400, 400, 0), y: num(d.y, 0, 25, 0), r: num(d.r, -7, 7, 0), m: num(d.m, 0, 9, 0), age: room?.serverNow ? Math.max(0, room.serverNow() - (+d.t || 0)) : 0, look: mpLook(uid) });
}
function onPos(uid, val) {
  if (uid === S.me.id) return;
  if (val && typeof val === 'object') CROWD.peers[uid] = val; else delete CROWD.peers[uid];
  mpApply(uid);
}
function mpSend(d) {
  if (!room || !room.track) return;
  if (!d || !canMove() || !member()) { if (CROWD.on) { CROWD.on = false; room.track(null); } return; }
  CROWD.on = true;
  room.track(d);
}
function whoName(m) {
  if (m.by && S.homes[m.by]) return S.homes[m.by].name;
  const p = S.peers.find(x => x.peer === m.peer);
  return clip(p?.presence?.n, 30) || 'Someone';
}
function where() { return S.view === 'home' && S.visit ? 'h:' + S.visit : 'lane'; }
function myName() { return myHome()?.name || S.me.name.split(' ')[0] || ''; }
function pushPresence() {
  if (!room) return;
  const p = { at: where(), n: myName() || null };
  if (S.me.color) p.who = { c: S.me.color, t: S.t0 };
  room.presence(p).catch(() => {});
}
function people() {
  const seen = new Map();
  for (const p of S.peers) { const k = p.by || p.peer; if (!seen.has(k) || p.isMe) seen.set(k, p); }
  return [...seen.values()];
}
function personName(p) { return (p.by && S.homes[p.by]?.name) || clip(p.presence?.n, 30) || (p.isMe ? 'You' : 'Someone'); }
function faceCol(p) { const c = String(p.presence?.who?.c || ''); return /^#[0-9a-f]{3,8}$/i.test(c) ? c : WALLS[hash(personName(p)) % WALLS.length][0]; }
function presenceIndex() {
  const online = new Set(), inside = {};
  for (const p of people()) {
    if (p.by) online.add(p.by);
    const at = String(p.presence?.at || '');
    if (at.startsWith('h:')) { const id = at.slice(2); if (id !== p.by) inside[id] = (inside[id] || 0) + 1; }
  }
  return { online, inside };
}
let rafPeers = 0;
function schedPeers() {
  if (rafPeers) return;
  rafPeers = requestAnimationFrame(() => { rafPeers = 0; renderPresence(); if (S.view !== 'lane') renderHere(); else if (w3()) syncWorld(); else renderHouses(); });
}

/* ---------- fireworks ---------- */
const FX = { cv: null, g: null, w: 0, h: 0, rk: [], pt: [], lb: [], on: false };
function initFx() {
  FX.cv = $('#fx'); FX.g = FX.cv.getContext('2d');
  const laneRO = new ResizeObserver(sizeFx);
  laneRO.observe($('#lane'));
  sizeFx();
  $('#sky').addEventListener('pointerdown', skyTap);
}
function sizeFx() {
  const el = $('#lane'), w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  FX.w = w; FX.h = h; FX.cv.width = Math.round(w * d); FX.cv.height = Math.round(h * d);
  FX.g.setTransform(d, 0, 0, d, 0, 0);
}
function launch(x, y, hue, label, vol) {
  if (S.view !== 'lane' || document.hidden) return;
  if (w3()) { W.api.boom({ x, y, h: hue }, label, vol); return; }
  if (!FX.w) return;
  const tx = x * FX.w, ty = y * FX.h;
  FX.rk.push({ x0: tx + (Math.random() - 0.5) * 80, y0: FX.h, tx, ty, t: 0, sp: 0.018 + Math.random() * 0.008, hue, label, vol, px: null, py: null });
  if (vol) whistle(vol);
  if (!FX.on) { FX.on = true; requestAnimationFrame(frame); }
}
function burst(x, y, hue, label, vol) {
  const n = RM ? 26 : 64 + Math.floor(Math.random() * 30), ring = Math.random() < 0.3, k = FX.h < 520 ? 0.8 : 1;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.2, s = (ring ? 2.7 : 1.1 + Math.random() * 2.7) * k, life = 55 + Math.random() * 35;
    FX.pt.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, hue: (hue + Math.random() * 40 - 20 + 360) % 360, w: Math.random() < 0.15 });
  }
  if (label) FX.lb.push({ x, y: y - 26, t: label, life: 120 });
  if (vol) pop(vol);
}
function frame() {
  const g = FX.g;
  g.clearRect(0, 0, FX.w, FX.h);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  for (let i = FX.rk.length - 1; i >= 0; i--) {
    const r = FX.rk[i];
    r.t = Math.min(1, r.t + r.sp);
    const e = 1 - Math.pow(1 - r.t, 3), x = r.x0 + (r.tx - r.x0) * e, y = r.y0 + (r.ty - r.y0) * e;
    g.strokeStyle = `hsla(${r.hue},100%,78%,.9)`; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(r.px ?? x, (r.py ?? y) + 8); g.lineTo(x, y); g.stroke();
    r.px = x; r.py = y;
    if (r.t >= 1) { FX.rk.splice(i, 1); burst(x, y, r.hue, r.label, r.vol); }
  }
  g.lineWidth = 2;
  for (let i = FX.pt.length - 1; i >= 0; i--) {
    const p = FX.pt[i];
    p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.045; p.x += p.vx; p.y += p.vy; p.life--;
    if (p.life <= 0) { FX.pt.splice(i, 1); continue; }
    const a = p.life / p.max;
    g.strokeStyle = p.w ? `rgba(255,255,240,${a})` : `hsla(${p.hue},100%,${60 + 20 * a}%,${a})`;
    g.beginPath(); g.moveTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); g.lineTo(p.x, p.y); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  g.font = '800 15px Nunito, sans-serif'; g.textAlign = 'center';
  for (let i = FX.lb.length - 1; i >= 0; i--) {
    const l = FX.lb[i];
    l.life--; l.y -= 0.15;
    if (l.life <= 0) { FX.lb.splice(i, 1); continue; }
    g.fillStyle = `rgba(255,243,227,${Math.min(1, l.life / 40)})`; g.fillText(l.t, l.x, l.y);
  }
  if (FX.rk.length || FX.pt.length || FX.lb.length) requestAnimationFrame(frame);
  else { FX.on = false; g.clearRect(0, 0, FX.w, FX.h); }
}
function skyTap(e) {
  if (mode3d() || e.target.closest('button,a,input,textarea')) return;
  const now = Date.now();
  if (now - S.lastBoom < 300) return;
  S.lastBoom = now;
  const r = $('#lane').getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = Math.min(0.7, (e.clientY - r.top) / r.height), hue = Math.floor(Math.random() * 360);
  launch(x, y, hue, null, 0.32);
  if (room) room.emit('boom', { x: +x.toFixed(3), y: +y.toFixed(3), h: hue }).catch(() => {});
}
function ambient() {
  if (document.hidden || S.view !== 'lane' || RM || mode3d()) return;
  if (Math.random() < (Date.now() >= NY ? 0.8 : 0.3)) launch(0.12 + Math.random() * 0.76, 0.1 + Math.random() * 0.32, Math.floor(Math.random() * 360), null, 0);
}
function storm(n, ms) { if (w3()) { W.api.storm(n, ms); return; } for (let i = 0; i < n; i++) setTimeout(() => launch(0.1 + Math.random() * 0.8, 0.1 + Math.random() * 0.35, Math.floor(Math.random() * 360), null, 0.12), Math.random() * ms); }

/* ---------- the clock ---------- */
let lastSec = null;
function tick() {
  const now = Date.now(), d = NY - now, cd = $('#cd'), lab = $('#cdLabel');
  if (d > 0) {
    const s = Math.ceil(d / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60, p = v => String(v).padStart(2, '0');
    cd.textContent = h >= 24 ? `${Math.floor(h / 24)}d ${p(h % 24)}:${p(m)}` : `${p(h)}:${p(m)}:${p(x)}`;
    lab.textContent = 'until 2027';
    if (s <= 10 && s !== lastSec && S.view === 'lane') bigCount(s);
    lastSec = s;
  } else {
    const day = Math.floor((now - NY) / 86400000) + 1;
    cd.textContent = '2027';
    lab.textContent = day <= 1 ? 'Happy New Year' : day <= 365 ? `Day ${day} of 2027` : 'See you in SoAC Niwas';
    if (!S.celebrated && day <= 1) celebrate();
  }
  $('#hudCd').innerHTML = `<b>${esc(cd.textContent)}</b><span>${esc(lab.textContent)}</span>`;
  if (W.api) W.api.setClock(cd.textContent, lab.textContent);
}
function bigCount(s) {
  const b = $('#big');
  b.textContent = s; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  blip(660, 0.15, 0.1);
}
function celebrate() {
  S.celebrated = true; ls.set('bt-cel', '1');
  if (S.view !== 'lane') goLane();
  storm(RM ? 6 : 40, 22000);
  const nm = myName();
  panel(`<div class="cel"><p class="cdl">SoAC Niwas</p><h2 class="y27">2027</h2><p class="celm">Happy New Year${nm ? ', ' + esc(nm) : ''}! Every light in SoAC Niwas is on for you.</p><div class="pf c"><button class="b ghost" type="button" data-x>Watch the fireworks</button><button class="b" type="button" id="celWish">Make a wish</button></div></div>`, 'celp');
  $('#celWish').onclick = () => { closePanel(); if (myHome()) { goHome(S.me.id); openPin(); } else openCheckin(false); };
  chime();
}

/* ---------- views ---------- */
function goHome(id) {
  S.view = 'home'; S.visit = id; S.fortFor = null;
  if (id && id === S.me.id) S.mail.mark = +ls.get(mailSeenKey()) || 0;
  $('#lane').hidden = true; $('#home').hidden = false; $('#home').scrollTop = 0;
  W.api?.active(false);
  renderAll(); pushPresence();
}
function goLane() {
  const from = S.visit;
  S.view = 'lane'; S.visit = null;
  $('#home').hidden = true; $('#lane').hidden = false;
  if (w3()) {
    W.api.active(true);
    syncWorld();
    const sp = from ? spotOf(from) : undefined;
    if (sp !== undefined) { W.api.placeOutside(sp); onPlaying(); }
  }
  sizeFx(); renderAll(); pushPresence();
  if (!w3()) $('#houses .mine')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function renderAll() {
  $('#studioBtn').hidden = !S.me.owner || !db;
  const b = $('#banner');
  b.hidden = !S.ro;
  if (S.ro) b.textContent = `You can look around, but this account can’t move in. Ask ${host()} if that’s a mistake.`;
  renderPresence();
  renderMailBadge();
  if (S.view === 'lane') { renderGate(); if (w3()) syncWorld(); else renderHouses(); renderNews(); } else renderHome();
  renderChat();
}
function renderPresence() {
  const el = $('#online'), ps = people();
  if (!room || !ps.length) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = ps.slice(0, 4).map(p => { const n = personName(p); return `<span class="face" style="--c:${faceCol(p)}" title="${esc(p.isMe ? n + ' (you)' : n)}">${esc(initial(n))}</span>`; }).join('') + `<span class="cnt">${ps.length} here</span>`;
}
/* how many have moved in: with a batch list, out of everyone on it */
function movedIn() {
  const lit = Object.keys(S.homes).length;
  if (!rosterOn()) return { lit, tot: 0, inR: lit };
  return { lit, tot: Object.keys(S.roster).length, inR: Object.values(S.homes).filter(h => S.roster[h.rk]).length };
}
function renderGate() {
  const mh = myHome(), can = canMove() || (!S.got.homes && !S.noDb && !S.ro), d3 = mode3d(), c2 = $('#cta2');
  $('#cta').textContent = mh ? (d3 ? 'Start exploring' : 'Go to my home') : can ? 'Move in' : 'Look around';
  if (d3) { c2.hidden = !(mh || can); c2.textContent = mh ? 'Go inside my home' : 'Look around first'; }
  else { c2.hidden = !GL; c2.textContent = 'Walk around in 3D'; }
  $('#gate').textContent = S.noDb ? 'SoAC Niwas can’t reach its server right now. Check your internet and reload the page.' : S.meta.note || 'Our batch’s town for 2027. Move in and name your house, pin your dreams, and leave letters and postcards at your friends’ homes.';
  $('#tip').textContent = d3 ? 'Walk around, visit friends, and tap the sky for fireworks. Everyone here sees them.' : 'Tap the sky to launch a firework. Everyone in SoAC Niwas sees it.';
  const m = movedIn();
  $('#meter').textContent = !S.got.homes ? '' : m.tot ? `${m.inR} of ${m.tot} moved in` : `${m.lit} home${m.lit === 1 ? '' : 's'} lit`;
}
function renderHouses() {
  const row = $('#houses');
  if (S.noDb) { row.innerHTML = cardPlot('Your home', 'Opens once you’re signed in'); return; }
  if (S.dbErr) { row.innerHTML = '<p class="wait">SoAC Niwas can’t be reached right now. Try again in a little while.</p>'; return; }
  if (!S.got.homes && !Object.keys(S.homes).length) { row.innerHTML = `<p class="wait">${S.slow ? 'SoAC Niwas is taking a while to answer…' : 'Lighting the lanterns…'}</p>`; return; }
  const pres = presenceIndex(), me = S.me.id;
  const items = layout().filter(it => it.id !== me).sort((a, b) => a.spot - b.spot);
  let html = myHome() ? cardHome(me, myHome(), pres) : !S.ro ? cardPlot('Your home?', 'Move in to build it') : '';
  html += items.map(it => cardHome(it.id, S.homes[it.id], pres)).join('');
  row.innerHTML = html;
  navState();
}
function navState() {
  const r = $('#houses'), over = r.scrollWidth > r.clientWidth + 4;
  $('#prevH').classList.toggle('off', !over); $('#nextH').classList.toggle('off', !over);
}
function cardHome(id, h, pres) {
  const mine = id === S.me.id, online = !mine && pres.online.has(id), inside = pres.inside[id] || 0;
  const hn = houseOf(h), st = mine ? (inside ? `Your home · ${inside} visiting` : 'Your home') : inside ? `${h.name} · ${inside} visiting` : online ? `${h.name} · online` : h.name;
  const label = (mine ? `${hn}, your home` : h.house ? `${hn}, ${h.name}’s home` : hn) + (online ? ', online now' : '');
  return `<button class="house${mine ? ' mine' : ''}" type="button" data-home="${esc(id)}" aria-label="${esc(label)}">${mine ? '<span class="you">You</span>' : ''}${houseSVG({ ...h, lit: true, open: online, inside })}<span class="nm">${online ? '<i class="live"></i>' : ''}${esc(hn)}</span><span class="st">${esc(st)}</span></button>`;
}
function cardPlot(nm, st) { return `<button class="house plot" type="button" data-plot="1" aria-label="Build your home">${plotSVG()}<span class="nm">${esc(nm)}</span><span class="st">${esc(st)}</span></button>`; }
function housesClick(e) {
  const b = e.target.closest('.house');
  if (!b) return;
  if (b.dataset.home) { goHome(b.dataset.home); return; }
  if (S.noDb) toast('SoAC Niwas can’t reach its server right now. Reload the page and try again.');
  else if (S.ro) toast(`This account can’t move in. Ask ${host()} if that’s a mistake.`);
  else openCheckin(false);
}
function scrollHouses(dir) { const r = $('#houses'); r.scrollBy({ left: dir * r.clientWidth * 0.8, behavior: RM ? 'auto' : 'smooth' }); }
function renderNews() {
  const ev = events().slice(0, 12), el = $('#news');
  const items = ev.length ? ev.map(e => `<span>${esc(e.t)}</span>`).join('') : `<span>${S.got.homes ? 'A quiet night in SoAC Niwas. Be the first to move in.' : 'Tuning in to SoAC Niwas…'}</span>`;
  const still = RM || ev.length < 2;
  const html = still ? items : items + items.replaceAll('<span>', '<span aria-hidden="true">');
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; el.classList.toggle('still', still); }
}
function ctaClick() {
  const mh = myHome(), d3 = mode3d();
  if (mh) { if (d3) playWorld(true); else goHome(S.me.id); return; }
  if (canMove()) { openCheckin(false); return; }
  if (!S.got.homes && !S.noDb && !S.ro) { toast('Still lighting the lanterns. One moment…'); return; }
  if (d3) { playWorld(false); return; }
  $('#houses').focus();
  scrollHouses(1);
}
function cta2Click() {
  if (!mode3d()) { setMode(true); return; }
  if (myHome()) goHome(S.me.id); else playWorld(false);
}

/* ---------- the 3D town (world.js draws it; this side feeds it and reacts) ---------- */
const GL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const W = { api: null, state: 'off', want: GL && ls.get('bt-view') !== '2d', snap: null };
const mode3d = () => W.want && W.state !== 'failed';
if (/[?&]debug\b/.test(location.search)) window.__yl = { W }; /* for testing only: ?debug lets the console reach the 3D town */
const w3 = () => mode3d() && !!W.api;
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = res; s.onerror = () => rej(new Error('could not load ' + src)); document.head.append(s); });
}
const LOADS = {}, THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js', KV = '?v=27';
function loadOnce(src) { return LOADS[src] || (LOADS[src] = loadScript(src).catch(e => { delete LOADS[src]; throw e; })); }
/* the character kit (avatar.js) for the studio, with three.js for its turntable when this screen draws 3D */
function ensureKit() {
  return (window.THREE || !GL ? Promise.resolve() : loadOnce(THREE_URL).catch(() => {})).then(() => window.AvatarKit || loadOnce(new URL('avatar.js' + KV, BASE).href));
}
function startWorld() {
  if (W.api || W.state === 'loading') return;
  W.state = 'loading';
  $('#lane').classList.add('w3d', 'loading');
  (window.THREE ? Promise.resolve() : loadOnce(THREE_URL))
    .then(() => Promise.all([window.AvatarKit || loadOnce(new URL('avatar.js' + KV, BASE).href), window.TownScenery || loadOnce(new URL('scenery.js' + KV, BASE).href), window.TownWorld || loadOnce(new URL('world.js' + KV, BASE).href)]))
    .then(() => {
      if (!window.TownWorld || !TownWorld.supported()) throw new Error('no 3D here');
      W.api = TownWorld.create($('#world'), worldHooks());
      W.state = 'on';
      if (W.snap) { W.api.restore(W.snap); W.snap = null; }
      $('#lane').classList.remove('loading');
      tick();
      setMode(W.want);
      if (W.api.isPlaying()) onPlaying();
    })
    .catch(e => {
      console.warn('3D town:', e);
      W.state = 'failed';
      $('#lane').classList.remove('w3d', 'loading', 'playing');
      toast('The 3D town couldn’t load here, so this is the simple view.');
      sizeFx(); renderAll();
    });
}
function setMode(on) {
  on = !!on && GL;
  W.want = on;
  ls.set('bt-view', on ? '3d' : '2d');
  if (on && W.state === 'failed') W.state = 'off';
  if (on && !W.api) { startWorld(); renderAll(); return; }
  const lane = $('#lane');
  lane.classList.toggle('w3d', on);
  lane.classList.toggle('playing', on && !!W.api?.isPlaying());
  W.api?.active(on && S.view === 'lane');
  if (!on) sizeFx();
  renderAll();
}
function onPlaying() { $('#lane').classList.add('playing'); }
/* Emotes: Hi (a wave with a bubble) and the four dances; everyone in the town sees them on your character */
function toggleEmotes(open) {
  const t = $('#emo');
  open = open ?? t.hidden;
  t.hidden = !open;
  $('#hDance').setAttribute('aria-expanded', String(open));
  if (open) { document.querySelector('.whint')?.classList.add('gone'); t.querySelector(`[data-emo="${W.api?.dancing() || 'wave'}"]`)?.focus({ preventScroll: true }); }
}
function emote(k, click) {
  if (!w3()) return;
  if (k === 'wave') W.api.wave(); else W.api.dance(k);
  onPlaying();
  toggleEmotes(false);
  if (click) $('#wcv').focus({ preventScroll: true });
}
let danceTold = false;
function onDance(name) {
  const b = $('#hDance');
  b.classList.toggle('on', !!name);
  b.querySelector('span').textContent = name || 'Emotes';
  b.setAttribute('aria-label', name ? `Emotes. Dancing: ${name}` : 'Emotes');
  for (const x of document.querySelectorAll('#emo [data-emo]')) x.classList.toggle('on', x.dataset.emo === name);
  if (!name) return;
  onPlaying();
  if (!danceTold) { danceTold = true; toast(`${name}! Everyone in the town sees you dance. Pick another move in Emotes${matchMedia('(pointer: coarse)').matches ? '' : ' or press G'}, or walk to stop.`, { ms: 5200 }); }
  else if (matchMedia('(max-width: 700px)').matches) toast(name, { ms: 1300 });
}
function playWorld(atHome) {
  if (!w3()) { toast('The town is still loading. One moment…'); return; }
  W.api.play(atHome ? spotOf(S.me.id) ?? null : null);
  onPlaying();
  $('#wcv').focus({ preventScroll: true });
}
function worldHooks() {
  return {
    enter: h => enterHouse(h),
    ride: on => { const b = $('#hFly'); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } const j = $('#hJump'); if (j) j.textContent = on ? 'Fly up' : 'Jump'; },
    tap: (h, d) => { if (d < 9) enterHouse(h); else { W.api.goTo(h.spot); onPlaying(); } },
    label: h => (h.mine ? 'Go inside your home' : `Visit ${h.name} · ${h.owner}`),
    fire: p => { if (room) room.emit('boom', p).catch(() => {}); },
    sound: (k, v) => { if (k === 'whistle') whistle(v); else if (k === 'pop') pop(v); },
    playing: onPlaying,
    dance: onDance,
    pos: mpSend,
    blocked: () => S.view !== 'lane' || !$('#ov').hidden
  };
}
function enterHouse(h) { if (h.home) goHome(h.home); }
/* Every home has its own plot on the avenue, picked at random when its owner moved in (homes/<id>/spot).
   If two people ever pick the same plot at the same moment, whoever moved in first keeps it and the other
   gets the first free one (and fixSpot saves that, so everyone agrees). */
let LAY = { sig: '', items: [] };
function layout() {
  const ids = Object.keys(S.homes), sig = ids.map(id => `${id}:${S.homes[id].spot}:${S.homes[id].at}`).join(',');
  if (sig === LAY.sig) return LAY.items;
  const order = ids.sort((a, b) => S.homes[a].at - S.homes[b].at || (a < b ? -1 : 1)), taken = new Set(), items = [], later = [];
  for (const id of order) { const sp = S.homes[id].spot; if (sp >= 0 && !taken.has(sp)) { taken.add(sp); items.push({ id, spot: sp }); } else later.push(id); }
  let n = 0;
  for (const id of later) { while (taken.has(n)) n++; taken.add(n); items.push({ id, spot: n }); }
  LAY = { sig, items };
  return items;
}
function spotOf(id) { const it = layout().find(x => x.id === id); return it ? it.spot : undefined; }
/* a random free plot for someone moving in now */
function newSpot() {
  const used = new Set(layout().map(it => it.spot)), cap = Math.max(CAP, used.size + 8), free = [];
  for (let i = 0; i < cap; i++) if (!used.has(i)) free.push(i);
  return free.length ? free[rnd(free.length)] : cap;
}
function syncWorld() {
  if (!w3()) return;
  const pres = presenceIndex(), me = S.me.id, mh = myHome();
  W.api.setHouses(layout().map(it => {
    const h = S.homes[it.id], mine = it.id === me, online = !mine && pres.online.has(it.id), inside = pres.inside[it.id] || 0;
    const sub = mine ? (inside ? `Your home · ${inside} inside` : 'Your home') : inside ? `${h.name} · ${inside} inside` : h.name;
    return { key: 'h:' + it.id, spot: it.spot, home: it.id, name: houseOf(h), owner: h.name, sub, dot: !mine && (online || inside > 0), wall: h.wall, roof: h.roof, door: h.door, rs: h.rs, wrapped: false, mine, open: online || inside > 0 };
  }));
  W.api.setMe({ name: myName() || 'You', shirt: mh?.wall || '#8fc3ff', scarf: mh?.roof || '#ff5f8f', av: mh?.av || '', lk: mh?.lk || '', spot: me ? spotOf(me) ?? null : null });
  for (const uid of Object.keys(CROWD.peers)) mpApply(uid);
}
function openFriends() {
  const pres = presenceIndex(), me = S.me.id, d3 = w3();
  const rows = layout().map(it => {
    const h = S.homes[it.id], mine = it.id === me, inside = pres.inside[it.id] || 0, online = !mine && pres.online.has(it.id);
    const hn = houseOf(h);
    return { it, name: h.name, hn, c: h.wall, rank: mine ? 0 : online ? 1 : 2, st: `${hn} · ${mine ? 'you live here' : inside ? `${inside} visiting now` : online ? 'online now' : h.word ? `“${h.word}”` : 'moved in'}` };
  });
  if (rosterOn()) {
    const inR = new Set(Object.values(S.homes).map(h => h.rk));
    for (const [k, n] of Object.entries(S.roster)) if (!inR.has(k)) rows.push({ it: null, name: n, hn: '', c: '#2b4a53', rank: 3, st: 'Hasn’t moved in yet' });
  }
  rows.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  const lit = rows.filter(r => r.rank < 3).length, wait = rows.length - lit;
  panel(`<h2>Friends in SoAC Niwas</h2><p>${lit} moved in${wait ? `, ${wait} still to come` : ''}.</p><input id="frQ" class="srch" type="search" placeholder="Find a friend or a house" aria-label="Find a friend or a house" autocomplete="off"><ul class="invs fr" id="frL">${rows.map(r => `<li data-n="${esc(norm(r.name + ' ' + r.hn))}"><div class="frw"><span class="face" style="--c:${esc(r.c)}">${esc(initial(r.name))}</span><div class="ivn"><b>${esc(r.name)}</b><span>${esc(r.st)}</span></div></div><div class="iva">${r.it && d3 ? `<button class="b ghost sm" type="button" data-go="${r.it.spot}">Go there</button>` : ''}${r.it ? `<button class="b ghost sm" type="button" data-visit="${esc(r.it.id)}">Visit</button>` : ''}</div></li>`).join('')}</ul><p class="note" id="frNone" hidden>No friend or house by that name yet.</p>`, 'studio');
  const q = $('#frQ');
  q.oninput = () => {
    const n = norm(q.value);
    let any = false;
    for (const li of $('#frL').children) { const on = !n || li.dataset.n.includes(n); li.hidden = !on; any = any || on; }
    $('#frNone').hidden = any;
  };
  $('#panel').onclick = e => {
    const g = e.target.closest('[data-go]');
    if (g && w3()) { closePanel(); W.api.goTo(+g.dataset.go); onPlaying(); $('#wcv').focus({ preventScroll: true }); return; }
    const v = e.target.closest('[data-visit]');
    if (v) { closePanel(); goHome(v.dataset.visit); }
  };
}
function hudHome() {
  if (!myHome()) { if (canMove()) openCheckin(false); else toast(S.ro ? `This account can’t move in. Ask ${host()} if that’s a mistake.` : 'Move in first to get a home.'); return; }
  const sp = spotOf(S.me.id);
  if (w3() && sp !== undefined) { W.api.goTo(sp); onPlaying(); $('#wcv').focus({ preventScroll: true }); } else goHome(S.me.id);
}

/* ---------- inside a home ---------- */
function renderHome() {
  const id = S.visit, h = S.homes[id], mine = !!id && id === S.me.id;
  if (!h) {
    $('#hName').textContent = S.got.homes ? 'Nobody lives here yet' : 'Opening the door…';
    for (const s of ['#hTag', '#hHere', '#hActs', '#pins', '#favs', '#cards']) $(s).innerHTML = '';
    for (const s of ['#hWord', '#letterS', '#capS', '#addPin', '#addCard', '#addLetter']) $(s).hidden = true;
    return;
  }
  $('#home').style.setProperty('--wall', h.wall);
  $('#hName').textContent = houseOf(h);
  $('#hTag').textContent = mine ? `Welcome home, ${h.name}. Everything here is yours to fill. Friends can drop by, cheer your dreams and leave you letters.` : `${h.name} lives here. Wander in, cheer a dream, or leave a letter or a postcard.`;
  const w = $('#hWord');
  w.hidden = !h.word; w.textContent = h.word;
  renderHere();
  const can = canMove(), mh = !!myHome();
  $('#hActs').innerHTML = mine
    ? '<button class="b ghost" type="button" data-act="edit">Redecorate</button>'
    : can && mh ? '<button class="b" type="button" data-act="letter">Write a letter</button><button class="b rose" type="button" data-act="card">Send a postcard</button><button class="b ghost" type="button" data-act="knock">Knock on the door</button>'
      : can ? '<button class="b" type="button" data-act="movein">Move in to leave a letter</button>' : '';
  $('#addPin').hidden = !mine;
  $('#addCard').hidden = $('#addLetter').hidden = mine || !can || !mh;
  $('#pcH').textContent = mine ? 'Your mailbox' : 'Letters and postcards';
  $('#favH').textContent = mine ? 'Things you love' : `Things ${h.name} loves`;
  renderPins(h, id, mine);
  renderDesk(mine);
  renderCapsule(mine);
  if (S.fortFor !== id) { S.fortFor = id; renderFortune(h, mine); }
  renderFavs(h, mine);
  renderMail(id, h, mine);
}
function renderHere() {
  const el = $('#hHere');
  if (S.view !== 'home') return;
  const inside = people().filter(p => !p.isMe && p.presence?.at === 'h:' + S.visit);
  if (!inside.length) { el.innerHTML = ''; return; }
  const n = inside.map(personName);
  const txt = n.length === 1 ? `${n[0]} is here` : n.length === 2 ? `${n[0]} and ${n[1]} are here` : `${n.length} neighbours are here`;
  el.innerHTML = inside.slice(0, 5).map(p => `<span class="face" style="--c:${faceCol(p)}">${esc(initial(personName(p)))}</span>`).join('') + `<span>${esc(txt)}</span>`;
}
function cheersFor(home, pid) { const k = home + '~' + pid; return Object.keys(S.homes).filter(u => S.homes[u].cheers[k]); }
function renderPins(h, id, mine) {
  const list = Object.entries(h.pins).sort((a, b) => a[1].at - b[1].at), el = $('#pins');
  if (!list.length) {
    el.innerHTML = mine
      ? '<div class="empty"><span>Your board is waiting for its first dream.</span><button class="b" type="button" data-act="pin">Pin a dream</button></div>'
      : `<div class="empty"><span>${esc(h.name)} hasn’t pinned a dream yet. A postcard might nudge them.</span></div>`;
    return;
  }
  const me = S.me.id;
  el.innerHTML = list.map(([pid, p]) => {
    const c = catOf(p.c), fans = cheersFor(id, pid), on = !!me && fans.includes(me);
    const who = fans.map(nameOf).join(', ');
    const btns = mine
      ? `<button class="mini" type="button" data-act="done" data-pin="${esc(pid)}">${p.done ? 'Not yet' : 'Did it!'}</button><button class="mini" type="button" data-act="rm" data-pin="${esc(pid)}">Remove</button>`
      : canMove() ? `<button class="mini${on ? ' on' : ''}" type="button" data-act="cheer" data-pin="${esc(pid)}" aria-pressed="${on}">${on ? 'Cheered' : 'Cheer'}</button>` : '';
    return `<article class="pin${p.done ? ' done' : ''}" style="--pc:${c[2]};--r:${rot(pid)}deg" data-pin="${esc(pid)}"><span class="cat">${esc(c[1])}</span><p>${esc(p.t)}</p><div class="pa">${btns}<span class="cc" title="${esc(who)}">${fans.length ? `${fans.length} cheer${fans.length > 1 ? 's' : ''}` : ''}</span></div></article>`;
  }).join('');
}
/* the host's own home has a desk: how many have moved in, and any reports to look at */
function renderDesk(mine) {
  const el = $('#letterS');
  if (!(mine && S.me.owner)) { el.hidden = true; el.innerHTML = ''; return; }
  const m = movedIn(), rep = Object.keys(S.reports).length;
  el.hidden = false;
  el.innerHTML = `<h2>Host’s desk</h2>${envelopeSVG(false)}<p>${m.tot ? `${m.inR} of ${m.tot} on the batch list moved in.` : `${m.lit} home${m.lit === 1 ? '' : 's'} lit. Add the batch list in Host studio so everyone finds their name.`}${rep ? ` ${rep} report${rep === 1 ? '' : 's'} to look at.` : ''}</p><button class="b ghost" type="button" data-act="studio">Open host studio</button>`;
}
function renderCapsule(mine) {
  const el = $('#capS');
  el.hidden = !mine || !S.me.id;
  if (el.hidden) return;
  const c = S.capsule;
  if (c === undefined) { el.innerHTML = '<h2>Time capsule</h2><p>Checking the jar…</p>'; return; }
  if (!c) { el.innerHTML = `<h2>Time capsule</h2>${jarSVG(false)}<p>Write to the you of 31 December 2027. It stays sealed until then, and only you can read it.</p><button class="b ghost" type="button" data-act="cap">Write to future you</button>`; return; }
  const days = Math.ceil((OPEN - Date.now()) / 86400000);
  el.innerHTML = days > 0
    ? `<h2>Time capsule</h2>${jarSVG(true)}<p>Sealed on ${esc(new Date(c.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }))}. It opens in ${days} day${days === 1 ? '' : 's'}.</p>`
    : `<h2>Time capsule</h2>${jarSVG(true)}<p>It’s time. Your note from a year ago is ready.</p><button class="b" type="button" data-act="capread">Open your capsule</button>`;
}
function renderFortune(h, mine) {
  $('#fortS').innerHTML = `<h2>Fortune cookie</h2><button class="cookieb" type="button" data-act="fortune" aria-label="Crack the fortune cookie"><span id="cookie">${cookieSVG()}</span></button><p id="fortT">Tap to crack one open for ${mine ? 'yourself' : esc(h.name)}.</p>`;
}
/* a favourite song on someone's shelf plays if anyone put it on the board with a link */
function favSong(t) {
  const n = norm(t);
  if (n.length < 2) return null;
  return playable().find(s => { const m = norm(s.t); return m === n || (m.length >= 4 && n.includes(m)); }) || null;
}
function favPlay(t) {
  const s = favSong(t);
  return s ? `<button class="spl" type="button" data-act="favplay" data-sp="${esc(s.uid + '~' + s.sid)}">${PLAY_SVG}Play it</button>` : '';
}
function renderFavs(h, mine) {
  const items = FAVS.filter(([k]) => h.favs[k]).map(([k, label]) => `<figure class="fav"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[k]}</svg><figcaption><b>${esc(label)}</b><span>${esc(h.favs[k])}</span>${k === 'song' ? favPlay(h.favs[k]) : ''}</figcaption></figure>`);
  $('#favs').innerHTML = items.length ? items.join('') : `<p class="shelfNote">${mine ? 'Your shelf is bare. Redecorate to add the things you love.' : 'Nothing on the shelf yet.'}</p>`;
}
const MAILBOX_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="20" width="44" height="30" rx="5" fill="#f4e4c8"/><path d="M10 24l22 15 22-15" fill="none" stroke="#c9ab86" stroke-width="3"/><rect x="40" y="8" width="5" height="20" rx="1" fill="#c2385a"/><rect x="40" y="8" width="13" height="8" rx="1" fill="#ff5f8f"/><rect x="29" y="50" width="6" height="10" fill="#7a4a2b"/></svg>';
function renderMail(id, h, mine) {
  const el = $('#cards');
  if (!h) { el.innerHTML = ''; return; }
  if (!mine) {
    el.innerHTML = `<div class="mailbox">${MAILBOX_SVG}<p>What you leave here is private: only ${esc(h.name)} can read it in SoAC Niwas. A letter is signed with your name. A postcard isn’t.</p></div>`;
    return;
  }
  if (!S.mail.got) { el.innerHTML = '<p class="wallNote">Opening your mailbox…</p>'; return; }
  const list = mailList(), mark = S.mail.mark || 0;
  markMailSeen();
  const btns = m => `<div class="pcb">${S.mail.rep.has(m.id) ? '<span class="rpd">Reported</span>' : `<button class="mini" type="button" data-act="mrep" data-m="${esc(m.id)}">Report</button>`}<button class="mini" type="button" data-act="mrm" data-m="${esc(m.id)}">Remove</button></div>`;
  const nw = m => (m.at > mark ? '<i class="nw">New</i>' : '');
  el.innerHTML = list.length
    ? list.map(m => m.k === 'p'
      ? `<article class="pc" style="--r:${rot(m.id)}deg">${nw(m)}<div class="stamp">${stampSVG(m.s)}</div><p class="pct">${esc(m.t)}</p><div class="pcf"><p class="from">From someone in SoAC Niwas</p>${btns(m)}</div></article>`
      : `<article class="pc lt" style="--r:${rot(m.id)}deg">${nw(m)}<button class="ltb" type="button" data-act="mopen" data-m="${esc(m.id)}"><span class="lth">A letter from ${esc(S.homes[m.f]?.name || m.n)}</span><span class="ltp">${esc(short(m.t, 110))}</span><span class="ltm">${esc(when(m.at))} · Read it</span></button><div class="pcf"><span></span>${btns(m)}</div></article>`).join('')
    : '<p class="wallNote">Nothing here yet. When a friend leaves you a letter or a postcard, it lands here, and only you can read it.</p>';
}
function homeAct(act, b) {
  const id = S.visit, h = S.homes[id];
  if (!h && act !== 'back') return;
  switch (act) {
    case 'pin': openPin(); break;
    case 'edit': openCheckin(true); break;
    case 'cap': openCapsule(); break;
    case 'capread': showLetter(S.capsule?.t || '', 'You, a year ago'); break;
    case 'letter': openLetterTo(id); break;
    case 'card': openCard(id); break;
    case 'knock': knock(id); break;
    case 'movein': openCheckin(false); break;
    case 'studio': openStudio('people'); break;
    case 'friends': openFriends(); break;
    case 'fortune': crackFortune(h); break;
    case 'favplay': playKey(b.dataset.sp); break;
    case 'done': togglePinDone(b.dataset.pin); break;
    case 'rm': removePin(b); break;
    case 'cheer': cheer(id, b.dataset.pin); break;
    case 'mopen': readLetter(b.dataset.m); break;
    case 'mrm': removeMail(b); break;
    case 'mrep': reportMail(b.dataset.m); break;
    case 'back': goLane(); break;
  }
}

/* ---------- saving ---------- */
let wq = Promise.resolve();
function save(fn, quiet) {
  const run = async () => {
    try { return await fn(); } catch (e) {
      if (e && e.code === 'unavailable') { await sleep(500 + Math.random() * 900); return fn(); }
      throw e;
    }
  };
  const p = wq.then(run);
  wq = p.catch(() => {});
  return p.catch(e => { if (!quiet) writeErr(e); throw e; });
}
function writeErr(e) {
  const c = e && e.code;
  if (c === 'permission_denied' || c === 'invalid_argument') toast(S.ro ? `This account can’t save here. Ask ${host()} if that’s a mistake.` : 'SoAC Niwas didn’t accept that. Reload the page and try again.');
  else if (c === 'quota_exceeded') toast('SoAC Niwas is out of space. Ask the host to tidy up.');
  else if (c === 'resource_exhausted') toast('Too many changes at once. Try again in a moment.');
  else toast('That didn’t save. Check your connection and try again.');
}
function patchMine(data) {
  if (!db || !S.me.id || !myHome()) return Promise.reject(new Error('no home'));
  return save(() => db.doc('homes/' + S.me.id).update(data));
}
function togglePinDone(pid) {
  const p = myHome()?.pins[pid];
  if (!p) return;
  patchMine({ pins: { [pid]: { done: p.done ? 0 : Date.now() } } }).then(() => { if (!p.done) { sparkleSnd(); toast('Look at you go. Marked as done.'); } }).catch(() => {});
}
function removePin(b) {
  if (b.dataset.sure !== '1') {
    b.dataset.sure = '1'; b.textContent = 'Sure?';
    setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Remove'; } }, 3000);
    return;
  }
  patchMine({ pins: { [b.dataset.pin]: null } }).catch(() => {});
}
function cheer(home, pid) {
  if (!myHome()) { toast('Move in first so your cheer has a name on it.', canMove() ? { act: 'Move in', fn: () => openCheckin(false) } : {}); return; }
  const key = home + '~' + pid, on = !!myHome().cheers[key];
  patchMine({ cheers: { [key]: on ? null : Date.now() } }).catch(() => {});
  if (!on) { sparkleSnd(); popPin(pid); if (room) room.emit('cheer', { home, pin: pid }).catch(() => {}); }
}
function knock(id) {
  if (!member()) { toast('Move in first so they know who’s knocking.', canMove() ? { act: 'Move in', fn: () => openCheckin(false) } : {}); return; }
  const now = Date.now();
  if (now - S.lastKnock < 3000) return;
  S.lastKnock = now;
  knockSnd(); knockAnim('');
  if (room) room.emit('knock', { to: id }).catch(() => {});
  const online = presenceIndex().online.has(id);
  toast(online ? `${nameOf(id)} is online and heard you knock.` : `${nameOf(id)} isn’t around right now. A letter will wait for them.`, online || !myHome() ? {} : { act: 'Write one', fn: () => openLetterTo(id) });
}
function knockAnim(who) {
  const b = document.createElement('div');
  b.className = 'knockb'; b.textContent = who ? `${who}: knock knock!` : 'Knock knock!';
  document.body.append(b);
  setTimeout(() => b.remove(), 1900);
  if (who) knockSnd();
}
function popPin(pid) {
  if (!pid) return;
  const el = $('#pins').querySelector(`.pin[data-pin="${CSS.escape(pid)}"]`);
  if (!el) return;
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}
function crackFortune(h) {
  const opts = Object.entries(FAVFORT).filter(([k]) => h.favs[k]).map(([k, fn]) => fn(h.favs[k]));
  const pool = opts.length && Math.random() < 0.5 ? opts : FORTUNES;
  let f = pool[Math.floor(Math.random() * pool.length)];
  if (pool.length > 1 && f === S.lastFortune) f = pool[(pool.indexOf(f) + 1) % pool.length];
  S.lastFortune = f;
  const el = $('#fortT');
  el.textContent = f; el.classList.remove('slip'); void el.offsetWidth; el.classList.add('slip');
  const ck = $('#cookie');
  ck.classList.remove('crack'); void ck.offsetWidth; ck.classList.add('crack');
  sparkleSnd();
}

/* ---------- panels ---------- */
let lastFocus = null;
function panel(html, cls = '') {
  const ov = $('#ov'), P = $('#panel');
  if (ov.hidden) lastFocus = document.activeElement;
  P.onclick = null;
  P.className = 'panel ' + cls;
  P.innerHTML = `<button class="x" type="button" data-x aria-label="Close">×</button>${html}`;
  ov.className = 'ov' + (cls === 'celp' ? ' clear' : '');
  ov.hidden = false; P.scrollTop = 0; $('#app').inert = true;
  requestAnimationFrame(() => { const f = P.querySelector('input[type=text],textarea') || P.querySelector('button:not(.x)'); if (f) f.focus({ preventScroll: true }); });
}
function closePanel() {
  $('#ov').hidden = true; $('#app').inert = false;
  const P = $('#panel'); P.innerHTML = ''; P.onclick = null;
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  lastFocus = null;
}
function toast(msg, opt = {}) {
  const box = $('#toasts'), t = document.createElement('div'), s = document.createElement('span');
  t.className = 'toast'; s.textContent = msg; t.append(s);
  if (opt.act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = opt.act; b.onclick = () => { t.remove(); opt.fn(); }; t.append(b); }
  box.append(t);
  while (box.children.length > 3) box.firstChild.remove();
  const ms = opt.ms || 5200;
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 400);
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* ---------- moving in: everyone is signed in already (fire.js), so this is your name, your character and your house ---------- */
function openCheckin(edit) {
  if (S.noDb || !db) { toast('SoAC Niwas can’t reach its server right now. Reload the page and try again.'); return; }
  if (!S.me.id) { toast('SoAC Niwas can’t tell who you are yet. Give it a second and try again.'); return; }
  if (S.ro) { toast(`This account can’t move in. Ask ${host()} if that’s a mistake.`); return; }
  const h = myHome();
  if (!edit && h) { goHome(S.me.id); return; }
  if (!S.ci || S.ci.edit !== !!edit) {
    const g = h ? { name: h.name, rk: h.rk, q: '' } : guessName();
    S.ci = {
      step: 0, edit: !!edit, name: g.name, rk: g.rk, q: g.q || g.name, av: h?.av || '', lk: h?.lk || '',
      wall: h?.wall || WALLS[Math.floor(Math.random() * WALLS.length)][0], roof: h?.roof || ROOFS[Math.floor(Math.random() * ROOFS.length)][0],
      door: h?.door || DOORS[0][0], rs: h?.rs || 'gable', house: h?.house || '', word: h?.word || '', favs: { ...(h?.favs || {}) }, dream: '', dc: 'travel'
    };
  }
  S.ciShown = true;
  renderCI();
}
/* your sign-in name, matched to the batch list when there is one */
function guessName() {
  const full = S.me.name === 'Friend' ? '' : clip(S.me.name, 30);
  if (!rosterOn()) return { name: full, rk: '' };
  const me = S.me.id, ent = Object.entries(S.roster).filter(([k]) => !S.claims[k] || S.claims[k] === me);
  let hit = ent.find(([k]) => k === nkey(full));
  if (!hit && full) { const f = nkey(full.split(' ')[0]), c = ent.filter(([, v]) => nkey(v.split(' ')[0]) === f); if (c.length === 1) hit = c[0]; }
  return hit ? { name: hit[1], rk: hit[0], q: hit[1] } : { name: '', rk: '', q: full.split(' ')[0] || '' };
}
function swatches(k, label, list) {
  return `<p class="lbl">${label}</p><div class="sw" role="group" aria-label="${label}">${list.map(([c, n]) => `<button type="button" class="swc${S.ci[k] === c ? ' on' : ''}" style="--c:${c}" data-k="${k}" data-v="${c}" aria-label="${n}" aria-pressed="${S.ci[k] === c}"></button>`).join('')}</div>`;
}
/* little portraits of the two characters, in the colours of your house */
function avSVG(v, shirt, scarf) {
  const S1 = col(shirt, '#8fc3ff'), S2 = col(scarf, '#ff5f8f'), skin = '#d9a066', hair = '#24170f', ink = '#1a1410';
  const face = `<rect x="18" y="12" width="28" height="27" rx="5" fill="${skin}"/><rect x="24" y="22" width="4" height="6" rx="1" fill="${ink}"/><rect x="36" y="22" width="4" height="6" rx="1" fill="${ink}"/><rect x="29" y="32" width="6" height="2" rx="1" fill="${ink}"/>`;
  const shoes = '<rect x="19" y="76" width="11" height="5" rx="2" fill="#1b1b22"/><rect x="34" y="76" width="11" height="5" rx="2" fill="#1b1b22"/>';
  const body = v === 'girl'
    ? `<rect x="13" y="6" width="38" height="44" rx="7" fill="${hair}"/><rect x="21" y="64" width="8" height="13" fill="#2d3b5e"/><rect x="35" y="64" width="8" height="13" fill="#2d3b5e"/>${shoes}<rect x="10" y="43" width="7" height="17" rx="3" fill="${S1}"/><rect x="47" y="43" width="7" height="17" rx="3" fill="${S1}"/><rect x="10" y="58" width="7" height="5" rx="2" fill="${skin}"/><rect x="47" y="58" width="7" height="5" rx="2" fill="${skin}"/><path d="M20 41h24l9 26H11z" fill="${S1}"/><rect x="19" y="40" width="26" height="5" rx="2" fill="${S2}"/>${face}<rect x="17" y="8" width="30" height="9" rx="4" fill="${hair}"/><rect x="21" y="29" width="5" height="2.6" rx="1.2" fill="#ff8fa3"/><rect x="38" y="29" width="5" height="2.6" rx="1.2" fill="#ff8fa3"/><path d="M45 8 38 4v8zM45 8l7-4v8z" fill="${S2}"/><circle cx="45" cy="8" r="2.2" fill="${S2}"/>`
    : `<rect x="21" y="58" width="9" height="19" fill="#2d3b5e"/><rect x="34" y="58" width="9" height="19" fill="#2d3b5e"/>${shoes}<rect x="10" y="42" width="7" height="17" rx="3" fill="${S1}"/><rect x="47" y="42" width="7" height="17" rx="3" fill="${S1}"/><rect x="10" y="57" width="7" height="5" rx="2" fill="${skin}"/><rect x="47" y="57" width="7" height="5" rx="2" fill="${skin}"/><rect x="17" y="40" width="30" height="21" rx="3" fill="${S1}"/><rect x="16" y="39" width="32" height="5" rx="2" fill="${S2}"/>${face}<path d="M17 19v-7q0-6 6-6h18q6 0 6 6v7h-4l-1-6H23l-2 6z" fill="${hair}"/><path d="M28 6q6-4 13 1l-2 4h-9z" fill="${hair}"/>`;
  return `<svg viewBox="0 0 64 84" aria-hidden="true"><ellipse cx="32" cy="81" rx="19" ry="3" fill="#000" opacity=".3"/>${body}</svg>`;
}
function avPicker(sel, shirt, scarf, k = 'av') {
  return `<div class="avs" role="group" aria-label="Character">${AVS.map(([v, n]) => `<button type="button" class="avc${sel === v ? ' on' : ''}" data-k="${k}" data-v="${v}" aria-pressed="${sel === v}">${avSVG(v, shirt, scarf)}<span>${n}</span></button>`).join('')}</div>`;
}
function chips(k, sel, list) { return `<div class="seg">${list.map(([v, n, c]) => `<button type="button" class="chip${sel === v ? ' on' : ''}"${c ? ` style="--cc:${c}"` : ''} data-k="${k}" data-v="${v}" aria-pressed="${sel === v}">${esc(n)}</button>`).join('')}</div>`; }
/* the character studio (avatar.js): body, skin, hair, outfit, glasses, goggles, hats and extras, saved as one short code */
function mountStudio(el, st) {
  if (!el) return;
  ensureKit().then(() => {
    if (!el.isConnected || !window.AvatarKit) return;
    AvatarKit.studio(el, { code: st.lk, av: st.av, shirt: st.wall, scarf: st.roof, fresh: !st.lk && !st.av, onChange: (code, av) => { st.lk = code; st.av = av; } });
  }).catch(() => { if (el.isConnected) el.innerHTML = '<p class="note">The wardrobe couldn’t open here. You get a starter look for now; change it later with the Look button.</p>'; });
}
/* the Look button: dress up your character any time, and everyone in town sees the change */
function openLook() {
  const h = myHome();
  if (!h) { openCheckin(false); return; }
  const st = { lk: h.lk, av: h.av, wall: h.wall, roof: h.roof };
  panel(`<h2>Your look</h2><p>Dress up your character: hair, outfit, glasses, goggles and more. Everyone in town sees the change.</p><div id="lkStudio"><p class="note">Opening the wardrobe…</p></div><p class="msg" id="lkMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b" type="button" id="lkSave">Save my look</button></div>`, 'ci');
  mountStudio($('#lkStudio'), st);
  $('#lkSave').onclick = async () => {
    const btn = $('#lkSave'), id = S.me.id;
    if (!AKV(st.lk)) { $('#lkMsg').textContent = 'The wardrobe is still opening. Give it a second.'; return; }
    btn.disabled = true; btn.textContent = 'Saving…';
    try { await save(() => db.multi({ [`homes/${id}/lk`]: st.lk, [`homes/${id}/av`]: st.av, [`homes/${id}/upd`]: Date.now() }), true); }
    catch { if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Try again'; $('#lkMsg').textContent = 'Couldn’t reach SoAC Niwas. Try again.'; } return; }
    if (!btn.isConnected) return;
    closePanel(); toast('Looking good! Everyone in town sees your new look.');
  };
}
function renderCI() {
  const ci = S.ci, last = ci.edit ? 3 : 4;
  ci.step = Math.max(0, Math.min(last, ci.step | 0));
  ci.ros = rosterOn();
  /* the name you typed, or your sign-in name, is exactly one on the list: pick it for you */
  if (ci.ros && !ci.rk && !ci.edit) { const k = nkey(ci.q || ci.name); if (S.roster[k] && !(S.claims[k] && S.claims[k] !== S.me.id)) { ci.rk = k; ci.q = S.roster[k]; } }
  const dots = `<div class="dots" role="img" aria-label="Step ${ci.step + 1} of ${last + 1}">${Array.from({ length: last + 1 }, (_, i) => `<i class="${i <= ci.step ? 'on' : ''}"></i>`).join('')}</div>`;
  let body;
  if (ci.step === 0) {
    const h = myHome(), fixed = ci.edit && ci.ros && h;
    const who = fixed ? `<p class="lbl">Your name</p><p><b>${esc(h.name)}</b></p><p class="note">It comes from the batch list. Ask ${esc(host())} if it needs fixing.</p>`
      : ci.ros ? `<label for="ciQ">Find your name</label><input id="ciQ" type="text" maxlength="30" autocomplete="off" spellcheck="false" placeholder="Start typing your name" value="${esc(ci.q || '')}"><div id="ciMatch" class="mlist"></div><p class="note">Not on the list? Ask ${esc(host())} to add you.</p>`
        : `<label for="ciName">Your name</label><input id="ciName" type="text" maxlength="30" autocomplete="name" value="${esc(ci.name)}"><div id="ciMatch"></div><p class="note">The name your batch knows you by. Each name can be taken only once.</p>`;
    body = `<h2>${ci.edit ? 'Your name' : 'Who’s moving in?'}</h2><p>${ci.edit ? 'Change how you show up in SoAC Niwas.' : ci.ros ? 'Find your name on the batch list. Next, you dress up your character and name your house.' : 'Tell everyone who you are. Next, you dress up your character and name your house.'}</p>${who}`;
  } else if (ci.step === 1) {
    body = `<h2>${ci.edit ? 'Your character' : 'Make your character'}</h2><p>Pick your hair, outfit, glasses, goggles and more. This is who walks around the town as you, and you can change it any time with the Look button.</p><div id="ciStudio"><p class="note">Opening the wardrobe…</p></div>`;
  } else if (ci.step === 2) {
    body = `<h2>${ci.edit ? 'Your house' : 'Name and build your house'}</h2><label for="ciHouse">Name your house</label><input id="ciHouse" type="text" maxlength="30" autocomplete="off" placeholder="Like “The Lantern Loft”" value="${esc(ci.house)}"><p class="note">It goes on the sign above your door for the whole batch to see. Call it anything you like.</p><div class="ciGrid"><div class="prev" id="ciPrev">${houseSVG({ ...ci, lit: true })}</div><div>${swatches('wall', 'Walls', WALLS)}<p class="lbl">Roof shape</p>${chips('rs', ci.rs, RS)}${swatches('roof', 'Roof', ROOFS)}${swatches('door', 'Door', DOORS)}</div></div><label for="ciWord">Your word for 2027</label><input id="ciWord" type="text" maxlength="18" placeholder="Bloom" value="${esc(ci.word)}"><p class="note">One word you want the year to feel like. It glows on your wall.</p>`;
  } else if (ci.step === 3) {
    body = `<h2>Fill your shelves</h2><p>Each answer becomes a little thing on your shelf. Skip any you like.</p>${FAVS.map(([k, label, ph]) => `<label for="ci_${k}">${esc(label)}</label><input id="ci_${k}" type="text" maxlength="60" placeholder="${esc(ph)}" value="${esc(ci.favs[k] || '')}">`).join('')}`;
  } else {
    body = `<h2>Pin your first dream</h2><p>One thing you want 2027 to hold. You can pin more once you’re inside.</p><label for="ciDream">Your dream</label><textarea id="ciDream" rows="3" maxlength="140" placeholder="Learn to swim before the monsoon">${esc(ci.dream)}</textarea><p class="lbl">What kind of dream?</p>${chips('dc', ci.dc, CATS)}`;
  }
  const next = ci.step === last ? (ci.edit ? 'Save changes' : 'Move in') : 'Next';
  const out = WEB && ci.step === 0 ? `<button class="linkb" type="button" id="ciOut">${ci.edit ? 'Sign out of SoAC Niwas' : 'Not you? Sign out'}</button>` : '';
  panel(`${dots}${body}<p class="msg" id="ciMsg" role="status"></p><div class="pf">${ci.step > 0 ? '<button class="b ghost" type="button" id="ciBack">Back</button>' : '<span></span>'}<button class="b" type="button" id="ciNext">${next}</button></div>${out}`, 'ci');
  wireCI();
}
function wireCI() {
  mountStudio($('#ciStudio'), S.ci);
  const ci = S.ci, P = $('#panel'), nm = $('#ciName'), q = $('#ciQ');
  if (nm) { nm.oninput = () => { ci.name = nm.value; showMatches(); }; nm.onkeydown = e => { if (e.key === 'Enter') nextCI(); }; }
  if (q) {
    q.oninput = () => { ci.q = q.value; const v = ci.rk && S.roster?.[ci.rk]; if (v && !norm(v).includes(norm(q.value))) ci.rk = ''; showMatches(); };
    q.onkeydown = e => {
      if (e.key !== 'Enter') return;
      const open = P.querySelectorAll('[data-rk]:not([disabled])');
      if (!ci.rk && open.length === 1) pickName(open[0].dataset.rk); else nextCI();
    };
  }
  showMatches();
  const hs = $('#ciHouse'); if (hs) { hs.oninput = () => { ci.house = hs.value; $('#ciMsg').textContent = ''; }; hs.onkeydown = e => { if (e.key === 'Enter') nextCI(); }; }
  const wd = $('#ciWord'); if (wd) wd.oninput = () => { ci.word = wd.value; };
  for (const [k] of FAVS) { const f = $('#ci_' + k); if (f) f.oninput = () => { ci.favs[k] = f.value; }; }
  const dr = $('#ciDream'); if (dr) dr.oninput = () => { ci.dream = dr.value; };
  P.onclick = e => {
    const r = e.target.closest('[data-rk]');
    if (r) { if (!r.disabled) pickName(r.dataset.rk); return; }
    const b = e.target.closest('[data-k]');
    if (!b) return;
    ci[b.dataset.k] = b.dataset.v;
    if (b.dataset.k === 'av') $('#ciMsg').textContent = '';
    for (const x of P.querySelectorAll(`[data-k="${b.dataset.k}"]`)) { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }
    const pv = $('#ciPrev'); if (pv) pv.innerHTML = houseSVG({ ...ci, lit: true });
  };
  $('#ciNext').onclick = nextCI;
  const bk = $('#ciBack'); if (bk) bk.onclick = () => { ci.step--; renderCI(); };
  const so = $('#ciOut'); if (so) so.onclick = () => window.claude?.signOut?.();
}
function pickName(k) {
  const ci = S.ci;
  if (!ci || !S.roster?.[k]) return;
  ci.rk = ci.rk === k ? '' : k;
  if (ci.rk) { ci.name = ci.q = S.roster[k]; const q = $('#ciQ'); if (q) q.value = ci.q; }
  $('#ciMsg').textContent = '';
  showMatches();
}
function showMatches() {
  const el = $('#ciMatch'), ci = S.ci;
  if (!el || !ci) return;
  const me = S.me.id, taken = k => !!S.claims[k] && S.claims[k] !== me;
  if (ci.ros) {
    const n = norm(ci.q), ros = S.roster || {};
    let hits = n ? Object.entries(ros).filter(([, v]) => norm(v).includes(n)).sort((a, b) => norm(b[1]).startsWith(n) - norm(a[1]).startsWith(n) || a[1].localeCompare(b[1])) : [];
    if (ci.rk && ros[ci.rk]) hits = [[ci.rk, ros[ci.rk]], ...hits.filter(([k]) => k !== ci.rk)];
    const more = hits.length > 6;
    hits = hits.slice(0, 6);
    el.innerHTML = hits.length
      ? hits.map(([k, v]) => { const on = ci.rk === k, t = taken(k); return `<button type="button" class="match${on ? ' on' : ''}${t ? ' off' : ''}" data-rk="${esc(k)}" aria-pressed="${on}"${t ? ' disabled' : ''}><b>${esc(v)}</b><span>${t ? 'Already moved in' : on ? 'That’s you. Tap Next.' : 'Tap if this is you'}</span></button>`; }).join('') + (more ? '<p class="note">Keep typing to narrow it down.</p>' : '')
      : n ? `<p class="note">Nobody called “${esc(clip(ci.q, 30))}” on the batch list. Try your first name, or ask ${esc(host())} to add you.</p>` : '';
  } else {
    const k = nkey(ci.name);
    el.innerHTML = k && taken(k) ? `<p class="note">Someone already moved in as “${esc(clip(ci.name, 30))}”. Add your surname or an initial.</p>` : '';
  }
  const ap = $('#ciAv'), sig = `${ci.av}|${ci.wall}|${ci.roof}`;
  if (ap && ap.dataset.sig !== sig) { ap.dataset.sig = sig; ap.innerHTML = avPicker(ci.av, ci.wall, ci.roof); }
}
function nextCI() {
  const ci = S.ci, last = ci.edit ? 3 : 4, msg = $('#ciMsg'), btn = $('#ciNext');
  if (btn.disabled) return;
  if (ci.step === 0) {
    const me = S.me.id, taken = k => !!S.claims[k] && S.claims[k] !== me;
    if (ci.ros && !(ci.edit && myHome())) {
      if (!ci.rk || !S.roster[ci.rk]) { msg.textContent = 'Find your name on the list and tap it.'; shake($('#ciQ')); return; }
      if (taken(ci.rk)) { msg.textContent = 'That name has already moved in. If it’s you, sign in with the account you used the first time.'; return; }
      ci.name = S.roster[ci.rk];
    } else if (!ci.ros) {
      ci.name = clip(ci.name, 30);
      if (!ci.name) { msg.textContent = 'Add your name to continue.'; shake($('#ciName')); return; }
      if (!nkey(ci.name)) { msg.textContent = 'Use letters or numbers in your name.'; shake($('#ciName')); return; }
      if (taken(nkey(ci.name))) { msg.textContent = 'Someone already moved in with that name. Add your surname or an initial.'; shake($('#ciName')); return; }
    }
  }
  if (ci.step === 2) {
    ci.house = clip(ci.house, 30);
    if (!ci.house) { msg.textContent = 'Give your house a name to continue.'; shake($('#ciHouse')); $('#ciHouse')?.focus(); return; }
  }
  if (ci.step < last) { ci.step++; renderCI(); return; }
  finishCI();
}
/* one write for everything: the name claim (claims/<key>) and the home, so a name can never end up with two homes */
async function finishCI() {
  const ci = S.ci, id = S.me.id, btn = $('#ciNext'), msg = $('#ciMsg'), cur = myHome();
  let name, rk;
  if (ci.edit && cur && ci.ros) { name = cur.name; rk = cur.rk; }
  else if (ci.ros) { name = S.roster?.[ci.rk] || ''; rk = ci.rk; }
  else { name = clip(ci.name, 30); rk = nkey(name); }
  const back = t => { ci.step = 0; renderCI(); $('#ciMsg').textContent = t; };
  if (!name || !rk) { back('Pick your name first.'); return; }
  if (S.claims[rk] && S.claims[rk] !== id) { back('Someone just moved in with that name. Pick another.'); return; }
  const house = clip(ci.house, 30);
  if (!house) { ci.step = 2; renderCI(); $('#ciMsg').textContent = 'Give your house a name first.'; return; }
  btn.disabled = true; btn.textContent = 'Saving…';
  const favs = Object.fromEntries(Object.entries(cleanFavs(ci.favs)).filter(([, v]) => v));
  const look = {
    name, rk, house, word: clip(ci.word, 18),
    wall: pick(ci.wall, keys(WALLS), WALLS[0][0]), roof: pick(ci.roof, keys(ROOFS), ROOFS[0][0]), door: pick(ci.door, keys(DOORS), DOORS[0][0]), rs: pick(ci.rs, keys(RS), 'gable'),
    av: pick(ci.av, AVK, ''), ...(AKV(ci.lk) ? { lk: ci.lk } : {}), upd: Date.now()
  };
  const ups = {};
  for (const [k, v] of Object.entries(S.claims)) if (v === id && k !== rk) ups['claims/' + k] = null;
  if (S.claims[rk] !== id) ups['claims/' + rk] = id;
  if (cur) {
    for (const [k, v] of Object.entries(look)) ups[`homes/${id}/${k}`] = v;
    for (const [k] of FAVS) ups[`homes/${id}/favs/${k}`] = favs[k] || null;
  } else {
    const pins = {}, t = clip(ci.dream, 140);
    if (t) pins[rid()] = { t, c: pick(ci.dc, CATK, 'fun'), at: Date.now() };
    ups['homes/' + id] = { ...look, favs, pins, spot: newSpot(), at: Date.now() };
  }
  try { await save(() => db.multi(ups), true); }
  catch {
    if (S.ci !== ci || !btn.isConnected) return;
    btn.disabled = false; btn.textContent = 'Try again';
    msg.textContent = S.claims[rk] && S.claims[rk] !== id ? 'Someone just moved in with that name. Go back and pick another.' : 'That didn’t save. Check your connection and try again.';
    return;
  }
  const wasEdit = ci.edit;
  S.ci = null;
  if (wasEdit) { closePanel(); toast('Home updated.'); return; }
  keyMoment(name, house);
}
function keyMoment(name, house) {
  panel(`<div class="keyw">${keySVG()}</div><h2>Welcome home, ${esc(name)}</h2><p>${house ? `${esc(house)} has its lights on` : 'Your lights are on'}, and everyone in SoAC Niwas can see it now. Walk over to your friends’ homes to leave them letters and postcards.</p><div class="pf c"><button class="b" type="button" id="kGo">Open the door</button></div>`, 'keyp');
  $('#kGo').onclick = () => { closePanel(); goHome(S.me.id); };
  chime();
  const sp = spotOf(S.me.id);
  let p = { x: 0.5, y: 0.22, h: 42 };
  if (w3() && sp !== undefined) p = W.api.flare(sp, null) || p; else launch(p.x, p.y, p.h, null, 0.3);
  if (room) room.emit('boom', p).catch(() => {});
}

/* ---------- dreams, postcards, letters, capsule ---------- */
function openPin() {
  if (!myHome()) { openCheckin(false); return; }
  let cat = 'travel';
  panel(`<h2>Pin a dream</h2><p>Write it like a promise, or like it already happened. Both work.</p><label for="pinT">Your dream for 2027</label><textarea id="pinT" rows="3" maxlength="140" placeholder="Run my first 10K"></textarea><p class="lbl">Need a nudge?</p><div class="seg">${STARTERS.map(([t], i) => `<button type="button" class="chip" data-st="${i}">${esc(t)}</button>`).join('')}</div><p class="lbl">What kind of dream?</p>${chips('pc', cat, CATS)}<p class="msg" id="pinMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b" type="button" id="pinGo">Pin it</button></div>`);
  const P = $('#panel'), ta = $('#pinT');
  const setCat = c => { cat = c; for (const x of P.querySelectorAll('[data-k="pc"]')) { const on = x.dataset.v === c; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); } };
  P.onclick = e => {
    const s = e.target.closest('[data-st]');
    if (s) { const st = STARTERS[+s.dataset.st]; ta.value = st[0]; setCat(st[1]); ta.focus(); return; }
    const k = e.target.closest('[data-k="pc"]');
    if (k) setCat(k.dataset.v);
  };
  $('#pinGo').onclick = () => {
    const t = clip(ta.value, 140), b = $('#pinGo');
    if (!t) { $('#pinMsg').textContent = 'Write your dream first.'; shake(ta); return; }
    b.disabled = true;
    patchMine({ pins: { [rid()]: { t, c: cat, at: Date.now() } } }).then(() => { closePanel(); sparkleSnd(); toast('Pinned. Your neighbours can cheer it now.'); }).catch(() => { b.disabled = false; });
  };
}
function mailGuard(to) {
  const h = S.homes[to];
  if (!h || to === S.me.id) return null;
  if (!canMove()) { toast(S.ro ? `This account can’t send mail here. Ask ${host()} if that’s a mistake.` : 'SoAC Niwas can’t reach its server right now.'); return null; }
  if (!myHome()) { toast('Move in first, then you can leave letters and postcards.', { act: 'Move in', fn: () => openCheckin(false) }); return null; }
  return h;
}
function openLetterTo(to) {
  const h = mailGuard(to);
  if (!h) return;
  panel(`<h2>A letter for ${esc(h.name)}</h2><p>It’s signed with your name, and only ${esc(h.name)} can read it in SoAC Niwas.</p><label for="lwT">Your letter</label><textarea id="lwT" rows="10" maxlength="${MAIL_MAX}" placeholder="Dear ${esc(h.name.split(' ')[0])},"></textarea><p class="note" id="lwN"></p><p class="msg" id="lwMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b" type="button" id="lwGo">Send the letter</button></div>`);
  const ta = $('#lwT'), cnt = () => { const left = MAIL_MAX - ta.value.length; $('#lwN').textContent = `Signed “${myHome()?.name || ''}”.${left < 300 ? ` ${left} characters left.` : ''}`; };
  ta.oninput = cnt; cnt();
  $('#lwGo').onclick = () => sendMail(to, 'l', '', ta, $('#lwGo'), $('#lwMsg'));
}
function openCard(to) {
  const h = mailGuard(to);
  if (!h) return;
  let st = STAMPS[hash(to) % STAMPS.length];
  panel(`<h2>A postcard for ${esc(h.name)}</h2><p>It’s anonymous: ${esc(h.name)} won’t see who sent it, and only they can read it in SoAC Niwas.</p><p class="lbl">Pick a stamp</p><div class="seg stamps">${STAMPS.map(s => `<button type="button" class="stp${s === st ? ' on' : ''}" data-s="${s}" aria-label="${s} stamp" aria-pressed="${s === st}">${stampSVG(s)}</button>`).join('')}</div><label for="pcT">Your message</label><textarea id="pcT" rows="5" maxlength="${CARD_MAX}" placeholder="Proud of you. 2027 is going to be loud."></textarea><p class="note">Keep it kind. If ${esc(h.name)} reports a postcard, ${esc(host())} can see who sent it. Nobody else ever can.</p><p class="msg" id="pcMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b rose" type="button" id="pcGo">Send postcard</button></div>`);
  const P = $('#panel');
  P.onclick = e => { const s = e.target.closest('[data-s]'); if (!s) return; st = s.dataset.s; for (const x of P.querySelectorAll('[data-s]')) { const on = x === s; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); } };
  $('#pcGo').onclick = () => sendMail(to, 'p', st, $('#pcT'), $('#pcGo'), $('#pcMsg'));
}
/* mail/<to>/m/<id> holds what only they can read; mod/<to>/m/<id> holds who sent it, which only the host can read, and only once it's reported */
async function sendMail(to, k, st, ta, b, msg) {
  const card = k === 'p', t = clipML(ta.value, card ? CARD_MAX : MAIL_MAX), h = S.homes[to], mh = myHome();
  if (!t) { msg.textContent = 'Write a few words first.'; shake(ta); return; }
  if (!h || !mh) { msg.textContent = 'That home isn’t here any more.'; return; }
  if (Date.now() - S.mail.lastSend < 6000) { msg.textContent = 'One moment. Your last one is still on its way.'; return; }
  const label = b.textContent;
  b.disabled = true; b.textContent = 'Sending…';
  const id = db.newId('mail/' + to + '/m'), at = Date.now();
  const doc = card ? { k: 'p', t, s: pick(st, STAMPS, 'star'), at } : { k: 'l', t, f: S.me.id, n: mh.name, at };
  try {
    await save(() => db.multi({ [`mail/${to}/m/${id}`]: doc, [`mod/${to}/m/${id}`]: S.me.id }), true);
  } catch {
    if (b.isConnected) { b.disabled = false; b.textContent = label; msg.textContent = 'That didn’t send. Check your connection and try again.'; }
    return;
  }
  S.mail.lastSend = Date.now();
  closePanel(); chime();
  toast(card ? `Postcard delivered. Only ${h.name} can read it, and it doesn’t say it’s from you.` : `Letter delivered. Only ${h.name} can read it.`);
}
function readLetter(id) {
  const m = S.mail.items[id];
  if (!m) return;
  const from = S.homes[m.f]?.name || m.n;
  showLetter(m.t, from, m.f && m.f !== S.me.id && S.homes[m.f] ? m.f : null);
}
function showLetter(text, from, replyTo) {
  panel(`<article class="letterPaper"><div class="lt" id="ltT"></div><p class="sig">${esc(from)}</p></article><div class="pf c">${replyTo ? '<button class="b ghost" type="button" id="ltRe">Write back</button>' : ''}<button class="b" type="button" data-x>Close</button></div>`, 'letp');
  $('#ltT').textContent = text;
  const re = $('#ltRe');
  if (re) re.onclick = () => openLetterTo(replyTo);
  chime();
}
function removeMail(b) {
  const id = b.dataset.m;
  if (!id || !S.mail.items[id]) return;
  if (b.dataset.sure !== '1') {
    b.dataset.sure = '1'; b.textContent = 'Sure?';
    setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Remove'; } }, 3000);
    return;
  }
  b.disabled = true;
  save(() => db.doc(`mail/${S.me.id}/m/${id}`).delete()).then(() => toast('Removed.')).catch(() => { b.disabled = false; });
}
function reportMail(id) {
  const m = S.mail.items[id];
  if (!m) return;
  const what = m.k === 'p' ? 'postcard' : 'letter';
  panel(`<h2>Report this ${what}?</h2><p>${S.me.owner ? `It goes to Reports in Host studio${m.k === 'p' ? ', where you can find out who sent it' : ''}.` : `${esc(Host())} will see what it says${m.k === 'p' ? ' and can find out who sent it' : ''}. Nobody else will.`}</p><blockquote class="rq">${esc(short(m.t, 260))}</blockquote><p class="msg" id="rpMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b rose" type="button" id="rpGo">Report it</button></div>`);
  $('#rpGo').onclick = () => {
    const g = $('#rpGo'), r = { k: m.k, t: m.t, at: Date.now() };
    if (m.k === 'l') r.n = m.n;
    g.disabled = true;
    save(() => db.multi({ [`reports/${S.me.id}/m/${id}`]: r }), true).then(() => {
      S.mail.rep.add(id); ls.set('bt-rep-' + S.me.id, JSON.stringify([...S.mail.rep].slice(-200)));
      closePanel(); toast(S.me.owner ? 'Reported. It’s in Host studio, under Reports.' : `Reported. Only ${host()} will see it. You can remove it from your mailbox too.`);
      if (atMyHome()) renderMail(S.me.id, myHome(), true);
    }).catch(e => { g.disabled = false; $('#rpMsg').textContent = e && e.code === 'permission_denied' ? `It looks like you reported this one before, so ${host()} already has it.` : 'That didn’t send. Try again.'; });
  };
}
function openCapsule() {
  if (!S.me.id || !db) return;
  panel(`<h2>Dear future me</h2><p>This stays sealed until 31 December 2027, and only you can read it.</p><label for="capT">Your note</label><textarea id="capT" rows="8" maxlength="4000" placeholder="By the time you read this…"></textarea><p class="msg" id="capMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Not yet</button><button class="b" type="button" id="capGo">Seal it</button></div>`);
  $('#capGo').onclick = () => {
    const t = clipML($('#capT').value, 4000), b = $('#capGo');
    if (!t) { $('#capMsg').textContent = 'Write something for future you first.'; return; }
    b.disabled = true;
    save(() => db.doc('data/users/' + S.me.id + '/capsule').set({ t, at: Date.now() })).then(() => { closePanel(); chime(); toast('Sealed. See you on 31 December 2027.'); }).catch(() => { b.disabled = false; });
  };
}

/* ---------- host studio ---------- */
const ST = { tab: 'people', q: '', confirm: null, copied: false };
function openStudio(tab) {
  if (!S.me.owner || !db) return;
  ST.tab = ['people', 'list', 'reports', 'settings'].includes(tab) ? tab : 'people';
  panel(`<h2>Host studio</h2><div class="tabs" id="stTabs">${studioTabs()}</div><div id="stBody">${studioBody(ST.tab)}</div>`, 'studio');
  $('#panel').onclick = studioClick;
  wireStudio();
}
function studioTabs() {
  const n = Object.keys(S.reports).length;
  return [['people', 'People'], ['list', 'Batch list'], ['reports', n ? `Reports (${n})` : 'Reports'], ['settings', 'Settings']].map(([v, l]) => `<button type="button" class="chip${ST.tab === v ? ' on' : ''}" data-tab="${v}" aria-pressed="${ST.tab === v}">${l}</button>`).join('');
}
/* something changed while the studio is open: redraw that tab in place, keeping the search and the scroll */
function studioRefresh(tab) {
  const body = $('#stBody');
  if ($('#ov').hidden || !body) return;
  $('#stTabs').innerHTML = studioTabs();
  if (ST.tab !== tab || tab === 'list' || tab === 'settings') return;
  const P = $('#panel'), top = P.scrollTop, f = document.activeElement && body.contains(document.activeElement) ? document.activeElement.id : '';
  body.innerHTML = studioBody(tab);
  wireStudio();
  P.scrollTop = top;
  if (f && $('#' + f)) $('#' + f).focus({ preventScroll: true });
}
function studioBody(tab) {
  const me = S.me.id;
  if (tab === 'people') {
    const rows = Object.entries(S.homes).sort((a, b) => a[1].name.localeCompare(b[1].name)), blk = Object.entries(S.blocked), n = norm(ST.q);
    return `<p>${rows.length} home${rows.length === 1 ? '' : 's'} in SoAC Niwas. Under Remove: reset a house name that shouldn’t be on the avenue, remove a home if someone moved in under the wrong name (they can move in again), or block anyone who shouldn’t be here.</p><input id="stQ" class="srch" type="search" placeholder="Find someone or a house" aria-label="Find someone or a house" autocomplete="off" value="${esc(ST.q)}"><ul class="invs" id="stL">${rows.map(([id, h]) => {
      const pins = Object.keys(h.pins).length, sure = ST.confirm === id;
      const acts = id === me ? `<button class="b ghost sm" type="button" data-visit="${esc(id)}">Visit</button>`
        : sure ? `${h.house ? `<button class="b ghost sm" type="button" data-rnh="${esc(id)}">Reset house name</button>` : ''}<button class="b ghost sm" type="button" data-rmh="${esc(id)}">Remove home</button><button class="b ghost sm" type="button" data-blk="${esc(id)}">Remove and block</button><button class="b ghost sm" type="button" data-nvm="1">Cancel</button>`
          : `<button class="b ghost sm" type="button" data-visit="${esc(id)}">Visit</button><button class="b ghost sm" type="button" data-ask="${esc(id)}">Remove</button>`;
      const sub = [houseOf(h), h.at ? 'moved in ' + when(h.at) : 'moved in', pins ? `${pins} dream${pins === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '), key = norm(h.name + ' ' + h.house);
      return `<li data-n="${esc(key)}"${n && !key.includes(n) ? ' hidden' : ''}><div class="ivn"><b>${esc(h.name)}${id === me ? ' (you)' : ''}</b><span>${esc(sub)}</span></div><div class="iva">${acts}</div></li>`;
    }).join('')}</ul>${blk.length ? `<h3>Blocked (${blk.length})</h3><ul class="invs">${blk.map(([id, nm]) => `<li><div class="ivn"><b>${esc(nm)}</b><span>Can look around, but can’t move in, chat or send mail</span></div><div class="iva"><button class="b ghost sm" type="button" data-unb="${esc(id)}">Unblock</button></div></li>`).join('')}</ul>` : ''}`;
  }
  if (tab === 'list') {
    const ros = S.roster || {}, names = Object.values(ros).sort((a, b) => a.localeCompare(b)), inR = new Set(Object.values(S.homes).map(h => h.rk));
    const miss = Object.entries(ros).filter(([k]) => !inR.has(k)).map(([, v]) => v).sort((a, b) => a.localeCompare(b));
    return `<p>Paste your batch list, one name per line, the way people should appear in the town. Then everyone moves in by finding their name on it, and each name can be taken only once. Put your own name on it too.</p><label for="stRos">Batch list${names.length ? ` (${names.length})` : ''}</label><textarea id="stRos" rows="10" maxlength="12000" placeholder="Aarav Shah&#10;Diya Mehta&#10;…">${esc(names.join('\n'))}</textarea><p class="note">Leave it empty to let anyone who signs in pick any free name. If two people share a name, add an initial to tell them apart.</p><p class="msg" id="stRosMsg" role="status"></p><button class="b" type="button" id="stRosSave">Save the list</button>${names.length ? `<h3>Not moved in yet (${miss.length})</h3><p class="note">${miss.length ? miss.map(esc).join(', ') : 'Everyone on the list has moved in.'}</p>` : ''}`;
  }
  if (tab === 'reports') {
    const list = Object.entries(S.reports).sort((a, b) => b[1].at - a[1].at);
    return `<p>When someone reports a letter or a postcard, it lands here. Only you see reports, and only you can find out who sent a reported postcard.</p>${list.length ? `<ul class="rlist">${list.map(([key, r]) => {
      const rv = S.revealed[key];
      let who = '';
      if (rv) {
        who = `<p class="note">Sent by <b>${esc(rv.name)}</b>.${rv.gone ? ' It’s no longer in their mailbox, so the words can’t be double-checked.' : rv.orig !== r.t ? ' What they reported doesn’t match the original, which says:' : ''}</p>${!rv.gone && rv.orig !== r.t ? `<blockquote class="rq">${esc(rv.orig)}</blockquote>` : ''}`;
      }
      const acts = `${rv ? '' : `<button class="b ghost sm" type="button" data-who="${esc(key)}">Who sent it?</button>`}${rv && rv.uid && rv.uid !== me ? `<button class="b ghost sm" type="button" data-rmsend="${esc(key)}">Remove the sender</button>` : ''}<button class="b ghost sm" type="button" data-dis="${esc(key)}">Dismiss</button>`;
      return `<li><p class="who">${esc(nameOf(r.to))} reported ${r.k === 'p' ? 'a postcard' : `a letter from ${esc(r.n || 'someone')}`} · ${esc(when(r.at))}</p><blockquote class="rq">${esc(r.t)}</blockquote>${who}<div class="iva">${acts}</div></li>`;
    }).join('')}</ul>` : '<p class="note">No reports. All quiet.</p>'}`;
  }
  const m = S.meta, here = location.origin + location.pathname;
  return `<label for="lsHost">Your name (as the host)</label><input id="lsHost" type="text" maxlength="30" value="${esc(m.host || S.me.name.split(' ')[0] || '')}"><label for="lsNote">Welcome note under the countdown</label><textarea id="lsNote" rows="2" maxlength="160" placeholder="Our batch’s town for 2027…">${esc(m.note || '')}</textarea><label for="lsLink">Link to this page</label><input id="lsLink" type="url" inputmode="url" maxlength="300" placeholder="${esc(here)}" value="${esc(m.link || here)}"><p class="note">It goes into the invite message.</p><label for="lsPl">Shared playlist (optional)</label><input id="lsPl" type="url" inputmode="url" maxlength="300" placeholder="https://www.youtube.com/playlist?list=…" value="${esc(m.pl || '')}"><p class="note">A YouTube or Spotify playlist link. It plays inside SoAC Niwas for everyone, from the Music button.</p><p class="msg" id="lsMsg" role="status"></p><button class="b" type="button" id="lsSave">Save settings</button><h3>Inviting your batch</h3><p>One message for the whole batch group. Everyone signs in with Google, or with an email and a password, finds their name and names their own house. One home per person.</p><button class="b ghost" type="button" id="lsCopy">${ST.copied ? 'Copied ✓' : 'Copy the invite message'}</button><button class="linkb" type="button" id="lsOut">Sign out of SoAC Niwas</button>`;
}
function wireStudio() {
  const q = $('#stQ');
  if (q) q.oninput = () => { ST.q = q.value; const n = norm(q.value); for (const li of $('#stL').children) li.hidden = !!n && !li.dataset.n.includes(n); };
  const rs = $('#stRosSave'); if (rs) rs.onclick = saveRoster;
  const sv = $('#lsSave'); if (sv) sv.onclick = saveSettings;
  const cp = $('#lsCopy'); if (cp) cp.onclick = copyInvite;
  const so = $('#lsOut'); if (so) so.onclick = () => window.claude?.signOut?.();
}
function studioClick(e) {
  const t = e.target.closest('[data-tab]'); if (t) { ST.confirm = null; openStudio(t.dataset.tab); return; }
  const v = e.target.closest('[data-visit]'); if (v) { closePanel(); goHome(v.dataset.visit); return; }
  const a = e.target.closest('[data-ask]'); if (a) { ST.confirm = a.dataset.ask; studioRefresh('people'); return; }
  if (e.target.closest('[data-nvm]')) { ST.confirm = null; studioRefresh('people'); return; }
  const rn = e.target.closest('[data-rnh]'); if (rn) { rn.disabled = true; ST.confirm = null; resetHouse(rn.dataset.rnh).catch(() => {}).then(() => studioRefresh('people')); return; }
  const r = e.target.closest('[data-rmh]'); if (r) { r.disabled = true; ST.confirm = null; removeHome(r.dataset.rmh).catch(() => {}).then(() => studioRefresh('people')); return; }
  const bk = e.target.closest('[data-blk]'); if (bk) { bk.disabled = true; ST.confirm = null; blockUser(bk.dataset.blk, S.homes[bk.dataset.blk]?.name).catch(() => {}).then(() => studioRefresh('people')); return; }
  const u = e.target.closest('[data-unb]'); if (u) { u.disabled = true; save(() => db.multi({ ['blocked/' + u.dataset.unb]: null })).then(() => toast('Unblocked. They can move in again.')).catch(() => { u.disabled = false; }); return; }
  const w = e.target.closest('[data-who]'); if (w) { w.disabled = true; w.textContent = 'Looking…'; whoSent(w.dataset.who); return; }
  const rs = e.target.closest('[data-rmsend]'); if (rs) { removeSender(rs); return; }
  const d = e.target.closest('[data-dis]');
  if (d) { const r0 = S.reports[d.dataset.dis]; if (!r0) return; d.disabled = true; save(() => db.multi({ [`reports/${r0.to}/m/${r0.id}`]: null })).catch(() => { d.disabled = false; }); }
}
/* a house name that shouldn't be on the avenue goes back to its owner's name; they can pick a new one */
function resetHouse(uid) {
  const h = S.homes[uid];
  if (!h || !S.me.owner) return Promise.resolve();
  const nm = clip(`${h.name.split(' ')[0]}’s home`, 30);
  return save(() => db.multi({ [`homes/${uid}/house`]: nm, [`homes/${uid}/upd`]: Date.now() })).then(() => toast(`That house is called “${nm}” now. ${h.name} can rename it.`));
}
function removeHome(uid) {
  const nm = S.homes[uid]?.name, ups = { ['homes/' + uid]: null };
  for (const [k, v] of Object.entries(S.claims)) if (v === uid) ups['claims/' + k] = null;
  return save(() => db.multi(ups)).then(() => toast(`${nm ? nm + '’s home' : 'That home'} is gone. They can move in again.`));
}
function blockUser(uid, name) {
  if (!uid || uid === S.me.id) return Promise.resolve();
  const nm = clip(name || S.homes[uid]?.name || 'Someone', 30), ups = { ['homes/' + uid]: null, ['chat/' + uid]: null, ['songs/' + uid]: null, ['pos/' + uid]: null, ['blocked/' + uid]: nm };
  for (const [k, v] of Object.entries(S.claims)) if (v === uid) ups['claims/' + k] = null;
  return save(() => db.multi(ups)).then(() => toast(`${nm} is blocked, and their home is gone.`));
}
async function whoSent(key) {
  const r = S.reports[key];
  if (!r) return;
  try {
    const s = await db.doc(`mod/${r.to}/m/${r.id}`).get(), uid = s.exists && typeof s.data() === 'string' ? s.data() : '';
    let orig = null;
    try { const o = await db.doc(`mail/${r.to}/m/${r.id}`).get(); orig = o.exists ? cleanMail(o.data()) : null; } catch { /* they removed it */ }
    S.revealed[key] = { uid, name: uid ? S.homes[uid]?.name || S.blocked[uid] || 'someone who has since left' : 'nobody we can find', orig: orig ? orig.t : '', gone: !orig };
  } catch { toast('Couldn’t look that up. Try again.'); }
  studioRefresh('reports');
}
function removeSender(b) {
  const key = b.dataset.rmsend, rv = S.revealed[key], r = S.reports[key];
  if (!rv || !rv.uid || rv.uid === S.me.id) return;
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = `Sure? ${rv.name} loses their home`; return; }
  b.disabled = true;
  blockUser(rv.uid, rv.name).then(() => { if (r) return save(() => db.multi({ [`reports/${r.to}/m/${r.id}`]: null }), true); }).catch(() => { b.disabled = false; });
}
function saveRoster() {
  const b = $('#stRosSave'), msg = $('#stRosMsg'), ros = {};
  let dup = 0;
  for (const line of $('#stRos').value.split('\n')) {
    const n = clip(line.replace(/^\s*\d+\s*[.)-]\s*/, ''), 30), k = nkey(n);
    if (!k) continue;
    if (ros[k]) { dup++; continue; }
    ros[k] = n;
  }
  const cnt = Object.keys(ros).length;
  if (cnt > 400) { msg.textContent = 'That’s more than 400 names. Trim the list and try again.'; return; }
  b.disabled = true;
  save(() => (cnt ? db.doc('lane/roster').set(ros) : db.doc('lane/roster').delete()))
    .then(() => { toast(cnt ? `Batch list saved: ${cnt} name${cnt === 1 ? '' : 's'}.${dup ? ` ${dup} repeated name${dup === 1 ? '' : 's'} skipped.` : ''}` : 'Batch list cleared. Anyone who signs in can pick a free name.'); openStudio('list'); })
    .catch(() => { b.disabled = false; });
}
function saveSettings() {
  const sv = $('#lsSave'), link = $('#lsLink').value.trim(), pl = $('#lsPl').value.trim(), msg = $('#lsMsg');
  if (link && !/^https:\/\/\S+$/.test(link)) { msg.textContent = 'The link should start with https://'; return; }
  if (pl && !parseMusic(pl)) { msg.textContent = 'Paste a YouTube or Spotify playlist link, or leave it empty.'; return; }
  sv.disabled = true;
  save(() => db.doc('lane/meta').set({ host: clip($('#lsHost').value, 30), note: clip($('#lsNote').value, 160), link: link.slice(0, 300), pl: pl.slice(0, 300) }))
    .then(() => { toast('Settings saved.'); sv.disabled = false; }).catch(() => { sv.disabled = false; });
}
function inviteText(link) {
  return [
    'Hey everyone!',
    'I built SoAC Niwas, a little 3D town for our batch’s 2027. Every one of us gets a home on the avenue.',
    'Move in and name your house, pin your dreams for the year, and walk over to your friends’ homes to leave them letters and anonymous postcards. Only they can read them.',
    'You’ll see everyone who’s there live, so we can walk around together, wave hi, dance and chat. Look up for the unicorn and the wizards flying over the town.',
    '',
    '1. Open the link below.',
    '2. Sign in with Google, or with your email and a password.',
    rosterOn() ? '3. Find your name on the list, dress up your character (hair, outfit, glasses, goggles and more) and name your house.' : '3. Type your name, dress up your character (hair, outfit, glasses, goggles and more) and name your house.',
    '',
    'One home per person, so use the same account every time.',
    ...(link ? ['', link] : [])
  ].join('\n');
}
function copyInvite() {
  const text = inviteText(S.meta.link || location.origin + location.pathname);
  const mark = () => { ST.copied = true; const b = $('#lsCopy'); if (b) b.textContent = 'Copied ✓'; };
  const done = () => { mark(); toast('Invite copied. Paste it in your batch group.'); };
  const manual = () => { mark(); showCopy(text); };
  try { navigator.clipboard.writeText(text).then(done, manual); } catch { manual(); }
}
function showCopy(text) {
  panel('<h2>Copy this invite</h2><textarea id="cpT" rows="14" readonly></textarea><div class="pf"><button class="b ghost" type="button" id="cpBack">Back</button><span></span></div>', 'studio');
  const t = $('#cpT'); t.value = text; t.focus(); t.select();
  $('#cpBack').onclick = () => openStudio('settings');
}

/* ---------- town chat: one document per person, everyone reads, each writes their own, the host can tidy ---------- */
function chatList() {
  const out = [];
  for (const [uid, d] of Object.entries(S.chat.docs)) for (const [mid, m] of Object.entries(d.m)) out.push({ uid, mid, k: uid + '~' + mid, t: m.t, at: m.at, n: S.homes[uid]?.name || d.n || 'Someone' });
  return out.sort((a, b) => a.at - b.at || (a.k < b.k ? -1 : 1)).slice(-150);
}
function chatUnread() { const me = S.me.id; return chatList().filter(m => m.uid !== me && m.at > S.chat.read).length; }
function chatTick() {
  const C = S.chat, me = S.me.id, list = chatList(), fresh = [];
  for (const m of list) if (!C.seen.has(m.k)) {
    C.seen.add(m.k);
    if (C.ready && w3()) W.api.say(m.uid === me ? null : m.uid, m.t);
    if (m.uid !== me) fresh.push(m);
  }
  if (!C.ready) { if (C.got) C.ready = true; }
  else if (fresh.length && !C.open && Date.now() - C.lastToast > 15000) {
    C.lastToast = Date.now();
    const m = fresh[fresh.length - 1];
    toast(`${m.n}: ${short(m.t, 60)}`, { act: 'Reply', fn: () => openChat(true) });
    blip(990, 0.12, 0.05);
  }
  if (C.open) { C.read = Math.max(C.read, ...list.map(m => m.at), 0); ls.set('bt-chat-read', String(C.read)); }
  renderChat();
}
function chatWhen(at) {
  const s = (Date.now() - at) / 1000;
  return s < 50 ? 'now' : s < 3600 ? `${Math.round(s / 60)}m` : s < 86400 ? `${Math.round(s / 3600)}h` : new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
function renderChat() {
  const n = S.chat.open ? 0 : chatUnread(), badge = $('#chatN');
  badge.hidden = !n; badge.textContent = n > 9 ? '9+' : String(n);
  $('#chatBtn').setAttribute('aria-label', n ? `Chat, ${n} new` : 'Chat');
  if (!S.chat.open) return;
  const f = $('#chatF'), can = canMove() && member(), ro = $('#chatRo');
  f.hidden = !can; ro.hidden = can;
  ro.textContent = S.noDb ? 'SoAC Niwas can’t reach its server right now.' : S.ro ? 'This account can’t chat here.' : !member() ? 'Move in to join the chat.' : 'Getting the chat ready…';
  const el = $('#chatL'), me = S.me.id, list = chatList();
  let html;
  if (!member() && !S.noDb) html = '<p class="chq">The town chat opens once you’ve moved in.</p>';
  else if (S.chat.err) html = '<p class="chq">The chat can’t be reached right now.</p>';
  else if (!S.chat.got && !list.length) html = `<p class="chq">${S.noDb ? 'The chat can’t reach its server right now.' : 'Tuning in…'}</p>`;
  else if (!list.length) html = '<p class="chq">No messages yet. Say hi to the town.</p>';
  else html = list.map((m, i) => {
    const prev = list[i - 1], cont = prev && prev.uid === m.uid && m.at - prev.at < 180000, mine = m.uid === me;
    const rm = mine || S.me.owner ? `<button class="cmx" type="button" data-rm="${esc(m.k)}" aria-label="Remove this message">×</button>` : '';
    return `<div class="cm${mine ? ' me' : ''}${cont ? ' cont' : ''}">${cont ? '' : `<p class="cmh"><b style="--c:${esc(S.homes[m.uid]?.wall || '#b3cbcb')}">${esc(mine ? 'You' : m.n)}</b><time>${esc(chatWhen(m.at))}</time></p>`}<p class="cmt">${esc(m.t)}${rm}</p></div>`;
  }).join('');
  if (el.dataset.h === html) return;
  const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  el.innerHTML = html; el.dataset.h = html;
  if (atEnd || !el.dataset.once) { el.scrollTop = el.scrollHeight; el.dataset.once = '1'; }
}
function openChat(focus) {
  S.chat.open = true;
  $('#chat').hidden = false;
  document.body.classList.add('chatting');
  $('#chatBtn').setAttribute('aria-expanded', 'true');
  delete $('#chatL').dataset.h; delete $('#chatL').dataset.once;
  chatTick();
  if (focus !== false && canMove() && member()) requestAnimationFrame(() => $('#chatIn').focus({ preventScroll: true }));
}
function closeChat() {
  S.chat.open = false;
  $('#chat').hidden = true;
  document.body.classList.remove('chatting');
  $('#chatBtn').setAttribute('aria-expanded', 'false');
  renderChat();
  if (document.activeElement === document.body || $('#chat').contains(document.activeElement)) $('#chatBtn').focus({ preventScroll: true });
}
async function sendChat(e) {
  e.preventDefault();
  const inp = $('#chatIn'), msg = $('#chatMsg'), t = clip(inp.value, CHAT_MAX), C = S.chat, now = Date.now();
  if (!t) return;
  if (!canMove() || !member()) { msg.textContent = 'Move in to join the chat.'; return; }
  C.sends = C.sends.filter(x => now - x < 20000);
  if (C.sends.length >= 8 || now - (C.sends[C.sends.length - 1] || 0) < 1200) { msg.textContent = 'Easy there. Give it a second.'; return; }
  C.sends.push(now);
  msg.textContent = '';
  inp.value = '';
  const ref = db.doc('chat/' + S.me.id), mid = now.toString(36) + rnd(1296).toString(36), mine = C.docs[S.me.id], name = myName() || 'Someone';
  try {
    if (mine && mine.raw > CHAT_KEEP * 2) {
      const keep = Object.entries(mine.m).sort((a, b) => b[1].at - a[1].at).slice(0, CHAT_KEEP - 1);
      await save(() => ref.set({ n: name, m: { ...Object.fromEntries(keep), [mid]: { t, at: now } } }), true);
    } else if (mine) {
      const old = Object.entries(mine.m).sort((a, b) => a[1].at - b[1].at), cut = old.length >= CHAT_KEEP ? old.slice(0, old.length - CHAT_KEEP + 1) : [];
      await save(() => ref.update({ n: name, m: { [mid]: { t, at: now }, ...Object.fromEntries(cut.map(([k]) => [k, null])) } }), true);
    } else if (C.got) await save(() => ref.set({ n: name, m: { [mid]: { t, at: now } } }), true);
    else throw new Error('not ready');
  } catch (err) {
    if (!inp.value) inp.value = t;
    msg.textContent = err && err.code === 'permission_denied' ? 'The chat didn’t accept that. Reload the page and try again.' : 'That didn’t send. Try again.';
  }
}
function removeChat(b) {
  const k = b.dataset.rm, cut = k.indexOf('~'), uid = k.slice(0, cut), mid = k.slice(cut + 1);
  if (!(uid === S.me.id || S.me.owner) || !S.chat.docs[uid]?.m[mid]) return;
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Remove?'; b.classList.add('sure'); setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '×'; b.classList.remove('sure'); } }, 3000); return; }
  b.disabled = true;
  save(() => db.doc('chat/' + uid).update({ m: { [mid]: null } })).catch(() => { b.disabled = false; });
}

/* ---------- music: everyone's songs on one board, playing right here in the town ----------
   YouTube plays the whole song for everyone. Spotify plays the whole song only for people logged in to Spotify in this
   browser (Spotify's rule); everyone else hears a 30-second preview. Apple Music plays previews. Nothing opens another app. */
const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
const MP = { q: [], i: -1, n: 0, yt: null, sp: null, ytP: null, spP: null, spApi: null, endT: 0 };
function songList() {
  const out = [];
  for (const [uid, d] of Object.entries(S.songs)) for (const [sid, s] of Object.entries(d.s)) out.push({ uid, sid, ...s, n: S.homes[uid]?.name || d.n || 'Someone' });
  return out.sort((a, b) => b.at - a.at);
}
const playable = () => songList().filter(s => parseMusic(s.u));
function srcName(u) { const m = parseMusic(u); return !m ? '' : m.k === 'sp' ? 'Spotify' : m.k === 'am' ? 'Apple Music' : 'YouTube'; }
function songsHTML() {
  const list = songList(), me = S.me.id, cur = !$('#player').hidden && MP.q[MP.i];
  if (!list.length) return `<p class="note">${S.songsGot || S.noDb ? 'No songs yet. Add the one you want playing at midnight.' : 'Loading the songs…'}</p>`;
  return `<ul class="songs">${list.map(s => {
    const k = s.uid + '~' + s.sid, can = !!parseMusic(s.u), on = cur && cur.uid === s.uid && cur.sid === s.sid;
    const play = can ? `<button class="sgp${on ? ' on' : ''}" type="button" data-sp="${esc(k)}" aria-label="${on ? 'Playing' : 'Play'} ${esc(s.t)}">${PLAY_SVG}</button>` : `<span class="sgp off" title="No link to play yet">${PLAY_SVG}</span>`;
    const sub = [s.a, `added by ${s.uid === me ? 'you' : s.n}`, can ? srcName(s.u) : 'no link yet'].filter(Boolean).join(' · ');
    return `<li${on ? ' class="on"' : ''}>${play}<div class="sgn"><b>${esc(s.t)}</b><span>${esc(sub)}</span></div>${s.uid === me || S.me.owner ? `<div class="iva"><button class="b ghost sm" type="button" data-srm="${esc(k)}">Remove</button></div>` : ''}</li>`;
  }).join('')}</ul>`;
}
function renderSongs() {
  const el = $('#muList');
  if (el) { const h = songsHTML(); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } }
  const all = $('#muAll'), n = playable().length;
  if (all) { all.hidden = !n; all.lastChild.textContent = `Play all ${n}`; }
}
function openMusic() {
  const pl = S.meta.pl, can = canMove() && member();
  panel(`<h2>Our 2027 playlist</h2><p>Everyone’s songs, playing right here in SoAC Niwas. Keep walking around while they play.</p><div class="mubar"><button class="b" type="button" id="muAll" hidden>${PLAY_SVG}<span>Play all</span></button>${pl ? `<button class="b spb" type="button" id="muPl">${PLAY_SVG}<span>Our shared playlist</span></button>` : ''}</div><div id="muList"></div>${can ? `<h3>Add a song</h3><label for="muT">Song</label><input id="muT" type="text" maxlength="80" placeholder="Golden Hour"><label for="muA">Artist (optional)</label><input id="muA" type="text" maxlength="60" placeholder="JVKE"><label for="muU">YouTube or Spotify link</label><input id="muU" type="url" inputmode="url" maxlength="300" placeholder="https://youtu.be/…"><p class="note">YouTube links play the whole song for everyone. Spotify plays the whole song only for people logged in to Spotify in their browser; everyone else hears 30 seconds. <a id="muFind" href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer">Find the song on YouTube</a>, tap Share, then Copy link.</p><p class="msg" id="muMsg" role="status"></p><button class="b" type="button" id="muGo">Add to the board</button>` : `<p class="note">${S.ro ? 'This account can’t add songs here.' : 'Move in to add your songs.'}</p>`}`);
  renderSongs();
  const P = $('#panel');
  P.onclick = e => {
    const p = e.target.closest('[data-sp]');
    if (p) { playKey(p.dataset.sp); return; }
    const r = e.target.closest('[data-srm]');
    if (!r) return;
    const k = r.dataset.srm, cut = k.indexOf('~'), uid = k.slice(0, cut), sid = k.slice(cut + 1);
    if (r.dataset.sure !== '1') { r.dataset.sure = '1'; r.textContent = 'Sure?'; return; }
    r.disabled = true;
    save(() => db.doc('songs/' + uid).update({ s: { [sid]: null } })).catch(() => { r.disabled = false; });
  };
  $('#muAll').onclick = () => { const l = playable(); if (l.length) playQueue(l, 0); };
  const pb = $('#muPl');
  if (pb) pb.onclick = () => playQueue([{ uid: '', sid: 'pl', t: 'Our shared playlist', a: '', n: host(), u: S.meta.pl }], 0);
  const find = $('#muFind'), tIn = $('#muT'), aIn = $('#muA');
  const sf = () => { if (find) find.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${tIn.value} ${aIn.value}`.trim() || 'new year songs'); };
  if (tIn) { tIn.oninput = sf; aIn.oninput = sf; }
  const go = $('#muGo');
  if (go) go.onclick = async () => {
    const t = clip(tIn.value, 80), a = clip(aIn.value, 60), u = $('#muU').value.trim(), msg = $('#muMsg');
    if (!t) { msg.textContent = 'Add the song’s name.'; shake(tIn); return; }
    if (!u) { msg.textContent = 'Paste a YouTube or Spotify link so it can play here.'; shake($('#muU')); return; }
    if (!parseMusic(u)) { msg.textContent = 'That link won’t play here. Paste a YouTube or Spotify link to the song.'; shake($('#muU')); return; }
    const mine = S.songs[S.me.id];
    if (!mine && !S.songsGot) { msg.textContent = 'Still loading the board. Try again in a second.'; return; }
    /* the same song again just gets the new link (handy for songs added before they could play) */
    const same = mine && Object.entries(mine.s).find(([, v]) => norm(v.t) === norm(t));
    if (!same && mine && Object.keys(mine.s).length >= SONGS_MAX) { msg.textContent = `You’ve added ${SONGS_MAX} songs. Remove one to add another.`; return; }
    go.disabled = true;
    const sid = same ? same[0] : rid(), song = { t, a: a || (same ? same[1].a : ''), u: u.slice(0, 300), at: same ? same[1].at : Date.now() }, ref = db.doc('songs/' + S.me.id), name = myName() || 'Someone';
    try {
      if (mine) await save(() => ref.update({ n: name, s: { [sid]: song } }));
      else await save(() => ref.set({ n: name, s: { [sid]: song } }));
      for (const el of [tIn, aIn, $('#muU')]) el.value = '';
      msg.textContent = '';
      toast(same ? 'Link added. It plays now.' : 'Added to the board.'); sparkleSnd();
    } catch { /* writeErr said why */ }
    go.disabled = false;
  };
}
function playKey(k) {
  const list = playable(), j = list.findIndex(s => s.uid + '~' + s.sid === k);
  if (j >= 0) playQueue(list, j);
}
function playQueue(q, i) { if (q.length) { MP.q = q; playAt(i); } }
function ytApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (!MP.ytP) {
    MP.ytP = new Promise((res, rej) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { try { if (prev) prev(); } catch { /* not ours */ } res(window.YT); };
      loadScript('https://www.youtube.com/iframe_api').catch(e => { MP.ytP = null; rej(e); });
    });
  }
  return MP.ytP;
}
function spApi() {
  if (MP.spApi) return Promise.resolve(MP.spApi);
  if (!MP.spP) {
    MP.spP = new Promise((res, rej) => {
      window.onSpotifyIframeApiReady = api => { MP.spApi = api; res(api); };
      loadScript('https://open.spotify.com/embed/iframe-api/v1').catch(e => { MP.spP = null; rej(e); });
    });
  }
  return MP.spP;
}
function stopEmbeds() {
  clearTimeout(MP.endT); MP.endT = 0;
  try { if (MP.yt) MP.yt.destroy(); } catch { /* already gone */ }
  try { if (MP.sp) MP.sp.destroy(); } catch { /* already gone */ }
  MP.yt = MP.sp = null;
  $('#plV').replaceChildren();
}
async function playAt(i) {
  const q = MP.q, n = ++MP.n;
  MP.i = ((i % q.length) + q.length) % q.length;
  const s = q[MP.i], m = parseMusic(s.u);
  stopEmbeds();
  if (!m) return;
  const V = $('#plV');
  $('#player').hidden = false;
  document.body.classList.add('music');
  $('#plT').textContent = s.t;
  $('#plA').textContent = [s.a, s.n ? `added by ${s.uid === S.me.id ? 'you' : s.n}` : ''].filter(Boolean).join(' · ');
  $('#plPrev').hidden = $('#plNext').hidden = q.length < 2;
  $('#plN').textContent = m.k === 'sp' ? 'Logged in to Spotify in this browser? You get the whole song. If not, it’s a 30-second preview.' : '';
  $('#plN').className = 'plN' + (m.k === 'sp' ? ' info' : '');
  V.className = 'plV ' + m.k;
  const slot = document.createElement('div');
  V.append(slot);
  renderSongs();
  try {
    if (m.k === 'yt' || m.k === 'ytl') {
      const YT = await ytApi();
      if (n !== MP.n) return;
      MP.yt = new YT.Player(slot, {
        width: '100%', height: '100%', videoId: m.k === 'yt' ? m.id : undefined,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, ...(m.k === 'ytl' ? { listType: 'playlist', list: m.id } : {}) },
        events: {
          onReady: e => { try { e.target.playVideo(); } catch { /* the viewer taps play */ } },
          onStateChange: e => { if (e.data === 0 && m.k === 'yt' && n === MP.n) songEnded(); },
          onError: e => songFailed(n, e && e.data)
        }
      });
    } else if (m.k === 'sp') {
      const api = await spApi();
      if (n !== MP.n) return;
      api.createController(slot, { uri: m.uri, width: '100%', height: 152 }, ctl => {
        if (n !== MP.n) { try { ctl.destroy(); } catch { /* gone */ } return; }
        MP.sp = ctl;
        ctl.addListener('ready', () => { try { ctl.play(); } catch { /* the viewer taps play */ } });
        ctl.addListener('playback_update', e => {
          const d = e && e.data;
          if (n !== MP.n || !d || m.type !== 'track' || MP.endT) return;
          if (d.duration > 0 && !d.isPaused && d.position >= d.duration - 700) MP.endT = setTimeout(() => { MP.endT = 0; if (n === MP.n) songEnded(); }, 1200);
        });
      });
    } else {
      const f = document.createElement('iframe');
      f.title = 'Apple Music player';
      f.allow = 'autoplay *; encrypted-media *; clipboard-write';
      f.setAttribute('sandbox', 'allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation');
      f.src = m.src;
      slot.replaceWith(f);
    }
  } catch { if (n === MP.n) { $('#plN').className = 'plN'; $('#plN').textContent = 'The player didn’t load. Check your connection and try again.'; } }
}
function songEnded() { if (MP.q.length > 1) playAt(MP.i + 1); }
function songFailed(n, code) {
  if (n !== MP.n) return;
  $('#plN').className = 'plN';
  $('#plN').textContent = code === 101 || code === 150 ? 'This video’s owner doesn’t let it play outside YouTube. Try another link for it.' : 'This one won’t play. Try another link for it.';
  if (MP.q.length > 1) MP.endT = setTimeout(() => { MP.endT = 0; if (n === MP.n) playAt(MP.i + 1); }, 3500);
}
function closePlayer() {
  MP.n++;
  stopEmbeds();
  $('#player').hidden = true;
  document.body.classList.remove('music');
  MP.q = []; MP.i = -1;
  renderSongs();
}

/* ---------- start ---------- */
function buildSky() {
  let s = '';
  for (let i = 0; i < 80; i++) {
    const z = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1.4;
    s += `<i style="left:${(Math.random() * 100).toFixed(2)}%;top:${(Math.random() * 92).toFixed(2)}%;width:${z}px;height:${z}px;animation-delay:${(Math.random() * 3).toFixed(2)}s"></i>`;
  }
  $('#stars').innerHTML = s;
}
function bindUI() {
  $('#cta').onclick = ctaClick;
  $('#cta2').onclick = cta2Click;
  $('#hFriends').onclick = openFriends;
  $('#hHome').onclick = hudHome;
  const hl = $('#hLook'); if (hl) hl.onclick = openLook;
  $('#hFire').onclick = () => { if (w3()) W.api.fireFront(); };
  $('#h2d').onclick = () => setMode(false);
  $('#hJump').onclick = () => { if (w3()) W.api.jump(); };
  $('#hDance').onclick = () => { if (w3()) toggleEmotes(); };
  const hf = $('#hFly'); if (hf) hf.onclick = () => { if (w3()) W.api.ride?.(); };
  /* on the unicorn, holding the Jump button (now Fly up) climbs */
  const hj = $('#hJump'); if (hj) { const up = on => () => { if (w3()) W.api.up?.(on); }; hj.addEventListener('pointerdown', up(true)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) hj.addEventListener(ev, up(false)); }
  $('#emo').onclick = e => { const b = e.target.closest('[data-emo]'); if (b) emote(b.dataset.emo, e.detail); };
  document.addEventListener('pointerdown', e => { if (!$('#emo').hidden && !e.target.closest('#emo, #hDance')) toggleEmotes(false); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#emo').hidden) { toggleEmotes(false); $('#hDance').focus(); } });
  $('#back').onclick = goLane;
  $('#houses').addEventListener('click', housesClick);
  $('#houses').addEventListener('keydown', e => { if (e.target === e.currentTarget && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); scrollHouses(e.key === 'ArrowRight' ? 1 : -1); } });
  $('#prevH').onclick = () => scrollHouses(-1);
  $('#nextH').onclick = () => scrollHouses(1);
  addEventListener('resize', () => { if (S.view === 'lane' && !w3()) navState(); });
  $('#home').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) homeAct(b.dataset.act, b); });
  $('#snd').onclick = toggleSound;
  $('#studioBtn').onclick = () => openStudio('people');
  $('#chatBtn').onclick = () => { if (S.chat.open) closeChat(); else openChat(); };
  $('#chatX').onclick = closeChat;
  $('#chatF').addEventListener('submit', sendChat);
  $('#chatL').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) removeChat(b); });
  $('#musicBtn').onclick = openMusic;
  $('#plX').onclick = closePlayer;
  $('#plNext').onclick = () => { if (MP.q.length) playAt(MP.i + 1); };
  $('#plPrev').onclick = () => { if (MP.q.length) playAt(MP.i - 1); };
  $('#ov').addEventListener('click', e => { if (e.target === e.currentTarget || e.target.closest('[data-x]')) closePanel(); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#ov').hidden) closePanel();
    else if (S.chat.open && $('#chat').contains(document.activeElement)) closeChat();
  });
  const g = () => { S.gest = true; };
  addEventListener('pointerdown', g, { capture: true, once: true });
  addEventListener('keydown', g, { capture: true, once: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}
function start(saved) {
  saved = saved && typeof saved === 'object' ? saved : {};
  if (saved.ci && typeof saved.ci === 'object' && saved.ci.favs) S.ci = { ...saved.ci, favs: { ...saved.ci.favs } };
  if (saved.v === 'home' && typeof saved.h === 'string') S.pend = saved.h;
  if (saved.w && typeof saved.w === 'object') W.snap = saved.w;
  buildSky();
  $('#lights').innerHTML = lightsHTML(28);
  $('#rlights').innerHTML = lightsHTML(22);
  setSoundBtn();
  bindUI();
  initFx();
  tick();
  setInterval(tick, 1000);
  setInterval(ambient, 2600);
  setInterval(() => { if (S.chat.open && !document.hidden) renderChat(); }, 30000);
  renderAll();
  connect();
  if (W.want) startWorld();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ v: S.view, h: S.visit, ci: S.ci, w: W.api ? W.api.snapshot() : W.snap }));
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
