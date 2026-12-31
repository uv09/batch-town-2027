/* SoAC Niwas 2027 on the open web: Firebase Auth (Google, or email and password) and the Realtime Database,
   behind the same small runtime app.js speaks: window.claude.use('db' | 'room' | 'user').
   Everyone signs in with their own account. Each account gets one home, and each name can be claimed only once
   (claims/<name>, enforced by database.rules.json). Letters and postcards live in mail/<recipient>, readable only by them. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getDatabase, ref, get, set, update, remove, push, onValue, onChildAdded, onChildChanged, onChildRemoved, onDisconnect, serverTimestamp, query, orderByChild, startAt, endAt, goOffline, goOnline } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';

const CFG = window.BT_FIREBASE || null;
export const app = CFG && CFG.apiKey ? initializeApp(CFG) : null;
export const auth = app ? getAuth(app) : null;
export const rtdb = app ? getDatabase(app) : null;

/* ---------- the database, shaped like the one Claude gave the page ---------- */
const META = Object.freeze({ fromCache: false, hasPendingWrites: false });
const segs = p => String(p).split('/').filter(Boolean);
const clean = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
const snapDoc = (id, val) => { const has = val !== null && val !== undefined; return { id, exists: has, data: () => (has ? val : undefined), metadata: META }; };
const qsnap = o => { const docs = Object.keys(o || {}).sort().map(k => snapDoc(k, o[k])); return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: META }; };
/* the Realtime Database merges only the paths it is given, so nested objects are spelled out as paths */
function flat(o, pre = '', out = {}) {
  for (const [k, v] of Object.entries(o || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) { if (Object.keys(v).length) flat(v, pre + k + '/', out); }
    else out[pre + k] = v === undefined ? null : v;
  }
  return out;
}
function wrapErr(e) {
  const m = String((e && (e.code || e.message)) || 'error');
  return Object.assign(new Error(m), { code: /permission/i.test(m) ? 'permission_denied' : /network|disconnect|offline|unavailable/i.test(m) ? 'unavailable' : 'unknown' });
}
function docRef(path) {
  const id = segs(path).pop(), r = ref(rtdb, path);
  return {
    id, path,
    async get() { try { const s = await get(r); return snapDoc(id, s.exists() ? s.val() : null); } catch (e) { throw wrapErr(e); } },
    async set(data) { try { await set(r, clean(data)); } catch (e) { throw wrapErr(e); } },
    async update(data) { const u = flat(clean(data) || {}); try { if (Object.keys(u).length) await update(r, u); } catch (e) { throw wrapErr(e); } },
    async delete() { try { await remove(r); } catch (e) { throw wrapErr(e); } },
    onSnapshot(next, onErr) { return onValue(r, s => next(snapDoc(id, s.exists() ? s.val() : null)), e => onErr && onErr(wrapErr(e))); },
    collection: sub => colRef(path + '/' + sub)
  };
}
function colRef(path) {
  const api = {
    path,
    doc: id => docRef(path + '/' + (id || push(ref(rtdb, path)).key)),
    async add(data) { const d = api.doc(); await d.set(data); return d; },
    async get() { try { return qsnap((await get(ref(rtdb, path))).val()); } catch (e) { throw wrapErr(e); } },
    onSnapshot(next, onErr) { return onValue(ref(rtdb, path), s => next(qsnap(s.val())), e => onErr && onErr(wrapErr(e))); },
    where() { return api; }, orderBy() { return api; }, limit() { return api; }
  };
  return api;
}
/* several paths at once, all or nothing: claiming a name together with the home, or a postcard together with its sender record */
async function multi(paths) {
  const u = {};
  for (const [p, v] of Object.entries(paths || {})) u[segs(p).join('/')] = clean(v);
  try { await update(ref(rtdb), u); } catch (e) { throw wrapErr(e); }
}
const newId = path => push(ref(rtdb, path)).key;
const db = { doc: docRef, collection: colRef, multi, newId };

