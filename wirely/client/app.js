/* Wirely app UI — plain JavaScript, no build step. */
(function () {
  const $app = document.getElementById('app');
  const A = window.Avatars, Core = window.WirelyCore, Store = window.Store;
  const LOGO = 'icons/logo.png', ICON = 'icons/icon-192.png';
  const TC = Core.TYPE_COLOR;

  const S = {
    screen: 'splash', ob: 0, authMode: 'signup', role: 'member', resetStep: 1, resetEmail: '', err: '', info: '', busy: false,
    tab: 'home', chip: 'All', seg: 'Active', cat: 'All', city: 'Anywhere', day: null, q: '',
    sheet: null, toast: '', me: null, notifs: [], data: {}, picks: [], interests: [], pickCity: 'Accra', pop: null,
    feed: [], feedPage: 0, feedMore: false, loadingMore: false, theme: 'system'
  };
  const posts = {};
  const index = (list) => (list || []).forEach((p) => { if (p && p.id) posts[p.id] = Object.assign(posts[p.id] || {}, p); });
  const isOrg = () => !!(S.me && S.me.role === 'org');

  /* ---------- theme ---------- */
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* not available */ } } };
  function applyTheme() {
    const r = document.documentElement;
    if (S.theme === 'system') delete r.dataset.theme; else r.dataset.theme = S.theme;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = S.screen === 'splash' ? '#000000' : getComputedStyle(r).getPropertyValue('--paper').trim() || '#F7F5F1';
  }
  S.theme = ls.get('wirely.theme') || 'system';

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const one = (s) => String(s || '').replace(/\n/g, ' ');
  const P = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    brief: '<path d="M4 8h16v12H4zM9 8V5h6v3M4 13h16"/>',
    dash: '<path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"/>',
    cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>',
    user: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
    save: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pin: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    image: '<path d="M4 5h16v14H4z"/><circle cx="9" cy="10" r="2"/><path d="M4 17l5-4 4 3 3-2 4 3"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    gift: '<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    door: '<path d="M6 3h12v18H6zM14 12h.01"/>',
    moon: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>'
  };
  const ic = (n, extra) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${extra || ''}>${P[n] || ''}</svg>`;
  const tick = (on) => on ? `<span class="tick" title="Verified organisation" aria-label="Verified">${ic('check')}</span>` : '';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const ago = (iso) => { const m = (Date.now() - new Date(iso)) / 6e4; if (m < 60) return Math.max(1, Math.round(m)) + 'm'; if (m < 1440) return Math.round(m / 60) + 'h'; return Math.round(m / 1440) + 'd'; };
  const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function left(iso) {
    const h = (new Date(iso) - Date.now()) / 36e5;
    if (h <= 0) return { n: '0', u: 'closed', short: 'Closed' };
    if (h < 24) { const n = Math.max(1, Math.ceil(h)); return { n, u: n === 1 ? 'hour' : 'hours', short: n + 'h' }; }
    const d = Math.floor(h / 24), r = Math.floor(h % 24), n = Math.ceil(h / 24);
    return { n, u: n === 1 ? 'day' : 'days', short: d + 'd' + (r ? ' ' + r + 'h' : '') };
  }
  const TYPE = { internship: 'Internship', job: 'Part-time', event: 'Event', course: 'Course', training: 'Training', update: 'Update' };
  const DOTC = { internship: '#FF6FA0', job: '#F5C37A', event: '#B9A8FF', course: '#7DDB9A', training: '#7FD0F5', update: '#FDE1D2' };
  const verb = (p) => (p.type === 'internship' || p.type === 'job') ? 'applied' : p.type === 'course' ? 'enrolled' : 'going';
  const soon = (p) => p.date && new Date(p.date) - Date.now() < 12 * 36e5 && new Date(p.date) - Date.now() > -12 * 36e5;
  function cta(p) {
    if (p.type === 'update') return null;
    if (p.isOwner) return 'Manage';
    if (isOrg()) return null;
    if (p.type === 'internship' || p.type === 'job') return p.applied ? (p.stage >= 5 ? 'Joined' : p.stage === -1 ? 'Closed' : 'Applied ✓') : 'Apply';
    if (p.type === 'course') return p.completed ? 'Completed ✓' : p.enrolled ? 'Enrolled ✓' : 'Enroll';
    if (p.checkedIn) return 'Attended ✓';
    if (p.subscribed && soon(p)) return 'Check in';
    return p.subscribed ? 'Going ✓' : 'Register';
  }
  const ctaOn = (p) => !p.isOwner && (p.applied || p.enrolled || (p.subscribed && !soon(p)) || p.checkedIn);
  const initials = (s) => String(s || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  function av(ent, size, opts) {
    opts = opts || {};
    const st = `style="width:${size}px;height:${size}px"`;
    if (!ent) return `<span class="av" ${st}></span>`;
    const sq = opts.sq || ent.isOrg;
    if (ent.photo) return `<span class="av ${sq ? 'sq' : ''}" ${st}><img src="${esc(ent.photo)}" alt=""></span>`;
    const org = opts.org || ent.isOrg;
    return `<span class="av ${sq ? 'sq' : ''}" ${st}>${A.avatar(org ? (ent.orgId || ent.id) : ent.id, org ? { face: false, label: initials(ent.name) } : {})}</span>`;
  }
  const byAv = (p, size) => p.org ? av(p.org, size, { org: true, sq: true }) : av(p.author, size, { sq: true });
  const byLink = (p, inner) => p.org ? `<button data-a="org" data-id="${p.org.id}" style="display:flex">${inner}</button>` : p.author ? `<button data-a="person" data-id="${p.author.id}" style="display:flex">${inner}</button>` : inner;
  function stub(p) {
    if (p.type === 'update') return '';
    if ((p.type === 'event' || p.type === 'training') && p.date) { const d = new Date(p.date); return `<small>${MON[d.getMonth()]}</small><strong>${d.getDate()}</strong><em>${DOW[d.getDay()]}</em>`; }
    const iso = p.type === 'course' ? p.date : p.deadline;
    if (!iso) return '';
    const l = left(iso);
    return `<small>${p.type === 'course' ? 'Starts' : 'Closes'}</small><strong>${l.n}</strong><em>${l.u}</em>`;
  }
  const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
  function proof(p) {
    if (p.type === 'update') return '';
    if (p.friends && p.friends.length) {
      const names = p.friends.map((f) => one(f.name).split(' ')[0]);
      const others = p.going - p.friends.length;
      return `<div class="proof"><span class="stackav">${p.friends.map((f) => av(f, 22)).join('')}</span><span><b style="color:var(--ink)">${esc(names.join(', '))}</b>${others > 0 ? ` and ${others} others` : ''} ${verb(p)}</span></div>`;
    }
    return `<div class="proof"><span class="stackav">${[0, 1, 2].map((i) => av({ id: p.id + i }, 22)).join('')}</span><span>${p.going} ${verb(p)}</span></div>`;
  }

  /* ---------- views: entry ---------- */
  function vSplash() {
    return `<section class="screen splash"><div class="glow"></div><img src="${LOGO}" alt="Wirely"><p>Find what's next.</p>
    <div class="go"><button class="btn light" data-a="start">${Store.loggedIn() ? 'Continue' : 'Get started'}</button></div></section>`;
  }
  const SLIDES = [
    { bg: '#F6CDD3', t: "Find\nwhat's next.", b: 'Jobs, internships, events and courses, all in one feed made for where you are right now.',
      art: '<rect x="58" y="96" width="150" height="104" rx="18" fill="#fff"/><rect x="44" y="76" width="150" height="104" rx="18" fill="#fff"/><rect x="30" y="56" width="150" height="104" rx="18" fill="#fff"/><circle cx="62" cy="88" r="14"/><path d="M86 82h66M86 96h44M46 122h118M46 138h80M214 40v22M203 51h22M226 150l8 8M234 150l-8 8M30 210c20-10 40 10 60 0"/>' },
    { bg: '#F5C37A', t: 'Go where\nthings\nhappen.', b: 'Workshops, webinars and meetups near you. Register in one tap, then check in at the door.',
      art: '<rect x="40" y="60" width="180" height="150" rx="20" fill="#fff"/><path d="M40 100h180M84 44v32M176 44v32"/><rect x="64" y="122" width="30" height="26" rx="6"/><rect x="115" y="122" width="30" height="26" rx="6" fill="#141414"/><rect x="166" y="122" width="30" height="26" rx="6"/><rect x="64" y="164" width="30" height="26" rx="6"/><rect x="115" y="164" width="30" height="26" rx="6"/><path d="M200 214c0-16 12-28 12-40a12 12 0 0 0-24 0c0 12 12 24 12 40z" fill="#fff"/><circle cx="200" cy="174" r="4"/>' },
    { bg: '#CBC2F7', t: 'Proof that\nyou showed\nup.', b: 'Events you check in to, courses you finish and internships your organisation confirms become verified badges on your profile.',
      art: '<rect x="56" y="40" width="148" height="190" rx="22" fill="#fff"/><circle cx="130" cy="92" r="26"/><path d="M96 140h68M108 156h44"/><rect x="80" y="176" width="44" height="30" rx="8" fill="#141414"/><rect x="136" y="176" width="44" height="30" rx="8"/><path d="M212 70l10-4M214 92h12M38 120l-10-4M36 142H24"/><path d="M192 30l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff"/>' }
  ];
  function vOb() {
    const s = SLIDES[S.ob];
    return `<section class="screen ob" style="background:${s.bg}">
      <div class="between" style="align-items:flex-start"><h1 class="display">${esc(s.t)}</h1><div class="dots">${SLIDES.map((_, i) => `<span class="${i === S.ob ? 'on' : ''}"></span>`).join('')}</div></div>
      <div class="art"><svg viewBox="0 0 260 260" fill="none" stroke="#141414" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${s.art}</svg></div>
      <p>${esc(s.b)}</p>
      <div class="actions"><button class="btn line" data-a="obSkip">Skip</button><button class="btn" data-a="obNext">${S.ob === 2 ? 'Get started' : 'Next'}</button></div></section>`;
  }
  function vAuth() {
    if (S.authMode === 'reset') return vReset();
    const up = S.authMode === 'signup', org = S.role === 'org';
    return `<section class="screen auth">
      <div class="badge"><img src="${ICON}" alt="Wirely icon"></div>
      <div><h1 class="display">${up ? 'Join Wirely' : 'Welcome back'}</h1><p class="muted" style="margin-top:6px">${up ? 'Create your account in seconds.' : "Log in to see what's new for you today."}</p></div>
      <div class="seg2" role="tablist"><button class="${up ? 'on' : ''}" data-a="authTab" data-v="signup" role="tab" aria-selected="${up}">Sign up</button><button class="${!up ? 'on' : ''}" data-a="authTab" data-v="login" role="tab" aria-selected="${!up}">Log in</button></div>
      ${up ? `<div class="seg2"><button class="${!org ? 'on' : ''}" data-a="role" data-v="member" aria-pressed="${!org}">I'm looking</button><button class="${org ? 'on' : ''}" data-a="role" data-v="org" aria-pressed="${org}">We're an organisation</button></div>` : ''}
      ${S.err ? `<div class="err" role="alert">${esc(S.err)}</div>` : ''}${S.info ? `<div class="ok" role="status">${esc(S.info)}</div>` : ''}
      <form data-form="auth" class="stack" style="gap:14px">
        ${up ? `<div class="field"><label for="f-name">${org ? 'Organisation name' : 'Full name'}</label><input id="f-name" name="name" autocomplete="${org ? 'organization' : 'name'}" required></div>` : ''}
        <div class="field"><label for="f-email">${org ? 'Work email' : 'Email'}</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="f-pass">Password</label><input id="f-pass" name="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="6" required></div>
        <button class="btn" ${S.busy ? 'disabled' : ''}>${up ? 'Create account' : 'Log in'}</button>
      </form>
      ${!up && Store.mode === 'server' ? '<button class="link" data-a="forgot" style="align-self:center">Forgot your password?</button>' : ''}
      ${up && org ? '<p class="note">New organisations show as "verification pending" until the Wirely team confirms them.</p>' : ''}
      <div class="two"><button class="btn line sm" style="width:100%" data-a="demo" data-v="member">Try as a member</button><button class="btn line sm" style="width:100%" data-a="demo" data-v="org">Try as Studio Kora</button></div>
      ${Store.mode === 'demo' ? '<p class="note">Demo mode: accounts and activity are saved on this device only.</p>' : ''}
    </section>`;
  }
  function vReset() {
    return `<section class="screen auth">
      <div class="badge"><img src="${ICON}" alt="Wirely icon"></div>
      <div><h1 class="display">Reset password</h1><p class="muted" style="margin-top:6px">${S.resetStep === 1 ? "We'll email you a 6-digit code." : `Enter the code we sent to ${esc(S.resetEmail)}.`}</p></div>
      ${S.err ? `<div class="err" role="alert">${esc(S.err)}</div>` : ''}
      ${S.resetStep === 1 ? `<form data-form="resetRequest" class="stack" style="gap:14px"><div class="field"><label for="r-email">Email</label><input id="r-email" name="email" type="email" autocomplete="email" required></div><button class="btn">Send code</button></form>`
        : `<form data-form="reset" class="stack" style="gap:14px"><div class="field"><label for="r-code">Code</label><input id="r-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></div><div class="field"><label for="r-pass">New password</label><input id="r-pass" name="password" type="password" autocomplete="new-password" minlength="6" required></div><button class="btn">Save and log in</button></form>`}
      <button class="link" data-a="authTab" data-v="login" style="align-self:center">Back to log in</button></section>`;
  }
  function vInterests() {
    return `<section class="screen auth">
      <div><h1 class="display">Make it yours</h1><p class="muted" style="margin-top:6px">Pick your skills and interests so Wirely can show what fits you.</p></div>
      <h2 class="h2">Your skills</h2>
      <div class="pickgrid">${Core.SKILLS.map((s) => chipPick('pick', s, S.picks.includes(s))).join('')}</div>
      <h2 class="h2">What are you into?</h2>
      <div class="pickgrid">${Core.CATS.map((c) => chipPick('pickInt', c, S.interests.includes(c))).join('')}</div>
      <h2 class="h2">Where are you based?</h2>
      <div class="pickgrid">${Core.CITIES.filter((c) => c !== 'Online').map((c) => chipPick('pickCity', c, S.pickCity === c)).join('')}</div>
      <form data-form="interests" class="stack" style="gap:14px">
        <div class="field"><label for="f-head">Headline (optional)</label><input id="f-head" name="headline" placeholder="e.g. Design student · Illustrator"></div>
        <button class="btn">Let's go</button>
      </form></section>`;
  }
  const chipPick = (a, v, on) => `<button type="button" class="chip ${on ? 'on' : ''}" data-a="${a}" data-v="${esc(v)}" aria-pressed="${on}">${esc(v)}</button>`;

  /* ---------- home ---------- */
  function postCard(p) {
    const c = cta(p), s = stub(p);
    return `<article class="post">
      <div class="head">${byLink(p, byAv(p, 40))}
        <div class="who"><b>${esc(p.by)}${tick(p.verified)}</b><span>${esc(p.city)} · ${ago(p.createdAt)}</span></div>
        <span class="tag" style="--c:${p.color}">${TYPE[p.type]}</span></div>
      ${p.image ? `<button data-a="open" data-id="${p.id}" style="display:block;width:100%"><img class="pimg" src="${esc(p.image)}" alt=""></button>` : ''}
      <button class="ticket" style="--c:${p.color}" data-a="open" data-id="${p.id}" aria-label="Open ${esc(one(p.title))}">
        <div class="l"><span class="kick">${esc(p.kicker)}</span><span class="title">${esc(p.title)}</span></div>
        ${s ? `<div class="stub">${s}</div><span class="notch t"></span><span class="notch b"></span>` : ''}
      </button>
      ${p.body ? `<p class="body">${esc(p.body)}</p>` : ''}
      ${p.fits.length || (p.near && p.type !== 'update') ? `<div class="fits">${p.fits.length ? '<span>Fits you</span>' + p.fits.map((f) => `<span class="fit">✓ ${esc(f)}</span>`).join('') : ''}${p.near && p.type !== 'update' ? '<span class="badge-near">Near you</span>' : ''}</div>` : ''}
      ${proof(p)}
      <div class="actions">
        <button class="like ${p.liked ? 'on' : ''}" data-a="like" data-id="${p.id}" aria-pressed="${p.liked}" aria-label="Like, ${p.likes} likes"><span class="${S.pop === p.id ? 'pop' : ''}" style="display:flex">${ic('heart')}</span>${p.likes}</button>
        <button class="like" data-a="open" data-id="${p.id}" data-v="comments" aria-label="Comments, ${p.comments}">${ic('chat')}${p.comments || ''}</button>
        <button class="ghost" data-a="send" data-id="${p.id}" aria-label="Send">${ic('send')}</button>
        <button class="ghost save ${p.saved ? 'on' : ''}" data-a="save" data-id="${p.id}" aria-pressed="${p.saved}" aria-label="Save">${ic('save')}</button>
        ${c ? `<button class="btn sm cta ${ctaOn(p) ? 'done' : ''}" data-a="act" data-id="${p.id}">${c}</button>` : ''}
      </div></article>`;
  }
  function cluster(title, list, sub) {
    if (!list || !list.length) return '';
    return `<section class="cluster"><div><h2 class="display" style="font-size:22px">${esc(title)}</h2><p style="font-size:13px;margin-top:2px">${esc(sub)}</p></div>
      <div class="hscroll">${list.map((p) => `<button class="cl-card" data-a="open" data-id="${p.id}"><span class="top" style="--c:${p.color}">${p.date && (p.type === 'event' || p.type === 'training') ? `${new Date(p.date).getDate()} ${MON[new Date(p.date).getMonth()]}` : left(p.deadline || p.date).short + ' left'}</span><b>${esc(one(p.title))}</b><span>${esc(p.by)}${p.fits.length ? ' · fits ' + p.fits.length + ' of your skills' : ' · ' + esc(p.city)}</span></button>`).join('')}</div></section>`;
  }
  function vHome() {
    const d = S.data.home;
    if (!d) return loading();
    const first = S.me && !isOrg() ? one(S.me.realName || S.me.name).split(' ')[0] : '';
    const chips = ['All', 'Following', 'Jobs', 'Internships', 'Events', 'Learning', 'Training'];
    const n = d.fresh;
    let feed = '';
    S.feed.forEach((p, i) => {
      feed += postCard(posts[p.id] || p);
      if (S.chip === 'All' && i === 1) feed += cluster(`This week in ${d.city}`, d.near, 'Events and workshops near you');
      if (S.chip === 'All' && i === 4) feed += cluster('Picked for you', d.forYou, 'Internships and jobs that match your skills');
    });
    return `<div class="stack">
      <div class="between"><span class="wordmark">wirely<b>*</b></span><div class="row" style="gap:8px">
        <button class="icon-btn" data-a="search" aria-label="Search">${ic('search')}</button>
        <button class="icon-btn" data-a="notifs" aria-label="Notifications${S.notifs.length ? ', ' + S.notifs.length + ' new' : ''}">${ic('bell')}${S.notifs.length ? '<span class="dot"></span>' : ''}</button></div></div>
      <div><p class="muted" style="font-size:13px;margin-bottom:4px">${DAYS[new Date().getDay()]}, ${new Date().getDate()} ${MON[new Date().getMonth()]}</p>
        <h1 class="display h1">${greet()}${first ? ', ' + esc(first) : ''}.<br>${isOrg() ? "Here's what's happening." : n ? n + (n === 1 ? ' pick fits' : ' picks fit') + ' you.' : "See what's new."}</h1></div>
      ${d.closing.length ? `<div class="stack" style="gap:10px"><h2 class="h2">Closing soon</h2>
        <div class="hscroll">${d.closing.map((p) => `<button class="closing" style="--c:${DOTC[p.type]}" data-a="open" data-id="${p.id}">
          <span class="k"><i></i>${TYPE[p.type]}</span><span class="t">${left(p.deadline).short}</span>
          <span><span class="n">${esc(one(p.title))}</span><span class="o">${esc(p.by)}</span></span></button>`).join('')}</div></div>` : ''}
      <div class="chips">${chips.map((c) => `<button class="chip ${S.chip === c ? 'on' : ''}" data-a="chip" data-v="${c}" aria-pressed="${S.chip === c}">${c}</button>`).join('')}</div>
      ${S.feed.length ? feed : S.chip === 'Following' ? empty('Follow people and organisations', 'Tap Follow on any profile or organisation and their posts will show up here.', 'search', 'Find people to follow') : empty('Nothing here yet', 'Try another filter, or post something yourself.', 'compose', 'Create a post')}
      ${S.feedMore ? `<div class="more">${S.loadingMore ? 'Loading more…' : '<button class="btn line sm" data-a="more">Load more</button>'}</div>` : S.feed.length > 3 ? '<p class="more">You\'re all caught up ✦</p>' : ''}
    </div>`;
  }

  /* ---------- internships (members) ---------- */
  function vIntern() {
    const d = S.data.intern;
    if (!d) return loading();
    const tiles = [['Active', d.counts.active, TC.internship], ['Pending', d.counts.pending, TC.event], ['Browse', d.counts.browse, TC.job]];
    let body = '';
    if (S.seg === 'Active') {
      body = d.active.length ? d.active.map(activeCard).join('') : empty('No active internship yet', 'When you accept an offer, your weeks, tasks and progress live here.', 'seg', 'Browse internships', 'Browse');
      if (d.done.length) body += `<h2 class="h2">Completed</h2>` + d.done.map((x) => `<div class="card"><div class="row">${byAv(x.post, 44)}<div style="flex:1"><b>${esc(one(x.post.title))}</b><div class="muted" style="font-size:13px">${esc(x.post.by)} confirmed this · on your profile</div></div><span class="tag" style="--c:${TC.course}">Done</span></div></div>`).join('');
    } else if (S.seg === 'Pending') {
      body = d.pending.length ? d.pending.map(pendingCard).join('') : empty('No applications in progress', 'Apply to an internship and track every step here.', 'seg', 'Browse internships', 'Browse');
      if (d.declined.length) body += `<h2 class="h2">Closed</h2>` + d.declined.map((x) => `<div class="card"><div class="row">${byAv(x.post, 44)}<div style="flex:1"><b>${esc(one(x.post.title))}</b><div class="muted" style="font-size:13px">${esc(x.post.by)} went with someone else this time.</div></div><button class="btn line xs" data-a="withdraw" data-id="${x.id}">Remove</button></div></div>`).join('');
    } else {
      body = d.browse.length ? d.browse.map(browseCard).join('') : empty('You have seen them all', 'New internships show up here as soon as they are posted.');
    }
    return `<div class="stack">
      <div style="position:relative"><h1 class="display" style="font-size:34px">Internships</h1><p class="muted" style="margin-top:4px;font-size:14px">Your journey so far, and what's next.</p>
        <svg width="70" height="50" viewBox="0 0 70 50" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="position:absolute;right:0;top:0"><path d="M52 6v14M45 13h14M14 30l6 6M20 30l-6 6M30 44c8-6 16 6 24 0"/></svg></div>
      <div class="tiles">${tiles.map(([l, n, c]) => `<button class="tile ${S.seg === l ? 'on' : ''}" style="--c:${c}" data-a="seg" data-v="${l}" aria-pressed="${S.seg === l}"><strong>${n}</strong><span>${l}</span></button>`).join('')}</div>
      ${body}</div>`;
  }
  function activeCard(x) {
    const p = x.post, cells = Math.min(x.weeks, 12), filled = Math.round(x.week / x.weeks * cells);
    const C = 2 * Math.PI * 34, dash = (x.week / x.weeks) * C;
    const next = x.tasks.find((t) => !t.done), done = x.tasks.filter((t) => t.done).length;
    return `<div class="hero" style="--c:${p.color}">
      <span class="sticker" style="--c:#F5C37A">${p.paid ? 'PAID' : 'LIVE'}</span>
      <div class="row">${byAv(p, 44)}<div><b style="font-size:14px">${esc(p.by)}${tick(p.verified)}</b><div style="font-size:12px">${esc(p.city)} · ${esc(p.mode)}</div></div></div>
      <div class="between"><span class="display" style="font-size:32px;line-height:1.02;white-space:pre-line">${esc(p.title)}</span>
        <div class="ring"><svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="34" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="9"/><circle cx="42" cy="42" r="34" fill="none" stroke="#141414" stroke-width="9" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 42 42)"/></svg><div><b>${x.week}/${x.weeks}</b><span>weeks</span></div></div></div>
      <div class="weeks">${Array.from({ length: cells }, (_, i) => `<span class="${i < filled ? 'on' : ''}"></span>`).join('')}</div>
      <div class="next"><div class="cal"><small>${DOW[new Date().getDay()].toUpperCase()}</small>${new Date().getDate()}</div><div style="flex:1"><div style="font-size:12px;color:#CFCBC4">Up next</div><div style="font-weight:600;font-size:14px">${next ? esc(next.text) : 'All caught up'}</div></div></div>
      <div class="tasks">${x.tasks.map((t) => `<button class="task ${t.done ? 'done' : ''}" data-a="task" data-app="${x.id}" data-id="${t.id}" aria-pressed="${t.done}"><span class="box">${t.done ? ic('check', ' style="width:14px;height:14px;stroke-width:3"') : ''}</span><span>${esc(t.text)}</span></button>`).join('')}
        <form class="addtask" data-form="task" data-app="${x.id}"><label class="sr" for="nt-${x.id}">New task</label><input id="nt-${x.id}" name="text" placeholder="Add a task…"><button class="btn xs">Add</button></form></div>
      <div class="mini"><div style="--c:${TC.event}"><span>Tasks done</span><b>${done}</b><span>${x.tasks.length - done} still to do</span></div><div style="--c:${TC.course}"><span>Skills</span><b>${p.skills.length}</b><span>${esc(p.skills.join(', '))}</span></div></div>
      ${x.completionRequested ? `<div class="hint" style="--c:rgba(255,255,255,.7)">Waiting for ${esc(p.by)} to confirm you finished. It goes on your profile once they do.</div>` : `<button class="btn ghostline sm" style="align-self:flex-start" data-a="complete" data-id="${x.id}">I've finished this internship</button>`}
    </div>`;
  }
  function pendingCard(x) {
    const p = x.post;
    const st = { 1: null, 2: ['Seen!', TC.event], 3: ['Interview!', TC.job], 4: ['OFFER!', TC.course] }[x.stage];
    const hint = { 1: [`Applied ${ago(x.appliedAt)} ago. ${esc(p.by)} will update you here.`, '#DDF3E4'], 2: ['They looked at your application. Next comes the interview stage.', '#E9E4FD'], 3: ['You have an interview. Read the role again and prepare two questions.', '#FFF0D6'], 4: ['You got an offer! Accept it to start your internship.', '#DDF3E4'] }[x.stage];
    return `<div class="card">
      ${st ? `<span class="sticker" style="--c:${st[1]};--r:-6deg">${st[0]}</span>` : ''}
      <button class="row" data-a="open" data-id="${p.id}" style="text-align:left">${byAv(p, 48)}<div style="flex:1;min-width:0"><b style="font-size:16px">${esc(one(p.title))}</b><div class="muted" style="font-size:13px">${esc(p.by)} · ${esc(p.mode)}${p.paid ? ' · Paid' : ''}</div></div></button>
      <div class="steps">${['Applied', 'Reviewed', 'Interview', 'Offer'].map((l, i) => `<div class="${i < x.stage ? 'on' : ''} ${i === x.stage - 1 ? 'cur' : ''}"><i></i>${l}</div>`).join('')}</div>
      <div class="hint" style="--c:${hint[1]}">${hint[0]}</div>
      <div class="row" style="flex-wrap:wrap">${x.stage === 4 ? `<button class="btn sm" data-a="accept" data-id="${x.id}">Accept offer</button>` : x.canSimulate ? `<button class="btn sm" data-a="simulate" data-id="${x.id}" title="This organisation is not on Wirely yet, so you can simulate their reply">Simulate reply</button>` : ''}
        <button class="btn line sm" data-a="withdraw" data-id="${x.id}">Withdraw</button></div></div>`;
  }
  function browseCard(p) {
    const fresh = Date.now() - new Date(p.createdAt) < 2 * 864e5;
    const stk = fresh ? 'NEW' : p.paid ? 'PAID' : p.going > 40 ? 'HOT' : null;
    return `<div class="card color" style="--c:${p.color}">
      ${stk ? `<span class="sticker" style="--r:7deg">${stk}</span>` : ''}
      <div class="row">${byLink(p, byAv(p, 40))}<b style="font-size:13px">${esc(p.by)}${tick(p.verified)} · ${esc(p.city)}</b></div>
      <button data-a="open" data-id="${p.id}" class="display" style="font-size:28px;line-height:1.02;text-align:left;white-space:pre-line">${esc(p.title)}</button>
      <div class="tagrow">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      ${p.fits.length ? `<div class="fits"><span style="color:#3a3632">Fits you</span>${p.fits.map((f) => `<span class="fit">✓ ${esc(f)}</span>`).join('')}</div>` : ''}
      <div class="row"><span style="flex:1;font-size:13px;font-weight:600;display:flex;align-items:center;gap:6px">${ic('clock', ' style="width:16px;height:16px"')}Closes in ${left(p.deadline).n} ${left(p.deadline).u}</span>
        <button class="icon-btn save ${p.saved ? 'on' : ''}" style="background:#fff;color:#141414" data-a="save" data-id="${p.id}" aria-label="Save" aria-pressed="${p.saved}">${ic('save')}</button>
        <button class="btn sm dark" data-a="act" data-id="${p.id}">Apply</button></div></div>`;
  }

  /* ---------- dashboard (organisations) ---------- */
  function vDash() {
    const d = S.data.dash;
    if (!d) return loading();
    const o = d.org;
    const stats = [['Open posts', d.stats.open, TC.job], ['Applicants', d.stats.applicants, TC.internship], ['New to review', d.stats.fresh, TC.course], ['Registered', d.stats.attendees, TC.event]];
    return `<div class="stack">
      <div class="between"><div><h1 class="display" style="font-size:34px">Dashboard</h1><p class="muted" style="font-size:14px;margin-top:4px">${esc(o.name)}${tick(o.verified)}${o.verified ? '' : ' · verification pending'}</p></div>
        <button class="btn sm" data-a="compose">${ic('plus', ' style="width:18px;height:18px"')}Post</button></div>
      <div class="tiles four">${stats.map(([l, n, c]) => `<div class="tile" style="--c:${c}"><strong>${n}</strong><span>${l}</span></div>`).join('')}</div>
      ${d.posts.length ? d.posts.map(dashPost).join('') : empty('Nothing posted yet', 'Post an internship, job, event or course and manage everyone who responds right here.', 'compose', 'Create your first post')}
    </div>`;
  }
  const STAGE_C = { '-1': '#E7E3DC', 1: '#FDE1D2', 2: TC.event, 3: TC.job, 4: TC.course, 5: TC.internship, 6: TC.course };
  function dashPost(p) {
    const open = S.open === p.id || (!S.open && p === S.data.dash.posts[0]);
    const kind = p.type === 'internship' || p.type === 'job' ? 'apps' : p.type === 'course' ? 'enr' : p.type === 'update' ? 'none' : 'att';
    const count = kind === 'apps' ? p.applicants.length : kind === 'enr' ? p.enrolled.length : kind === 'att' ? p.attendees.length : 0;
    const fresh = kind === 'apps' ? p.applicants.filter((a) => a.stage === 1 || a.completionRequested).length : 0;
    let inner = '';
    if (open) {
      if (kind === 'apps') inner = p.applicants.length ? p.applicants.map((a) => applicant(p, a)).join('') : '<p class="muted" style="font-size:13px">No applicants yet.</p>';
      if (kind === 'att') inner = `<div class="codebox"><span style="font-size:13px;font-weight:600">Check-in code: show this at the door</span><strong>${esc(p.checkinCode || '')}</strong><span style="font-size:12px">People type it into Wirely to prove they came. You can also check them in below.</span></div>` +
        (p.attendees.length ? p.attendees.map((x) => `<div class="person"><div class="row">${av(x.user, 40)}<button class="who" data-a="person" data-id="${x.user.id}"><b>${esc(x.user.name)}</b><span>${esc(x.user.headline || '')}</span></button><button class="btn xs ${x.checkedIn ? 'done' : ''}" data-a="orgCheckIn" data-post="${p.id}" data-user="${x.user.id}">${x.checkedIn ? 'Checked in ✓' : 'Check in'}</button></div></div>`).join('') : '<p class="muted" style="font-size:13px">Nobody has registered yet.</p>');
      if (kind === 'enr') inner = p.enrolled.length ? p.enrolled.map((x) => `<div class="person"><div class="row">${av(x.user, 40)}<button class="who" data-a="person" data-id="${x.user.id}"><b>${esc(x.user.name)}</b><span>${esc(x.user.headline || '')}</span></button><button class="btn xs ${x.completed ? 'done' : ''}" data-a="orgCourse" data-post="${p.id}" data-user="${x.user.id}">${x.completed ? 'Completed ✓' : 'Mark completed'}</button></div></div>`).join('') : '<p class="muted" style="font-size:13px">Nobody has enrolled yet.</p>';
    }
    return `<div class="dpost">
      <button class="dhead" data-a="openDash" data-id="${p.id}" aria-expanded="${open}"><span class="sw" style="--c:${p.color}">${ic(kind === 'apps' ? 'brief' : kind === 'att' ? 'door' : kind === 'enr' ? 'cal' : 'chat')}</span>
        <span style="flex:1;min-width:0"><b style="display:block;font-size:15px">${esc(one(p.title))}</b><span class="muted" style="font-size:12px">${TYPE[p.type]} · ${p.isLive ? 'Open' : 'Closed'}${kind !== 'none' ? ` · ${count} ${kind === 'apps' ? 'applicants' : kind === 'enr' ? 'enrolled' : 'registered'}` : ''}</span></span>
        ${fresh ? `<span class="stagepill" style="--c:#FFB3B3">${fresh} new</span>` : ''}${ic(open ? 'down' : 'chev')}</button>
      ${inner}${open ? `<div class="row"><button class="btn line xs" data-a="open" data-id="${p.id}">View post</button></div>` : ''}</div>`;
  }
  function applicant(p, a) {
    const u = a.user;
    const btn = (stage, label, line) => `<button class="btn xs ${line ? 'line' : ''}" data-a="setStage" data-id="${a.id}" data-v="${stage}">${label}</button>`;
    const actions = {
      1: btn(2, 'Mark reviewed') + btn(-1, 'Decline', 1), 2: btn(3, 'Invite to interview') + btn(-1, 'Decline', 1), 3: btn(4, 'Send offer') + btn(-1, 'Decline', 1),
      4: '<span class="muted" style="font-size:13px">Offer sent. Waiting for them to accept.</span>',
      5: a.completionRequested ? `<button class="btn xs" data-a="confirmDone" data-id="${a.id}">Confirm they completed it</button>` : `<span class="muted" style="font-size:13px">Interning now.</span><button class="btn xs line" data-a="confirmDone" data-id="${a.id}">Mark completed</button>`,
      6: '<span class="muted" style="font-size:13px">Completed. It\'s verified on their profile.</span>', '-1': btn(1, 'Reconsider', 1)
    }[a.stage];
    return `<div class="person"><div class="row">${av(u, 40)}<button class="who" data-a="person" data-id="${u.id}"><b>${esc(u.name)}</b><span>${esc(u.headline || u.city || '')} · applied ${ago(a.appliedAt)} ago</span></button><span class="stagepill" style="--c:${STAGE_C[a.stage]}">${esc(a.stageName)}</span></div>
      ${u.skills.length ? `<div class="fits">${u.skills.map((s) => `<span class="${p.skills.includes(s) ? 'fit' : 'tag'}" style="--c:var(--soft);${p.skills.includes(s) ? '' : 'color:var(--ink)'}">${p.skills.includes(s) ? '✓ ' : ''}${esc(s)}</span>`).join('')}</div>` : ''}
      ${a.note ? `<p class="note2">“${esc(a.note)}”</p>` : ''}
      ${a.completionRequested ? `<div class="hint" style="--c:#FFF0D6">${esc(one(u.name).split(' ')[0])} says they finished. Confirming adds a verified badge to their profile.</div>` : ''}
      <div class="sbtns">${actions}</div></div>`;
  }

  /* ---------- events ---------- */
  function vEvents() {
    const d = S.data.events;
    const days = Array.from({ length: 7 }, (_, i) => { const t = new Date(Date.now() + i * 864e5); return { key: localDay(t), dow: i === 0 ? 'Today' : DOW[t.getDay()], n: t.getDate() }; });
    return `<div class="stack" style="gap:16px">
      <div class="between"><h1 class="display" style="font-size:34px">Discover</h1>
        <label class="city">${ic('pin', ' style="width:16px;height:16px"')}<span>${esc(S.city)}</span>${ic('down', ' style="width:14px;height:14px"')}
          <select data-ch="city" aria-label="City">${['Anywhere'].concat(Core.CITIES).map((c) => `<option ${c === S.city ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
      <label class="search">${ic('search', ' style="width:18px;height:18px;color:var(--muted)"')}<input id="evq" type="search" data-in="evq" value="${esc(S.q)}" placeholder="Webinars, workshops, meetups…" aria-label="Search events"></label>
      <div class="chips">${['All'].concat(Core.CATS).map((c) => `<button class="chip fill ${S.cat === c ? 'on' : ''}" data-a="cat" data-v="${c}" aria-pressed="${S.cat === c}">${c}</button>`).join('')}</div>
      <div class="days">${days.map((x) => `<button class="day ${S.day === x.key ? 'on' : ''}" data-a="day" data-v="${x.key}" aria-pressed="${S.day === x.key}"><small>${x.dow}</small><b>${x.n}</b></button>`).join('')}</div>
      ${!d ? loading() : `<p class="muted" style="font-size:13px">${d.list.length} ${d.list.length === 1 ? 'thing' : 'things'} to do${isOrg() ? '' : ` · you're going to ${d.going}`}</p>
      ${d.list.length ? d.list.map((p) => { const t = new Date(p.date), c = cta(p); return `<div class="ev"><button class="date" style="--c:${p.color}" data-a="open" data-id="${p.id}" aria-label="Open ${esc(one(p.title))}"><small>${MON[t.getMonth()]}</small><b>${t.getDate()}</b><span>${time(p.date)}</span></button>
        <div class="info"><span class="cat">${esc(p.cat)} · ${TYPE[p.type]}</span><button class="ttl" data-a="open" data-id="${p.id}">${esc(one(p.title))}</button><span class="muted" style="font-size:13px">${esc(p.city)} · ${esc(p.by)}${p.verified ? ' ✓' : ''}</span>
        ${c ? `<button class="btn xs ${ctaOn(p) ? 'done' : 'line'}" style="align-self:flex-start;margin-top:6px" data-a="act" data-id="${p.id}">${c}</button>` : ''}</div></div>`; }).join('') : empty('Nothing on these filters', 'Try another city, category or day.')}`}
    </div>`;
  }

  /* ---------- profile ---------- */
  function themePicker() {
    return `<section class="section"><h2 class="h2">Appearance</h2><div class="seg2">${[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<button class="${S.theme === v ? 'on' : ''}" data-a="theme" data-v="${v}" aria-pressed="${S.theme === v}">${l}</button>`).join('')}</div></section>`;
  }
  function verifiedSection(d, mine) {
    return `<section class="section"><div class="between"><h2 class="h2">Verified on Wirely</h2><span class="tag" style="--c:${TC.course}">${ic('shield', ' style="width:14px;height:14px;vertical-align:-2px"')} Proof</span></div>
      <p class="muted" style="font-size:13px;line-height:1.45">Only things organisers confirm show here: events checked in to, courses marked complete, internships confirmed.</p>
      ${d.verified.length ? `<div class="pickgrid">${d.verified.map((v) => `<button class="vchip" style="--c:${v.color}" data-a="open" data-id="${v.postId}"><b>${esc(v.kind)}</b> · ${esc(v.label)}</button>`).join('')}</div>` : `<p style="font-size:13px">${mine ? 'Register for an event and check in at the door to earn your first badge.' : 'Nothing verified yet.'}</p>`}</section>`;
  }
  function personBody(d, mine) {
    const list = (arr, c) => arr.length ? arr.map((t) => { const [a, b, x] = t.split('—').map((s) => s.trim()); return `<div class="line-item"><i style="--c:${c}"></i><div><div style="font-weight:600;font-size:15px">${esc(a)}</div><div class="muted" style="font-size:13px">${esc([b, x].filter(Boolean).join(' · '))}</div></div></div>`; }).join('') : '<p class="muted" style="font-size:13px">Nothing added yet.</p>';
    return `<div class="stats"><div><b>${d.stats.events}</b><span>Attended</span></div><${mine ? 'button data-a="noop"' : 'div'}><b>${d.followers}</b><span>Followers</span></${mine ? 'button' : 'div'}><div><b>${d.followingCount}</b><span>Following</span></div></div>
      ${d.about ? `<section class="section"><h2 class="h2">About</h2><p style="font-size:14px;line-height:1.5">${esc(d.about)}</p></section>` : ''}
      ${verifiedSection(d, mine)}
      ${mine && d.upcoming.length ? `<section class="stack" style="gap:10px"><h2 class="h2">Coming up</h2>${d.upcoming.map((p) => `<button class="notif" data-a="open" data-id="${p.id}"><span class="ic" style="--c:${p.color}">${ic('cal')}</span><span style="flex:1"><b style="font-size:14px">${esc(one(p.title))}</b><br><span class="muted" style="font-size:12px">${p.date ? `${DOW[new Date(p.date).getDay()]} ${new Date(p.date).getDate()} ${MON[new Date(p.date).getMonth()]}, ${time(p.date)}` : ''} · ${esc(p.by)}</span></span>${ic('chev')}</button>`).join('')}</section>` : ''}
      <section class="section"><h2 class="h2">Skills</h2><div class="tagrow">${d.skills.length ? d.skills.map((s) => `<span>${esc(s)}</span>`).join('') : '<p class="muted" style="font-size:13px">No skills added yet.</p>'}</div>
        <h2 class="h2" style="margin-top:6px">Experience</h2>${list(d.experience, TC.job)}<h2 class="h2" style="margin-top:6px">Education</h2>${list(d.education, TC.event)}</section>
      ${mine && d.saved.length ? `<section class="stack" style="gap:10px"><h2 class="h2">Saved</h2>${d.saved.map((p) => `<button class="notif" data-a="open" data-id="${p.id}"><span class="ic" style="--c:${p.color}">${ic('save')}</span><span style="flex:1"><b style="font-size:14px">${esc(one(p.title))}</b><br><span class="muted" style="font-size:12px">${esc(p.by)} · ${TYPE[p.type]}</span></span>${ic('chev')}</button>`).join('')}</section>` : ''}
      <section class="stack" style="gap:10px"><div class="between"><h2 class="h2">Posts</h2>${mine ? `<button class="btn xs" data-a="compose">${ic('plus', ' style="width:16px;height:16px"')}New</button>` : ''}</div>
        ${d.posts.length ? `<div class="grid3">${d.posts.map((p) => `<button style="--c:${p.color}" data-a="open" data-id="${p.id}">${esc(p.title)}</button>`).join('')}</div>` : `<p class="muted" style="font-size:13px">${mine ? 'You have not posted yet. Share an update or an event.' : 'No posts yet.'}</p>`}</section>`;
  }
  function vProfile() {
    const d = S.data.profile;
    if (!d) return loading();
    if (isOrg()) return vOrgProfile();
    return `<div class="stack" style="gap:16px">
      <div class="cover">${A.cover(d.id)}</div>
      <div class="pf-top"><div class="pf-av">${av(d, 108)}<label title="Change photo">${ic('camera')}<span class="sr">Change photo</span><input type="file" accept="image/*" data-ch="photo" class="sr"></label></div>
        <button class="btn line xs" style="background:var(--card)" data-a="edit">Edit profile</button></div>
      <div><h1 class="display" style="font-size:28px">${esc(d.name)}</h1>${d.headline ? `<p style="margin-top:4px;font-size:15px">${esc(d.headline)}</p>` : ''}<p class="muted" style="margin-top:4px;font-size:13px">${esc(d.city || '')}</p></div>
      ${personBody(d, true)}
      ${themePicker()}
      <button class="btn line" data-a="logout">${ic('out')}Log out</button>
      ${Store.mode === 'demo' ? '<button class="note" data-a="reset" style="text-decoration:underline;min-height:44px">Reset demo data on this device</button>' : ''}
    </div>`;
  }
  function vOrgProfile() {
    const o = S.data.org;
    if (!o) return loading();
    return `<div class="stack" style="gap:16px">
      <div class="cover">${A.cover(o.id)}</div>
      <div class="pf-top"><div class="pf-av">${av({ id: o.id, name: o.name, isOrg: true }, 108)}</div><button class="btn line xs" style="background:var(--card)" data-a="edit">Edit</button></div>
      <div><h1 class="display" style="font-size:28px">${esc(o.name)}${tick(o.verified)}</h1><p class="muted" style="margin-top:4px;font-size:13px">${esc(o.city)} · ${o.verified ? 'Verified organisation' : 'Verification pending'}</p>${o.bio ? `<p style="margin-top:8px;font-size:15px;line-height:1.5">${esc(o.bio)}</p>` : ''}</div>
      <div class="stats"><div><b>${o.posts.length}</b><span>Open posts</span></div><div><b>${o.followers}</b><span>Followers</span></div><div><b>${S.data.dash ? S.data.dash.stats.applicants : '–'}</b><span>Applicants</span></div></div>
      ${!o.verified ? '<div class="safe">' + ic('shield') + '<span>Verified organisations get a tick next to their name. The Wirely team checks your details before adding it, so members know your posts are real.</span></div>' : ''}
      <section class="stack" style="gap:10px"><h2 class="h2">Open now</h2>${o.posts.map((p) => `<button class="notif" data-a="open" data-id="${p.id}"><span class="ic" style="--c:${p.color}">${ic(p.type === 'event' || p.type === 'training' ? 'cal' : 'brief')}</span><span style="flex:1"><b style="font-size:14px">${esc(one(p.title))}</b><br><span class="muted" style="font-size:12px">${TYPE[p.type]} · ${p.going} ${verb(p)}</span></span>${ic('chev')}</button>`).join('') || '<p class="muted">Nothing open right now.</p>'}</section>
      ${themePicker()}
      <button class="btn line" data-a="logout">${ic('out')}Log out</button>
      ${Store.mode === 'demo' ? '<button class="note" data-a="reset" style="text-decoration:underline;min-height:44px">Reset demo data on this device</button>' : ''}
    </div>`;
  }

  const loading = () => '<p class="muted" style="text-align:center;padding:40px 0">Loading…</p>';
  function empty(t, b, action, label, v) {
    return `<div class="empty"><span class="blob">${A.avatar('empty' + t)}</span><b class="display" style="font-size:20px">${esc(t)}</b><p class="muted" style="font-size:14px">${esc(b)}</p>${action ? `<button class="btn sm" data-a="${action}" ${v ? `data-v="${v}"` : ''}>${esc(label)}</button>` : ''}</div>`;
  }

  /* ---------- sheets ---------- */
  function sheetPost(s) {
    const p = posts[s.id];
    if (!p) return loading();
    const c = cta(p), st = stub(p);
    const when = p.date ? `${DAYS[new Date(p.date).getDay()]} ${new Date(p.date).getDate()} ${MON[new Date(p.date).getMonth()]}, ${time(p.date)}` : null;
    const pay = (p.type === 'internship' || p.type === 'job' || p.type === 'course' || p.type === 'training');
    return `<div class="stack" style="gap:14px">
      <div class="row">${byLink(p, byAv(p, 44))}<div class="who"><b>${esc(p.by)}${tick(p.verified)}</b><span>${esc(p.city)} · posted ${ago(p.createdAt)} ago</span></div>
        ${!p.isOwner && (p.org || p.author) && !(S.me && p.author && p.author.id === S.me.id) ? `<button class="btn xs ${p.following ? 'done' : ''}" data-a="follow" data-t="${p.org ? 'org' : 'user'}" data-id="${p.org ? p.org.id : p.author.id}">${p.following ? 'Following' : 'Follow'}</button>` : ''}</div>
      ${p.image ? `<img class="pimg" src="${esc(p.image)}" alt="">` : ''}
      <div class="ticket" style="--c:${p.color};--n:var(--paper);min-height:150px"><div class="l"><span class="kick">${esc(p.kicker)}</span><span class="title" style="font-size:32px">${esc(p.title)}</span></div>${st ? `<div class="stub">${st}</div><span class="notch t"></span><span class="notch b"></span>` : ''}</div>
      ${p.isOwner && p.checkinCode ? `<div class="codebox"><span style="font-size:13px;font-weight:600">Check-in code: show this at the door</span><strong>${esc(p.checkinCode)}</strong></div>` : ''}
      ${p.body ? `<p style="font-size:15px;line-height:1.55">${esc(p.body)}</p>` : ''}
      <div class="section" style="gap:10px">
        <div class="row" style="font-size:14px">${ic('pin', ' style="width:18px;height:18px"')}${esc(p.city)} · ${esc(p.mode)}${p.paid ? ' · Paid' : ''}</div>
        ${when ? `<div class="row" style="font-size:14px">${ic('cal', ' style="width:18px;height:18px"')}${when}</div>` : ''}
        ${p.deadline && p.type !== 'event' && new Date(p.deadline) > Date.now() ? `<div class="row" style="font-size:14px">${ic('clock', ' style="width:18px;height:18px"')}${p.type === 'course' ? 'Starts' : 'Closes'} in ${left(p.deadline).n} ${left(p.deadline).u}</div>` : ''}
        ${p.type !== 'update' ? `<div class="row" style="font-size:14px">${ic('user', ' style="width:18px;height:18px"')}${p.going} ${verb(p)}</div>` : ''}
      </div>
      ${p.tags.length ? `<div class="tagrow">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      ${p.fits.length ? `<div class="fits"><span>Fits you</span>${p.fits.map((f) => `<span class="fit">✓ ${esc(f)}</span>`).join('')}</div>` : ''}
      ${p.subscribed && !p.checkedIn ? `<div class="safe">${ic('door')}<span>At the event, ask the organiser for the check-in code and tap <b>Check in</b>. That turns this into a verified badge on your profile.</span></div>` : ''}
      ${pay && !p.isOwner ? `<div class="safe">${ic('shield')}<span>Wirely never asks you to pay to apply. If anyone does, report the post.</span></div>` : ''}
      <div class="actions" style="border:none">
        <button class="like ${p.liked ? 'on' : ''}" data-a="like" data-id="${p.id}" aria-pressed="${p.liked}" aria-label="Like">${ic('heart')}${p.likes}</button>
        <button class="ghost" data-a="send" data-id="${p.id}" aria-label="Send">${ic('send')}</button>
        <button class="ghost save ${p.saved ? 'on' : ''}" data-a="save" data-id="${p.id}" aria-pressed="${p.saved}" aria-label="Save">${ic('save')}</button>
        ${c ? `<button class="btn sm cta ${ctaOn(p) ? 'done' : ''}" data-a="act" data-id="${p.id}">${c}</button>` : ''}</div>
      <section class="stack" style="gap:10px" id="comments"><h3 class="h2">Comments${p.commentList && p.commentList.length ? ' · ' + p.commentList.length : ''}</h3>
        ${(p.commentList || []).map((cm) => `<div class="comment">${cm.author ? `<button data-a="${cm.author.isOrg ? 'org' : 'person'}" data-id="${cm.author.isOrg ? cm.author.orgId : cm.author.id}">${av(cm.author, 34)}</button>` : ''}<div class="bub"><b>${esc(cm.author ? cm.author.name : 'Someone')}${cm.author && cm.author.isOrg ? tick(cm.author.verified) : ''} <span class="muted" style="font-weight:400">· ${ago(cm.at)}</span></b>${esc(cm.text)}</div>${cm.mine || p.isOwner ? `<button class="ghost" data-a="delComment" data-id="${cm.id}" aria-label="Delete comment">${ic('trash', ' style="width:18px;height:18px"')}</button>` : ''}</div>`).join('') || '<p class="muted" style="font-size:13px">No comments yet. Ask a question.</p>'}
        <form class="cform" data-form="comment" data-id="${p.id}"><label class="sr" for="cm-${p.id}">Write a comment</label><input id="cm-${p.id}" name="text" maxlength="500" placeholder="Write a comment…" autocomplete="off"><button class="btn xs">Post</button></form></section>
      <div class="row" style="justify-content:space-between">${p.isOwner ? `<button class="btn line sm" data-a="delPost" data-id="${p.id}">${ic('trash')}Delete post</button>` : p.reported ? '<span class="muted" style="font-size:13px">Thanks, you reported this post.</span>' : `<button class="link muted" data-a="reportOpen" data-id="${p.id}">${ic('flag', ' style="width:16px;height:16px;margin-right:6px"')}Report post</button>`}</div>
    </div>`;
  }
  function vSheet() {
    const s = S.sheet;
    if (!s) return '';
    let inner = '';
    if (s.kind === 'post') inner = sheetPost(s);
    else if (s.kind === 'apply') {
      const p = posts[s.id];
      inner = `<form class="stack" style="gap:14px" data-form="apply" data-id="${p.id}"><h2 class="display" style="font-size:26px;padding-right:50px">Apply to ${esc(one(p.title))}</h2>
        <div class="row">${byAv(p, 40)}<b>${esc(p.by)}${tick(p.verified)}</b></div>
        <p class="muted" style="font-size:14px">Your Wirely profile is shared with ${esc(p.by)}: your skills, experience and verified badges.</p>
        <div class="field"><label for="ap-note">Short note (optional)</label><textarea id="ap-note" name="note" maxlength="500" placeholder="Why you're a good fit, in a few lines"></textarea></div>
        <div class="safe">${ic('shield')}<span>Wirely never asks you to pay to apply. If ${esc(p.by)} asks for money, report the post.</span></div>
        <button class="btn">Send application</button></form>`;
    } else if (s.kind === 'checkin') {
      const p = posts[s.id];
      inner = `<form class="stack" style="gap:14px" data-form="checkin" data-id="${p.id}"><h2 class="display" style="font-size:26px;padding-right:50px">Check in to ${esc(one(p.title))}</h2>
        <p class="muted" style="font-size:14px">Ask the organiser for the 6-letter code. Checking in adds a verified badge to your profile.</p>
        ${S.err ? `<div class="err" role="alert">${esc(S.err)}</div>` : ''}
        ${Store.demoCode(p.id) ? `<div class="safe">${ic('spark')}<span>Demo tip: the organiser's code for this one is <b>${esc(Store.demoCode(p.id))}</b>.</span></div>` : ''}
        <div class="field"><label for="ck-code">Check-in code</label><input id="ck-code" name="code" class="codeinput" maxlength="6" autocomplete="off" autocapitalize="characters" required></div>
        <button class="btn">Check in</button></form>`;
    } else if (s.kind === 'report') {
      inner = `<div class="stack" style="gap:12px"><h2 class="display" style="font-size:26px;padding-right:50px">What's wrong with this post?</h2><p class="muted" style="font-size:14px">Reports are private. Posts with several reports are hidden while the team reviews them.</p>
        ${Core.REPORT_REASONS.map((r) => `<button class="notif" data-a="report" data-id="${s.id}" data-v="${esc(r)}"><span class="ic" style="--c:#FFD9D9">${ic('flag')}</span><span style="flex:1;font-size:15px">${esc(r)}</span>${ic('chev')}</button>`).join('')}</div>`;
    } else if (s.kind === 'org' || s.kind === 'person') {
      const o = s.data;
      if (!o) inner = loading();
      else if (s.kind === 'org') inner = `<div class="stack" style="gap:14px"><div class="row">${av({ id: o.id, name: o.name, isOrg: true }, 64)}<div style="flex:1"><h2 class="display" style="font-size:24px">${esc(o.name)}${tick(o.verified)}</h2><p class="muted" style="font-size:13px">${esc(o.city)} · ${o.followers} followers${o.verified ? '' : ' · not verified yet'}</p></div></div>
        ${!o.isMine ? `<button class="btn sm ${o.isFollowing ? 'done' : ''}" style="align-self:flex-start" data-a="follow" data-t="org" data-id="${o.id}">${o.isFollowing ? 'Following' : 'Follow'}</button>` : ''}
        <p style="font-size:15px;line-height:1.5">${esc(o.bio || '')}</p><h3 class="h2">Open now</h3>
        ${o.posts.map((p) => `<button class="notif" data-a="open" data-id="${p.id}"><span class="ic" style="--c:${p.color}">${ic(p.type === 'event' || p.type === 'training' ? 'cal' : 'brief')}</span><span style="flex:1"><b style="font-size:14px">${esc(one(p.title))}</b><br><span class="muted" style="font-size:12px">${TYPE[p.type]} · ${esc(p.city)}</span></span>${ic('chev')}</button>`).join('') || '<p class="muted">Nothing open right now.</p>'}</div>`;
      else inner = `<div class="stack" style="gap:14px"><div class="row">${av(o, 72)}<div style="flex:1;min-width:0"><h2 class="display" style="font-size:24px">${esc(o.name)}</h2><p style="font-size:14px">${esc(o.headline || '')}</p><p class="muted" style="font-size:13px">${esc(o.city || '')}</p></div></div>
        ${!o.isMe ? `<button class="btn sm ${o.isFollowing ? 'done' : ''}" style="align-self:flex-start" data-a="follow" data-t="user" data-id="${o.id}">${o.isFollowing ? 'Following' : 'Follow'}</button>` : ''}
        ${personBody(o, false)}</div>`;
    } else if (s.kind === 'notifs') {
      const C = { gift: TC.course, chat: TC.job, eye: TC.event, cal: TC.internship, clock: TC.update, user: TC.training, check: TC.course, x: '#E7E3DC' };
      inner = `<div class="stack" style="gap:10px"><h2 class="display" style="font-size:26px">Notifications</h2>
        ${S.notifs.length ? S.notifs.map((n) => `<button class="notif" data-a="${n.dash ? 'goDash' : n.userId ? 'person' : 'open'}" data-id="${n.dash ? n.postId : n.userId || n.postId}"><span class="ic" style="--c:${C[n.icon] || TC.update}">${ic(n.icon)}</span><span style="flex:1;font-size:14px">${esc(n.text)}</span>${ic('chev')}</button>`).join('') : empty("You're all caught up", 'Updates on your applications, events and posts show up here.')}</div>`;
    } else if (s.kind === 'search') {
      const r = s.results;
      inner = `<div class="stack" style="gap:12px"><label class="search" style="border:1.5px solid var(--field)">${ic('search', ' style="width:18px;height:18px"')}<input id="sq" type="search" data-in="sq" value="${esc(s.q || '')}" placeholder="Search posts, people, organisations…" aria-label="Search"></label>
        ${r ? (r.orgs.map((o) => `<button class="notif" data-a="org" data-id="${o.id}">${av({ id: o.id, name: o.name, isOrg: true }, 40)}<span style="flex:1"><b>${esc(o.name)}${tick(o.verified)}</b><br><span class="muted" style="font-size:12px">Organisation · ${esc(o.city)}</span></span>${ic('chev')}</button>`).join('') +
          r.people.map((u) => `<button class="notif" data-a="person" data-id="${u.id}">${av(u, 40)}<span style="flex:1"><b>${esc(u.name)}</b><br><span class="muted" style="font-size:12px">${esc(u.headline || 'Member')} · ${esc(u.city || '')}</span></span>${ic('chev')}</button>`).join('') +
          r.posts.map((p) => `<button class="notif" data-a="open" data-id="${p.id}"><span class="ic" style="--c:${p.color}">${ic(p.type === 'event' || p.type === 'training' ? 'cal' : 'brief')}</span><span style="flex:1"><b style="font-size:14px">${esc(one(p.title))}</b><br><span class="muted" style="font-size:12px">${TYPE[p.type]} · ${esc(p.by)}</span></span>${ic('chev')}</button>`).join('') || '<p class="muted">No results. Try another word.</p>') : '<p class="muted" style="font-size:14px">Try “internship”, “Kofi”, “music”, “Accra” or “SQL”.</p>'}</div>`;
    } else if (s.kind === 'compose') {
      const org = isOrg();
      const types = org ? [['internship', 'Internship'], ['job', 'Job'], ['event', 'Event'], ['course', 'Course'], ['training', 'Training'], ['update', 'Update']] : [['update', 'Update'], ['event', 'Event']];
      inner = `<form class="stack" style="gap:14px" data-form="compose"><h2 class="display" style="font-size:26px">New post</h2>
        ${S.err ? `<div class="err" role="alert">${esc(S.err)}</div>` : ''}
        <div class="field"><label for="c-type">What are you posting?</label><select id="c-type" name="type">${types.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
        ${!org ? '<p class="muted" style="font-size:13px;margin-top:-6px">Internships, jobs and courses come from verified organisations, so members can trust them.</p>' : ''}
        <div class="field"><label for="c-title">Title</label><input id="c-title" name="title" maxlength="60" required placeholder="${org ? 'e.g. Junior Designer' : 'e.g. Study group for finals'}"></div>
        <div class="field"><label for="c-kick">Short line</label><input id="c-kick" name="kicker" maxlength="40" placeholder="e.g. 3 months · Paid"></div>
        <div class="field"><label for="c-body">Details</label><textarea id="c-body" name="body" maxlength="1200" placeholder="What is it, who is it for, how to take part"></textarea></div>
        <div class="field"><span>Picture (optional)</span>${S.draftImage ? `<img class="pimg" src="${S.draftImage}" alt="">` : ''}<label class="btn line sm" style="width:100%;cursor:pointer">${ic('image')}${S.draftImage ? 'Change picture' : 'Add a picture'}<input type="file" accept="image/*" data-ch="postImage" class="sr"></label></div>
        <div class="field"><label for="c-date">Date, or deadline</label><input id="c-date" name="date" type="datetime-local"></div>
        <div class="two"><div class="field"><label for="c-city">City</label><select id="c-city" name="city">${Core.CITIES.map((c) => `<option ${S.me && S.me.city === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label for="c-cat">Category</label><select id="c-cat" name="cat">${Core.CATS.map((c) => `<option>${c}</option>`).join('')}</select></div></div>
        <div class="field"><label for="c-skills">Skills (comma separated)</label><input id="c-skills" name="skills" placeholder="e.g. Figma, Python"></div>
        ${org ? '<label class="row" style="font-size:14px;min-height:44px"><input type="checkbox" name="paid" style="width:22px;height:22px"> It\'s paid</label>' : ''}
        <button class="btn">Post</button></form>`;
    } else if (s.kind === 'edit') {
      const m = S.me;
      if (isOrg()) {
        inner = `<form class="stack" style="gap:14px" data-form="editOrg"><h2 class="display" style="font-size:26px">Edit organisation</h2>
          <div class="field"><label for="e-oname">Name</label><input id="e-oname" name="orgName" value="${esc(m.org.name)}" required></div>
          <div class="field"><label for="e-ocity">City</label><select id="e-ocity" name="city">${Core.CITIES.map((c) => `<option ${m.org.city === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label for="e-bio">About</label><textarea id="e-bio" name="bio">${esc(m.org.bio)}</textarea></div><button class="btn">Save</button></form>`;
      } else {
        inner = `<form class="stack" style="gap:14px" data-form="edit"><h2 class="display" style="font-size:26px">Edit profile</h2>
          <div class="field"><label for="e-name">Name</label><input id="e-name" name="name" value="${esc(m.realName)}" required></div>
          <div class="field"><label for="e-head">Headline</label><input id="e-head" name="headline" value="${esc(m.headline)}"></div>
          <div class="field"><label for="e-city">City</label><select id="e-city" name="city">${Core.CITIES.map((c) => `<option ${m.city === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label for="e-about">About</label><textarea id="e-about" name="about">${esc(m.about)}</textarea></div>
          <div class="field"><span>Skills</span><div class="pickgrid">${Array.from(new Set(Core.SKILLS.concat(m.skills))).map((sk) => chipPick('pick', sk, S.picks.includes(sk))).join('')}</div></div>
          <div class="field"><span>Interests</span><div class="pickgrid">${Core.CATS.map((c) => chipPick('pickInt', c, S.interests.includes(c))).join('')}</div></div>
          <div class="field"><label for="e-exp">Experience (one per line: Role — Organisation — Dates)</label><textarea id="e-exp" name="experience">${esc(m.experience.join('\n'))}</textarea></div>
          <div class="field"><label for="e-edu">Education (one per line: Course — Dates)</label><textarea id="e-edu" name="education">${esc(m.education.join('\n'))}</textarea></div>
          <button class="btn">Save</button></form>`;
      }
    } else if (s.kind === 'confirm') {
      inner = `<div class="stack" style="gap:16px;padding-top:8px"><h2 class="display" style="font-size:24px;padding-right:50px">${esc(s.text)}</h2><div class="row"><button class="btn" data-a="yes">${esc(s.yes)}</button><button class="btn line" data-a="closeSheet">Cancel</button></div></div>`;
    }
    return `<div class="scrim" data-a="closeSheet"><div class="sheet" data-a="noop" role="dialog" aria-modal="true"><div class="grab"></div>
      <button class="icon-btn x" data-a="closeSheet" aria-label="Close">${ic('x')}</button>${inner}</div></div>`;
  }

  function tabs() {
    return isOrg() ? [['home', 'Home', 'home'], ['dash', 'Dashboard', 'dash'], ['events', 'Events', 'cal'], ['profile', 'Profile', 'user']]
      : [['home', 'Home', 'home'], ['intern', 'Internships', 'brief'], ['events', 'Events', 'cal'], ['profile', 'Profile', 'user']];
  }
  function vApp() {
    const main = S.tab === 'home' ? vHome() : S.tab === 'intern' ? vIntern() : S.tab === 'dash' ? vDash() : S.tab === 'events' ? vEvents() : vProfile();
    const badge = (k) => k === 'dash' && S.notifs.some((n) => n.dash);
    return `<section class="screen"><main class="main">${main}</main>
      ${S.tab === 'home' ? `<button class="fab" data-a="compose" aria-label="Create a post">${ic('plus', ' style="width:26px;height:26px"')}</button>` : ''}
      <nav class="nav">${tabs().map(([k, l, i]) => `<button class="${S.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}" aria-current="${S.tab === k ? 'page' : 'false'}"><span class="pill">${ic(i)}${badge(k) ? '<i></i>' : ''}</span>${l}</button>`).join('')}</nav>
      ${vSheet()}</section>`;
  }
  function view() {
    const body = S.screen === 'splash' ? vSplash() : S.screen === 'ob' ? vOb() : S.screen === 'auth' ? vAuth() : S.screen === 'interests' ? vInterests() : vApp();
    return body + (S.toast ? `<div class="toast" role="status">${esc(S.toast)}</div>` : '');
  }

  let lastKey = null;
  function render() {
    const m = $app.querySelector('.main'), sh = $app.querySelector('.sheet');
    const top = m ? m.scrollTop : 0, stop = sh ? sh.scrollTop : 0;
    const f = document.activeElement, fid = f && f.id, pos = f && f.selectionStart, val = f && f.value;
    $app.innerHTML = view();
    const key = S.screen + S.tab;
    const m2 = $app.querySelector('.main'), sh2 = $app.querySelector('.sheet');
    if (m2) { if (lastKey === key) m2.scrollTop = top; m2.onscroll = onScroll; }
    if (sh2 && sh && !S.scrollComments) sh2.scrollTop = stop;
    if (sh2 && S.scrollComments) { const c = sh2.querySelector('#comments'); if (c) sh2.scrollTop = c.offsetTop - 20; S.scrollComments = false; }
    lastKey = key;
    if (fid) { const el = document.getElementById(fid); if (el) { if (typeof val === 'string' && el.value === '' && val) el.value = val; el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) { /* not text */ } } }
    S.pop = null;
    applyTheme();
  }
  function onScroll(e) {
    const m = e.target;
    if (S.tab === 'home' && S.feedMore && !S.loadingMore && m.scrollTop + m.clientHeight > m.scrollHeight - 600) loadMore();
  }

  let toastT;
  function toast(msg) { S.toast = msg; render(); clearTimeout(toastT); toastT = setTimeout(() => { S.toast = ''; render(); }, 2600); }
  function ask(text, yes, fn) { S.sheet = { kind: 'confirm', text, yes, run: fn }; render(); }

  async function loadFeed(reset) {
    const pages = reset ? 1 : S.feedPage + 1;
    let all = [], last = null;
    for (let i = 0; i < pages; i++) { last = await Store.call('home', { filter: S.chip, page: i }); if (i === 0) S.data.home = last; all = all.concat(last.feed); }
    S.feed = all; S.feedPage = pages - 1; S.feedMore = last.more;
    index(all); index(S.data.home.closing); index(S.data.home.near); index(S.data.home.forYou);
  }
  async function loadMore() {
    S.loadingMore = true; render();
    try { const r = await Store.call('home', { filter: S.chip, page: S.feedPage + 1 }); S.feedPage++; S.feed = S.feed.concat(r.feed); S.feedMore = r.more; index(r.feed); } catch (e) { toast(e.message); }
    S.loadingMore = false; render();
  }
  async function load(opts) {
    opts = opts || {};
    try {
      S.me = await Store.call('me');
      if (S.tab === 'home') await loadFeed(opts.resetFeed);
      if (S.tab === 'intern') { const d = await Store.call('internships'); S.data.intern = d; index(d.browse); [...d.active, ...d.pending, ...d.done, ...d.declined].forEach((x) => index([x.post])); }
      if (S.tab === 'dash' || (S.tab === 'profile' && isOrg())) { S.data.dash = await Store.call('orgDashboard'); index(S.data.dash.posts); }
      if (S.tab === 'events') { S.data.events = await Store.call('events', { cat: S.cat, city: S.city, day: S.day, q: S.q }); index(S.data.events.list); }
      if (S.tab === 'profile') {
        if (isOrg()) { S.data.org = await Store.call('org', { id: S.me.orgId }); index(S.data.org.posts); S.data.profile = S.me; }
        else { S.data.profile = await Store.call('profile'); index(S.data.profile.posts); index(S.data.profile.saved); index(S.data.profile.upcoming); }
      }
      S.notifs = await Store.call('notifications');
      if (S.sheet && S.sheet.kind === 'post' && S.sheet.id) { try { posts[S.sheet.id] = await Store.call('post', { id: S.sheet.id }); } catch (e) { S.sheet = null; } }
    } catch (e) {
      if (!Store.loggedIn()) { S.screen = 'auth'; S.authMode = 'login'; }
      else toast(e.message);
    }
    render();
  }
  async function enterApp() { S.screen = 'app'; S.tab = 'home'; S.chip = 'All'; S.data = {}; S.feed = []; S.sheet = null; render(); await load({ resetFeed: true }); }
  async function openPost(id, comments) {
    S.sheet = { kind: 'post', id }; S.scrollComments = !!comments; render();
    posts[id] = await Store.call('post', { id }); S.scrollComments = !!comments; render();
  }
  function readImage(file, size, square) {
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        const c = document.createElement('canvas'), g = c.getContext('2d');
        if (square) { const m = Math.min(img.width, img.height); c.width = c.height = size; g.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size); }
        else { const sc = Math.min(1, size / img.width); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); g.drawImage(img, 0, 0, c.width, c.height); }
        URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => rej(new Error('That image could not be read.'));
      img.src = u;
    });
  }

  /* ---------- actions ---------- */
  const run = (fn) => async (d, el, ev) => { try { await fn(d, el, ev); } catch (e) { toast(e.message); } };
  const acts = {
    start: run(async () => { if (Store.loggedIn()) await enterApp(); else { S.screen = 'ob'; S.ob = 0; render(); } }),
    obNext: () => { if (S.ob < 2) S.ob++; else S.screen = 'auth'; render(); },
    obSkip: () => { S.screen = 'auth'; render(); },
    authTab: (d) => { S.authMode = d.v; S.err = ''; S.info = ''; S.resetStep = 1; render(); },
    role: (d) => { S.role = d.v; render(); },
    forgot: () => { S.authMode = 'reset'; S.resetStep = 1; S.err = ''; render(); },
    demo: run(async (d) => { await Store.auth(d.v === 'org' ? 'demoOrg' : 'demo'); await enterApp(); }),
    tab: (d) => { S.tab = d.v; S.sheet = null; render(); load({ resetFeed: d.v === 'home' }); },
    goDash: (d) => { S.tab = 'dash'; S.open = d.id; S.sheet = null; render(); load(); },
    openDash: (d) => { S.open = S.open === d.id ? '__none' : d.id; render(); },
    chip: (d) => { S.chip = d.v; S.data.home = null; S.feed = []; render(); load({ resetFeed: true }); },
    more: () => loadMore(),
    seg: (d) => { S.seg = d.v; if (S.tab !== 'intern') S.tab = 'intern'; S.sheet = null; render(); load(); },
    cat: (d) => { S.cat = d.v; load(); },
    day: (d) => { S.day = S.day === d.v ? null : d.v; load(); },
    pick: (d) => { const i = S.picks.indexOf(d.v); if (i >= 0) S.picks.splice(i, 1); else S.picks.push(d.v); render(); },
    pickInt: (d) => { const i = S.interests.indexOf(d.v); if (i >= 0) S.interests.splice(i, 1); else S.interests.push(d.v); render(); },
    pickCity: (d) => { S.pickCity = d.v; render(); },
    theme: (d) => { S.theme = d.v; ls.set('wirely.theme', d.v); render(); },
    like: run(async (d) => { const p = await Store.call('toggleLike', { id: d.id }); index([p]); if (p.liked) S.pop = d.id; await load(); }),
    save: run(async (d) => { const p = await Store.call('toggleSave', { id: d.id }); index([p]); toast(p.saved ? 'Saved to your profile' : 'Removed from saved'); await load(); }),
    act: run(async (d) => {
      const p = posts[d.id];
      if (!p) return;
      if (p.isOwner) { if (!isOrg()) { await openPost(p.id); return; } S.tab = 'dash'; S.open = p.id; S.sheet = null; render(); await load(); return; }
      if (p.stage >= 5) { S.tab = 'intern'; S.seg = 'Active'; S.sheet = null; render(); await load(); return; }
      if (p.checkedIn || p.completed) { await openPost(p.id); return; }
      if ((p.type === 'internship' || p.type === 'job') && !p.applied) { S.sheet = { kind: 'apply', id: p.id }; render(); return; }
      if (p.subscribed && soon(p)) { S.err = ''; S.sheet = { kind: 'checkin', id: p.id }; render(); return; }
      if (p.applied) return ask(`Withdraw your application to ${one(p.title)}?`, 'Withdraw', async () => { index([await Store.call('act', { id: p.id })]); toast('Application withdrawn'); await load(); });
      const r = await Store.call('act', { id: p.id }); index([r]);
      toast(r.enrolled ? "You're enrolled. It shows on your profile once you complete it." : r.subscribed ? "You're going! Check in at the door to get your badge." : 'Removed');
      await load();
    }),
    send: run(async (d) => {
      const p = posts[d.id]; if (!p) return;
      const text = `${one(p.title)} by ${p.by}, on Wirely`;
      if (navigator.share) { try { await navigator.share({ title: 'Wirely', text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text); toast('Copied! Paste it anywhere to share.'); } catch (e) { toast('Sharing is not available here.'); }
    }),
    open: run(async (d) => { if (d.id) await openPost(d.id, d.v === 'comments'); }),
    org: run(async (d) => { S.sheet = { kind: 'org', data: null }; render(); const o = await Store.call('org', { id: d.id }); index(o.posts); S.sheet = { kind: 'org', data: o }; render(); }),
    person: run(async (d) => {
      if (S.me && d.id === S.me.id) { S.tab = 'profile'; S.sheet = null; render(); return load(); }
      S.sheet = { kind: 'person', data: null }; render();
      const u = await Store.call('profile', { userId: d.id }); index(u.posts);
      S.sheet = u.redirectOrg ? { kind: 'org', data: u } : { kind: 'person', data: u }; render();
    }),
    follow: run(async (d) => {
      const r = await Store.call('follow', { type: d.t, id: d.id });
      toast(r.following ? 'Following. Their posts show in your Following feed.' : 'Unfollowed');
      if (S.sheet && (S.sheet.kind === 'org' || S.sheet.kind === 'person') && S.sheet.data) S.sheet.data = await Store.call(S.sheet.kind === 'org' ? 'org' : 'profile', S.sheet.kind === 'org' ? { id: d.id } : { userId: d.id });
      await load();
    }),
    notifs: () => { S.sheet = { kind: 'notifs' }; render(); },
    search: () => { S.sheet = { kind: 'search', q: '', results: null }; render(); const el = document.getElementById('sq'); if (el) el.focus(); },
    compose: () => { S.err = ''; S.draftImage = null; S.sheet = { kind: 'compose' }; render(); },
    edit: () => { S.picks = (S.me.skills || []).slice(); S.interests = (S.me.interests || []).slice(); S.sheet = { kind: 'edit' }; render(); },
    closeSheet: () => { S.sheet = null; S.err = ''; render(); },
    noop: () => {},
    reportOpen: (d) => { S.sheet = { kind: 'report', id: d.id }; render(); },
    report: run(async (d) => { const r = await Store.call('report', { id: d.id, reason: d.v }); S.sheet = null; toast(r.hidden ? 'Thanks. This post is now hidden while we review it.' : 'Thanks for reporting. We will review it.'); await load({ resetFeed: true }); }),
    delComment: run(async (d) => { await Store.call('deleteComment', { id: d.id }); await load(); }),
    simulate: run(async (d) => { const r = await Store.call('simulateReply', { id: d.id }); toast('Status: ' + r.stageName); await load(); }),
    accept: run(async (d) => { await Store.call('acceptOffer', { id: d.id }); S.seg = 'Active'; toast('Congratulations! Your internship has started.'); await load(); }),
    withdraw: (d) => ask('Withdraw this application?', 'Withdraw', async () => { await Store.call('withdraw', { id: d.id }); toast('Application withdrawn'); await load(); }),
    complete: (d) => ask('Tell the organisation you have finished? They confirm it, then it goes on your profile.', 'Send', async () => { const r = await Store.call('requestCompletion', { id: d.id }); toast(r.confirmed ? 'Completed! Added to your profile.' : 'Sent. You will be notified when they confirm.'); await load(); }),
    task: run(async (d) => { await Store.call('toggleTask', { appId: d.app, taskId: d.id }); await load(); }),
    setStage: run(async (d) => { const r = await Store.call('orgSetStage', { appId: d.id, stage: Number(d.v) }); toast(Number(d.v) === -1 ? 'Declined. They have been told kindly.' : `Moved to ${r.stageName}. They have been notified.`); await load(); }),
    confirmDone: (d) => ask('Confirm this person completed the internship? It adds a verified badge to their profile.', 'Confirm', async () => { await Store.call('orgConfirmCompletion', { appId: d.id }); toast('Confirmed. It is on their profile now.'); await load(); }),
    orgCheckIn: run(async (d) => { const r = await Store.call('orgCheckIn', { postId: d.post, userId: d.user }); toast(r.checkedIn ? 'Checked in' : 'Check-in removed'); await load(); }),
    orgCourse: run(async (d) => { const r = await Store.call('orgCompleteCourse', { postId: d.post, userId: d.user }); toast(r.completed ? 'Marked completed. It is on their profile.' : 'Completion removed'); await load(); }),
    delPost: (d) => ask('Delete this post? This cannot be undone.', 'Delete', async () => { await Store.call('deletePost', { id: d.id }); toast('Post deleted'); await load({ resetFeed: true }); }),
    logout: run(async () => { await Store.logout(); S.me = null; S.data = {}; S.screen = 'auth'; S.authMode = 'login'; render(); }),
    reset: () => ask('Reset all demo data on this device?', 'Reset', async () => { Store.resetDemo(); S.me = null; S.data = {}; S.screen = 'splash'; render(); }),
    yes: run(async () => { const f = S.sheet && S.sheet.run; S.sheet = null; render(); if (f) await f(); })
  };
  const forms = {
    auth: async (fd) => {
      S.busy = true; S.err = ''; S.info = ''; render();
      try {
        await Store.auth(S.authMode, { name: fd.get('name'), email: fd.get('email'), password: fd.get('password'), role: S.role });
        S.busy = false;
        if (S.authMode === 'signup' && S.role !== 'org') { S.picks = []; S.interests = []; S.screen = 'interests'; render(); }
        else { await enterApp(); if (S.authMode === 'signup') toast('Welcome! Your organisation shows as pending until we verify it.'); }
      } catch (e) { S.busy = false; S.err = e.message; render(); }
    },
    resetRequest: async (fd) => {
      try { S.err = ''; S.resetEmail = fd.get('email'); await Store.auth('resetRequest', { email: S.resetEmail }); S.resetStep = 2; render(); } catch (e) { S.err = e.message; render(); }
    },
    reset: async (fd) => {
      try { S.err = ''; await Store.auth('reset', { email: S.resetEmail, code: fd.get('code'), password: fd.get('password') }); await enterApp(); toast('Password changed'); } catch (e) { S.err = e.message; render(); }
    },
    interests: run(async (fd) => { await Store.call('updateProfile', { skills: S.picks, interests: S.interests, city: S.pickCity, headline: fd.get('headline') || '' }); await enterApp(); }),
    compose: async (fd) => {
      try {
        const p = await Store.call('createPost', { type: fd.get('type'), title: fd.get('title'), kicker: fd.get('kicker'), body: fd.get('body'), date: fd.get('date') || null, city: fd.get('city'), cat: fd.get('cat'), paid: !!fd.get('paid'), image: S.draftImage || null, skills: String(fd.get('skills') || '').split(',').map((s) => s.trim()).filter(Boolean) });
        index([p]); S.sheet = null; S.err = ''; S.draftImage = null; S.chip = 'All';
        toast(p.checkinCode ? `Posted! Your check-in code is ${p.checkinCode}` : 'Posted!'); await load({ resetFeed: true });
      } catch (e) { S.err = e.message; render(); const sh = $app.querySelector('.sheet'); if (sh) sh.scrollTop = 0; }
    },
    apply: run(async (fd, form) => { const r = await Store.call('act', { id: form.dataset.id, note: fd.get('note') }); index([r]); S.sheet = null; toast('Application sent! Track it in Internships.'); await load(); }),
    checkin: async (fd, form) => {
      try { const r = await Store.call('checkIn', { id: form.dataset.id, code: fd.get('code') }); index([r]); S.sheet = null; S.err = ''; toast("You're checked in! It's verified on your profile."); await load(); }
      catch (e) { S.err = e.message; render(); }
    },
    comment: run(async (fd, form) => { const p = await Store.call('addComment', { id: form.dataset.id, text: fd.get('text') }); posts[p.id] = p; render(); const el = document.getElementById('cm-' + p.id); if (el) { el.value = ''; } }),
    edit: run(async (fd) => {
      const lines = (k) => String(fd.get(k) || '').split('\n').map((s) => s.trim()).filter(Boolean);
      S.me = await Store.call('updateProfile', { name: fd.get('name'), headline: fd.get('headline'), city: fd.get('city'), about: fd.get('about'), skills: S.picks, interests: S.interests, experience: lines('experience'), education: lines('education') });
      S.sheet = null; toast('Profile updated'); await load();
    }),
    editOrg: run(async (fd) => { S.me = await Store.call('updateProfile', { orgName: fd.get('orgName'), city: fd.get('city'), bio: fd.get('bio') }); S.sheet = null; toast('Saved'); await load(); }),
    task: run(async (fd, form) => { await Store.call('addTask', { appId: form.dataset.app, text: fd.get('text') }); await load(); const el = document.getElementById('nt-' + form.dataset.app); if (el) { el.value = ''; el.focus(); } })
  };
  let qT;
  const inputs = {
    evq: (el) => { S.q = el.value; clearTimeout(qT); qT = setTimeout(load, 250); },
    sq: (el) => { S.sheet.q = el.value; clearTimeout(qT); qT = setTimeout(async () => { if (!S.sheet || S.sheet.kind !== 'search') return; const r = await Store.call('search', { q: S.sheet.q }); index(r.posts); S.sheet.results = S.sheet.q ? r : null; render(); }, 200); }
  };
  const changes = {
    city: (el) => { S.city = el.value; load(); },
    photo: run(async (el) => { const f = el.files && el.files[0]; if (!f) return; const url = await readImage(f, 320, true); S.me = await Store.call('updateProfile', { photo: url }); toast('Photo updated'); await load(); }),
    postImage: run(async (el) => {
      const f = el.files && el.files[0]; if (!f) return;
      const form = el.closest('form'), keep = {};
      if (form) Array.from(form.elements).forEach((x) => { if (x.id && x.type !== 'file') keep[x.id] = x.type === 'checkbox' ? x.checked : x.value; });
      S.draftImage = await readImage(f, 900, false); render();
      Object.keys(keep).forEach((id) => { const x = document.getElementById(id); if (x) { if (x.type === 'checkbox') x.checked = keep[id]; else x.value = keep[id]; } });
    })
  };

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-a]');
    if (!t || !$app.contains(t)) return;
    const fn = acts[t.dataset.a];
    if (fn) fn(t.dataset, t, e);
  });
  document.addEventListener('submit', (e) => { const f = e.target; if (!f.dataset.form) return; e.preventDefault(); const fn = forms[f.dataset.form]; if (fn) fn(new FormData(f), f); });
  document.addEventListener('input', (e) => { const n = e.target.dataset && e.target.dataset.in; if (n && inputs[n]) inputs[n](e.target); });
  document.addEventListener('change', (e) => { const n = e.target.dataset && e.target.dataset.ch; if (n && changes[n]) changes[n](e.target); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.sheet) { S.sheet = null; render(); } });
  if (window.matchMedia) { try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* older browsers */ } }

  (async function boot() {
    render();
    const logged = await Store.init();
    render();
    if (logged) setTimeout(() => { if (S.screen === 'splash') enterApp(); }, 1200);
    if (Store.mode === 'server' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})();
