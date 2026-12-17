/* Wirely data store: talks to the Node server when there is one,
   otherwise runs the same core logic in the browser (demo mode, saved on this device). */
(function () {
  const Core = window.WirelyCore;
  const KEY = 'wirely.db.v2', UKEY = 'wirely.uid', TKEY = 'wirely.token';
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable: keep in memory */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  let db = null;
  const persist = () => ls.set(KEY, JSON.stringify(db));
  const clone = (x) => JSON.parse(JSON.stringify(x));

  const Store = {
    mode: 'demo',
    uid: null,
    token: null,
    async init() {
      try {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 1500);
        const r = await fetch('api/health', { signal: ctl.signal });
        clearTimeout(t);
        if (r.ok && (await r.json()).ok) this.mode = 'server';
      } catch (e) { /* no server: demo mode */ }
      if (this.mode === 'demo') {
        try { db = JSON.parse(ls.get(KEY)); } catch (e) { db = null; }
        if (!db || db.v !== 2) { db = Core.seed(); persist(); }
        this.uid = ls.get(UKEY);
        if (this.uid && !db.users.some((u) => u.id === this.uid)) this.uid = null;
      } else {
        this.token = ls.get(TKEY);
      }
      return this.loggedIn();
    },
    loggedIn() { return this.mode === 'demo' ? !!this.uid : !!this.token; },
    async http(path, body) {
      const r = await fetch(path, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, this.token ? { Authorization: 'Bearer ' + this.token } : {}), body: JSON.stringify(body || {}) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (r.status === 401) { this.token = null; ls.del(TKEY); }
        throw new Error(data.error || 'Something went wrong. Try again.');
      }
      return data;
    },
    async auth(kind, a) {
      if (this.mode === 'server') {
        const r = await this.http('api/auth/' + kind, a);
        if (r.token) { this.token = r.token; ls.set(TKEY, r.token); }
        return true;
      }
      let u;
      if (kind === 'demo') u = db.users.find((x) => x.id === 'u_demo');
      else if (kind === 'demoOrg') u = db.users.find((x) => x.id === 'u_org1');
      else if (kind === 'resetRequest' || kind === 'reset') throw new Error('Password reset needs the Wirely server. In demo mode, just log in with your email.');
      else if (kind === 'signup') {
        if (String(a.password || '').length < 6) throw new Error('Use at least 6 characters for your password.');
        u = Core.createUser(db, a); persist();
      } else {
        u = Core.findByEmail(db, a.email);
        if (!u) throw new Error('No account with that email on this device. Sign up, or try the demo account.');
      }
      this.uid = u.id; ls.set(UKEY, u.id); return true;
    },
    async logout() {
      if (this.mode === 'server') { try { await this.http('api/auth/logout'); } catch (e) { /* ignore */ } this.token = null; ls.del(TKEY); }
      else { this.uid = null; ls.del(UKEY); }
    },
    async call(method, args) {
      if (this.mode === 'server') return this.http('api/rpc/' + method, args);
      const fn = Core.api[method];
      if (!fn) throw new Error('Unknown action.');
      const me = this.uid ? db.users.find((u) => u.id === this.uid) : null;
      const out = fn(db, me, args || {});
      persist();
      return clone(out);
    },
    demoCode(id) { if (this.mode !== 'demo') return null; const p = db.posts.find((x) => x.id === id); return p ? p.checkinCode : null; },
    resetDemo() { db = Core.seed(); persist(); this.uid = null; ls.del(UKEY); }
  };
  window.Store = Store;
})();