/* ---------- the live room: who is here, where everyone walks, and moments everyone sees ---------- */
function makeRoom() {
  const peer = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
  const meRef = ref(rtdb, `presence/${ME.uid}/${peer}`);
  /* where your character stands: pos/<uid> = { x, z, r, y, m, k, t }, k being the part of town you are in */
  const posRef = ref(rtdb, `pos/${ME.uid}`);
  let pres = {}, conn = false, peers = [], offset = 0, evOn = false, posLast = null, posOn = false;
  const pfns = new Set(), cfns = new Set(), tfns = {}, posFns = new Set();
  const writeMe = () => set(meRef, { p: pres, at: serverTimestamp() }).catch(() => {});
  const writePos = () => { if (posLast && conn) set(posRef, { ...posLast, t: serverTimestamp() }).catch(() => {}); };
  onValue(ref(rtdb, '.info/serverTimeOffset'), s => { offset = +s.val() || 0; });
  onValue(ref(rtdb, '.info/connected'), s => {
    conn = !!s.val();
    for (const f of cfns) f(conn);
    if (conn) onDisconnect(meRef).remove().then(writeMe).catch(() => {});
    if (conn && posOn) onDisconnect(posRef).remove().then(writePos).catch(() => {});
  });
  onValue(ref(rtdb, 'presence'), s => {
    const out = [];
    for (const [by, list] of Object.entries(s.val() || {})) for (const [p, x] of Object.entries(list || {})) {
      out.push(Object.freeze({ peer: p, by, isMe: p === peer, sameTab: p === peer, kind: 'viewer', guest: false, presence: (x && x.p) || {}, updatedAt: +(x && x.at) || 0 }));
    }
    peers = out;
    for (const f of pfns) f({ peers, joined: [], left: [], updated: [] });
  }, () => {});
  const listen = () => {
    if (evOn) return;
    evOn = true;
    onChildAdded(query(ref(rtdb, 'events'), orderByChild('at'), startAt(Date.now() + offset - 3000)), s => {
      const e = s.val();
      if (!e || e.p === peer) return;
      for (const f of tfns[e.t] || []) { try { f({ topic: e.t, data: e.d ?? null, peer: e.p, by: e.by, isMe: e.by === ME.uid, sameTab: false, kind: 'viewer', guest: false }); } catch { /* one bad listener */ } }
    }, () => {});
  };

  /* With 80 people, everyone hearing everyone would flood every phone. The avenue is cut into 12 slices (k 0-11),
     the plaza and the lawn inside are slice 12, and you hear only your own slice and the two beside it. */
  let zone = null, subs = [];
  const seenK = new Map(), gone = new Map();
  const each = (uid, v) => { for (const f of posFns) { try { f(uid, v); } catch { /* one bad listener */ } } };
  const rangesFor = z => (z === 12 ? [[12, 12]] : z === 0 ? [[0, 1], [11, 11]] : z === 11 ? [[10, 11], [0, 0]] : [[z - 1, z + 1]]);
  const inRanges = (k, rs) => rs.some(([a, b]) => k >= a && k <= b);
  function hear(z) {
    if (z === zone) return;
    zone = z;
    for (const u of subs) u();
    subs = [];
    if (z === null) { for (const uid of [...seenK.keys()]) each(uid, null); seenK.clear(); return; }
    const rs = rangesFor(z);
    for (const [uid, k] of [...seenK]) if (!inRanges(k, rs)) { seenK.delete(uid); each(uid, null); }
    for (const [a, b] of rs) {
      const q = query(ref(rtdb, 'pos'), orderByChild('k'), startAt(a), endAt(b));
      const got = s => { const v = s.val(); if (!v || typeof v !== 'object') return; clearTimeout(gone.get(s.key)); gone.delete(s.key); seenK.set(s.key, +v.k); each(s.key, v); };
      /* walking from one of your slices into the next arrives as a removal and an addition: wait a moment before letting them go */
      const lost = s => {
        const uid = s.key, k = +((s.val() || {}).k);
        clearTimeout(gone.get(uid));
        gone.set(uid, setTimeout(() => { gone.delete(uid); if (seenK.get(uid) === k) { seenK.delete(uid); each(uid, null); } }, 450));
      };
      subs.push(onChildAdded(q, got, () => {}), onChildChanged(q, got, () => {}), onChildRemoved(q, lost, () => {}));
    }
  }
  window.addEventListener('pagehide', () => { remove(meRef).catch(() => {}); if (posOn) remove(posRef).catch(() => {}); });
  return {
    async presence(patch) {
      for (const [k, v] of Object.entries(patch || {})) { if (v === null || v === undefined) delete pres[k]; else pres[k] = v; }
      pres = clean(pres) || {};
      await writeMe();
    },
    async emit(topic, data) {
      const local = { topic, data: data ?? null, peer, by: ME.uid, isMe: true, sameTab: true, kind: 'viewer', guest: false };
      for (const f of tfns[topic] || []) { try { f(local); } catch { /* one bad listener */ } }
      const r = push(ref(rtdb, 'events'));
      try { await set(r, { t: String(topic), d: clean(data ?? null), by: ME.uid, p: peer, at: serverTimestamp() }); } catch (e) { throw wrapErr(e); }
      onDisconnect(r).remove().catch(() => {});
      setTimeout(() => remove(r).catch(() => {}), 12000);
    },
    on(topic, fn) { (tfns[topic] ||= []).push(fn); listen(); return () => { tfns[topic] = (tfns[topic] || []).filter(x => x !== fn); }; },
    onPeers(fn) { pfns.add(fn); setTimeout(() => fn({ peers, joined: [], left: [], updated: [] }), 0); return () => pfns.delete(fn); },
    peers: () => peers,
    peerId: peer,
    serverNow: () => Date.now() + offset,
    /* d = { x, z, r, y, m, k } while you walk the town, null when you leave it */
    track(d) {
      if (!d) { posLast = null; hear(null); if (posOn) { posOn = false; onDisconnect(posRef).cancel().catch(() => {}); remove(posRef).catch(() => {}); } return; }
      posLast = d;
      if (Number.isInteger(d.k)) hear(d.k);
      if (!posOn) { posOn = true; if (conn) onDisconnect(posRef).remove().then(writePos).catch(() => {}); return; }
      writePos();
    },
    /* fn(uid, { x, z, r, y, m, k, t } or null) for everyone walking near you */
    watchPos(fn) { posFns.add(fn); return () => posFns.delete(fn); },
    connected: () => conn,
    onConnection(fn) { cfns.add(fn); setTimeout(() => fn(conn), 0); return () => cfns.delete(fn); }
  };
}
/* a tab left in the background lets go of its connection after a minute (the free plan allows 100 at once) */
let hideT = 0;
document.addEventListener('visibilitychange', () => {
  if (!rtdb) return;
  clearTimeout(hideT);
  if (document.hidden) hideT = setTimeout(() => goOffline(rtdb), 60000);
  else goOnline(rtdb);
});

