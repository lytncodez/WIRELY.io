/* Wirely server — zero dependencies (Node 18+).
   Serves the app in ../client and a JSON API at /api. Data is kept in data/wirely.json. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Core = require('../client/core.js');

/* Password reset codes go by email when RESEND_API_KEY is set (https://resend.com);
   otherwise they are printed in the server log so you can test locally. */
async function sendResetEmail(to, code) {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.log(`[wirely] password reset code for ${to}: ${code}`); return; }
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM || 'Wirely <onboarding@resend.dev>', to, subject: 'Your Wirely reset code', text: `Your Wirely password reset code is ${code}. It expires in 15 minutes.` })
    });
  } catch (e) { console.error('[wirely] could not send reset email:', e.message); }
}

const PORT = process.env.PORT || 3000;
const CLIENT = path.join(__dirname, '..', 'client');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'wirely.json');
const SESSION_DAYS = 30;

fs.mkdirSync(DATA_DIR, { recursive: true });
let db;
try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch (e) { db = Core.seed(); }
db.sessions = db.sessions || {};
db.passwords = db.passwords || {};
db.resets = db.resets || {};
if (db.v !== 2) { const fresh = Core.seed(); Object.assign(db, fresh, { sessions: {}, passwords: {}, resets: {} }); }
if (!db.passwords.u_demo) db.passwords.u_demo = null; // the demo account signs in with the demo button only

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  }, 150);
}
save();

function hash(password, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(String(password), salt, 64).toString('hex');
}
function verify(password, stored) {
  if (!stored) return false;
  const [salt, h] = stored.split(':');
  const test = crypto.scryptSync(String(password), salt, 64);
  return crypto.timingSafeEqual(test, Buffer.from(h, 'hex'));
}
function startSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { userId, expires: Date.now() + SESSION_DAYS * 864e5 };
  save();
  return token;
}
function currentUser(req) {
  const m = /^Bearer (\w+)$/.exec(req.headers.authorization || '');
  const s = m && db.sessions[m[1]];
  if (!s || s.expires < Date.now()) return null;
  return db.users.find((u) => u.id === s.userId) || null;
}

const tries = new Map();
function limited(ip) {
  const now = Date.now(), t = (tries.get(ip) || []).filter((x) => now - x < 10 * 6e4);
  t.push(now); tries.set(ip, t);
  return t.length > 20;
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 3e6) { reject(new Error('That is too large to upload.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(new Error('Bad request.')); } });
  });
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
function serveStatic(req, res) {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(CLIENT, p));
  if (!file.startsWith(CLIENT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) return fs.readFile(path.join(CLIENT, 'index.html'), (e2, html) => { res.writeHead(e2 ? 404 : 200, { 'Content-Type': TYPES['.html'] }); res.end(html || 'Not found'); });
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (!url.pathname.startsWith('/api/')) return serveStatic(req, res);
  try {
    if (url.pathname === '/api/health') return send(res, 200, { ok: true });
    if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
    const body = await readBody(req);
    const ip = req.socket.remoteAddress;

    if (url.pathname === '/api/auth/signup') {
      if (limited(ip)) return send(res, 429, { error: 'Too many attempts. Wait a few minutes.' });
      if (String(body.password || '').length < 6) return send(res, 400, { error: 'Use at least 6 characters for your password.' });
      const u = Core.createUser(db, { name: body.name, email: body.email, role: body.role === 'org' ? 'org' : 'member' });
      db.passwords[u.id] = hash(body.password);
      return send(res, 200, { token: startSession(u.id) });
    }
    if (url.pathname === '/api/auth/login') {
      if (limited(ip)) return send(res, 429, { error: 'Too many attempts. Wait a few minutes.' });
      const u = Core.findByEmail(db, body.email);
      if (!u || !verify(body.password, db.passwords[u.id])) return send(res, 400, { error: 'That email and password do not match.' });
      return send(res, 200, { token: startSession(u.id) });
    }
    if (url.pathname === '/api/auth/demo' || url.pathname === '/api/auth/demoOrg') {
      if (process.env.DISABLE_DEMO) return send(res, 403, { error: 'The demo accounts are turned off.' });
      return send(res, 200, { token: startSession(url.pathname.endsWith('Org') ? 'u_org1' : 'u_demo') });
    }
    if (url.pathname === '/api/auth/resetRequest') {
      if (limited(ip)) return send(res, 429, { error: 'Too many attempts. Wait a few minutes.' });
      const u = Core.findByEmail(db, body.email);
      if (u) {
        const code = String(crypto.randomInt(100000, 1000000));
        db.resets[u.id] = { hash: hash(code), expires: Date.now() + 15 * 6e4, tries: 0 };
        save();
        await sendResetEmail(u.email, code);
      }
      return send(res, 200, { ok: true }); // same answer either way, so emails can't be discovered
    }
    if (url.pathname === '/api/auth/reset') {
      if (limited(ip)) return send(res, 429, { error: 'Too many attempts. Wait a few minutes.' });
      const u = Core.findByEmail(db, body.email);
      const r = u && db.resets[u.id];
      if (!r || r.expires < Date.now() || r.tries >= 5) return send(res, 400, { error: 'That code has expired. Ask for a new one.' });
      r.tries++;
      if (!verify(body.code, r.hash)) { save(); return send(res, 400, { error: 'That code is not right.' }); }
      if (String(body.password || '').length < 6) return send(res, 400, { error: 'Use at least 6 characters for your password.' });
      db.passwords[u.id] = hash(body.password);
      delete db.resets[u.id];
      Object.keys(db.sessions).forEach((t) => { if (db.sessions[t].userId === u.id) delete db.sessions[t]; });
      return send(res, 200, { token: startSession(u.id) });
    }
    if (url.pathname === '/api/auth/logout') {
      const m = /^Bearer (\w+)$/.exec(req.headers.authorization || '');
      if (m) { delete db.sessions[m[1]]; save(); }
      return send(res, 200, { ok: true });
    }
    const rpc = /^\/api\/rpc\/(\w+)$/.exec(url.pathname);
    if (rpc && Object.prototype.hasOwnProperty.call(Core.api, rpc[1])) {
      const me = currentUser(req);
      const open = ['home', 'post', 'events', 'org', 'search', 'profile'];
      if (!me && !open.includes(rpc[1])) return send(res, 401, { error: 'Please log in again.' });
      const out = Core.api[rpc[1]](db, me, body);
      save();
      return send(res, 200, out);
    }
    return send(res, 404, { error: 'Not found.' });
  } catch (e) {
    return send(res, 400, { error: e.message || 'Something went wrong.' });
  }
});

server.listen(PORT, () => console.log(`Wirely is running at http://localhost:${PORT}`));