/* ---------- who you are ---------- */
let ME = null;
const user = {
  me: async () => ({ id: ME.uid, name: ME.name, avatarUrl: '', color: '', email: null, isOwner: ME.host, canEdit: ME.host }),
  id: async () => ME.uid, name: async () => ME.name, isOwner: async () => ME.host, canEdit: async () => ME.host,
  can: async n => n === 'data.write',
  profiles: async ids => Object.fromEntries([].concat(ids).map(i => [i, { id: i, name: '', avatarUrl: '', color: '', email: null, isMe: i === ME.uid, guest: false, roles: null }])),
  search: async () => []
};

/* ---------- the front door: Google, or email and password ---------- */
const C = window.claude;
const $ = s => document.querySelector(s);
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let busy = false;
const LANTERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5v2.5" stroke="#fff3e3" stroke-width="1.6" stroke-linecap="round"/><rect x="6.5" y="4" width="11" height="3" rx="1" fill="#c2385a"/><path d="M7.4 7h9.2l-.9 11H8.3z" fill="#ffc14d"/><path d="M12 7v11" stroke="#d9822b" stroke-width="1.2"/><rect x="6.5" y="18" width="11" height="2.8" rx="1" fill="#c2385a"/></svg>';
const GLOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
/* Google won't sign people in inside the browsers built into Instagram, Facebook and similar apps */
const inApp = /Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|; wv\)/i.test(navigator.userAgent || '');
function doorHTML(mode) {
  if (mode === 'email') return `<form class="doorCard" id="doorF" autocomplete="on">${LANTERN}<h2 id="doorT">Sign in with email</h2><label for="dEm">Email</label><input id="dEm" type="email" autocomplete="username" required><label for="dPw">Password</label><input id="dPw" type="password" autocomplete="current-password" required><p class="msg" id="dMsg" role="status"></p><button class="b" type="submit" id="dGo">Sign in</button><button class="linkb" type="button" data-m="make">New here? Make an account</button><button class="linkb" type="button" data-m="reset">Forgot your password?</button><button class="linkb" type="button" data-m="start">Back</button></form>`;
  if (mode === 'make') return `<form class="doorCard" id="doorF" autocomplete="on">${LANTERN}<h2 id="doorT">Make your account</h2><label for="dNm">Your name</label><input id="dNm" type="text" maxlength="30" autocomplete="name" required><label for="dEm">Email</label><input id="dEm" type="email" autocomplete="username" required><label for="dPw">Password</label><input id="dPw" type="password" autocomplete="new-password" minlength="6" required><p class="note">At least 6 characters. You can sign in on any device with it.</p><p class="msg" id="dMsg" role="status"></p><button class="b" type="submit" id="dGo">Make my account</button><button class="linkb" type="button" data-m="email">I already have one</button><button class="linkb" type="button" data-m="start">Back</button></form>`;
  if (mode === 'reset') return `<form class="doorCard" id="doorF" autocomplete="on">${LANTERN}<h2 id="doorT">Reset your password</h2><p>We’ll email you a link to set a new one.</p><label for="dEm">Email</label><input id="dEm" type="email" autocomplete="username" required><p class="msg" id="dMsg" role="status"></p><button class="b" type="submit" id="dGo">Send the link</button><button class="linkb" type="button" data-m="email">Back</button></form>`;
  return `<form class="doorCard" id="doorF">${LANTERN}<h2 id="doorT">SoAC Niwas 2027</h2><p>Our batch’s little 3D town for 2027. Sign in to move in, leave letters at your friends’ homes and walk the town together.</p><button class="b gbtn" type="button" id="dG">${GLOGO}<span>Continue with Google</span></button><button class="b ghost" type="button" data-m="email">Use email instead</button>${inApp ? '<p class="note">Opened inside another app? Google sign-in may not work here. Open the link in Chrome or Safari, or use email.</p>' : ''}<p class="msg" id="dMsg" role="status"></p><p class="note">One home per person, and each name can be claimed only once.</p></form>`;
}
let doorMode = 'start';
function showDoor(msg, mode = doorMode) {
  doorMode = mode;
  let d = $('#door');
  if (!d) { d = document.createElement('div'); d.id = 'door'; d.className = 'door'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'doorT'); document.body.append(d); }
  d.hidden = false;
  d.innerHTML = doorHTML(mode);
  if (msg) $('#dMsg').textContent = msg;
  d.onclick = e => { const m = e.target.closest('[data-m]'); if (m) { const em = $('#dEm')?.value || ''; showDoor('', m.dataset.m); if (em && $('#dEm')) $('#dEm').value = em; } };
  const g = $('#dG');
  if (g) g.onclick = googleIn;
  $('#doorF').onsubmit = e => { e.preventDefault(); if (mode === 'email') emailIn(); else if (mode === 'make') emailMake(); else if (mode === 'reset') emailReset(); };
  setTimeout(() => { const f = $('#dNm') || $('#dEm') || g; if (f) f.focus(); }, 60);
}
function hideDoor() { const d = $('#door'); if (d) { d.hidden = true; d.innerHTML = ''; } }
function failText(e) {
  const c = (e && e.code) || '';
  if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return 'The Google window closed before you finished. Try again.';
  if (c === 'auth/popup-blocked') return 'Your browser blocked the Google window. Allow pop-ups for this site, or use email.';
  if (c === 'auth/operation-not-supported-in-this-environment' || c === 'auth/web-storage-unsupported') return 'Google sign-in doesn’t work in this browser. Open the link in Chrome or Safari, or use email.';
  if (c === 'auth/unauthorized-domain') return 'This site isn’t set up for Google sign-in yet. Use email for now.';
  if (c === 'auth/account-exists-with-different-credential') return 'This email already signs in another way. Use that one.';
  if (c === 'auth/email-already-in-use') return 'There’s already an account with this email. Sign in instead.';
  if (c === 'auth/invalid-email') return 'That email doesn’t look right.';
  if (c === 'auth/weak-password') return 'Use a password with at least 6 characters.';
  if (c === 'auth/too-many-requests') return 'Too many tries. Wait a minute, then try again.';
  if (c === 'auth/network-request-failed') return 'No connection. Check your internet and try again.';
  if (c === 'auth/missing-password') return 'Type your password.';
  if (/invalid|wrong-password|user-not-found|user-disabled/.test(c)) return 'That email and password don’t match.';
  return 'Couldn’t sign you in. Try again.';
}
async function attempt(label, fn) {
  if (busy) return;
  const b = $('#dGo') || $('#dG'), msg = $('#dMsg'), was = b ? b.innerHTML : '';
  busy = true; if (b) { b.disabled = true; b.textContent = label; } msg.textContent = '';
  try { await fn(); }
  catch (e) { if ($('#dMsg')) $('#dMsg').textContent = failText(e); }
  finally { busy = false; if (b && b.isConnected) { b.disabled = false; b.innerHTML = was; } }
}
function googleIn() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return attempt('Opening Google…', () => signInWithPopup(auth, p));
}
function emailIn() {
  const em = $('#dEm').value.trim(), pw = $('#dPw').value;
  if (!em || !pw) { $('#dMsg').textContent = 'Add your email and password.'; return; }
  return attempt('Signing in…', () => signInWithEmailAndPassword(auth, em, pw));
}
function emailMake() {
  const nm = String($('#dNm').value || '').replace(/\s+/g, ' ').trim().slice(0, 30), em = $('#dEm').value.trim(), pw = $('#dPw').value;
  if (!nm) { $('#dMsg').textContent = 'Add your name. It goes on your door.'; $('#dNm').focus(); return; }
  if (!em || pw.length < 6) { $('#dMsg').textContent = pw.length < 6 ? 'Use a password with at least 6 characters.' : 'Add your email.'; return; }
  return attempt('Making your account…', async () => {
    LS.set('bt-name', nm);
    const cred = await createUserWithEmailAndPassword(auth, em, pw);
    await updateProfile(cred.user, { displayName: nm }).catch(() => {});
  });
}
function emailReset() {
  const em = $('#dEm').value.trim();
  if (!em) { $('#dMsg').textContent = 'Add your email.'; return; }
  return attempt('Sending…', async () => {
    try { await sendPasswordResetEmail(auth, em); } catch (e) { if (!/user-not-found/.test((e && e.code) || '')) throw e; }
    showDoor('If that email has an account, a reset link is on its way. Check your inbox and spam.', 'email');
    $('#dEm').value = em;
  });
}
async function enter(u) {
  let hostUid = (await get(ref(rtdb, 'meta/host'))).val();
  /* the person who sets the town up opens it once with ?host and signs in first: that makes them the host, for good */
  if (!hostUid && /[?&]host\b/.test(location.search)) { try { await set(ref(rtdb, 'meta/host'), u.uid); hostUid = u.uid; } catch { /* someone was first */ } }
  ME = { uid: u.uid, host: hostUid === u.uid, name: String(u.displayName || LS.get('bt-name') || '').trim().slice(0, 40) || 'Friend' };
  C.signOut = leave;
  hideDoor();
  C._done({ db, room: makeRoom(), user });
}
async function leave() {
  try { await signOut(auth); } catch { /* already out */ }
  location.reload();
}
function showRetry(text) {
  showDoor('');
  $('#doorF').innerHTML = `${LANTERN}<h2 id="doorT">SoAC Niwas didn’t answer</h2><p>${esc(text)}</p><button class="b" type="button" id="dRe">Try again</button><button class="linkb" type="button" id="dOut">Sign out</button>`;
  $('#dRe').onclick = () => location.reload();
  $('#dOut').onclick = leave;
}
function boot() {
  if (!app) { C._done(null); return; }
  onAuthStateChanged(auth, async u => {
    if (!u) { if (ME) { location.reload(); return; } showDoor(''); return; }
    if (ME) { if (ME.uid !== u.uid) location.reload(); return; }
    try { await enter(u); }
    catch { showRetry('Check your internet connection, then try again.'); }
  });
}
if (C && C.web) boot();
