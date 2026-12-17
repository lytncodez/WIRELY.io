/* Wirely core — all app logic, shared by the browser (demo mode) and the Node server.
   Every API function has the shape fn(db, me, args) and returns plain JSON. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WirelyCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 864e5, HOUR = 36e5;
  const newId = (p) => p + Math.random().toString(36).slice(2, 10);
  const code6 = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  const STAGES = { '-1': 'Not this time', 1: 'Applied', 2: 'Reviewed', 3: 'Interview', 4: 'Offer', 5: 'Active', 6: 'Completed' };
  // One colour per kind of post, everywhere in the app
  const TYPE_COLOR = { internship: '#F6CDD3', job: '#F5C37A', event: '#CBC2F7', course: '#BFE6CB', training: '#BFE3F5', update: '#FDE1D2' };
  const TYPE_FILTER = { Jobs: ['job'], Internships: ['internship'], Events: ['event'], Learning: ['course'], Training: ['training'] };
  const SKILLS = ['Python', 'SQL', 'APIs', 'Backend', 'Data analysis', 'Excel', 'Figma', 'Graphic design', 'UX research', 'Music production', 'Copywriting', 'Video editing', 'Public speaking', 'Marketing'];
  const CITIES = ['Accra', 'Kumasi', 'Takoradi', 'Cape Coast', 'Tamale', 'Online'];
  const CATS = ['Tech', 'Music', 'Design', 'Business', 'Film'];
  const REPORT_REASONS = ['Asks me to pay to apply', 'Looks fake or misleading', 'Offensive or unsafe', 'Spam'];
  const HIDE_AFTER_REPORTS = 3;

  function seed(now) {
    now = now || Date.now();
    const at = (days, hour) => { const d = new Date(now + days * DAY); if (hour != null) d.setHours(hour, 0, 0, 0); return d.toISOString(); };
    const orgs = [
      { id: 'o1', name: 'Studio Kora', city: 'Accra', bio: 'Independent design studio working on brands, books and packaging.', verified: true },
      { id: 'o2', name: 'Code Circle', city: 'Online', bio: 'A community of developers who build, teach and ship together.', verified: true },
      { id: 'o3', name: 'Beat Lab', city: 'Accra', bio: 'Recording studio and production school.', verified: true },
      { id: 'o4', name: 'Data Hub', city: 'Online', bio: 'Practical data courses and analytics projects.', verified: true },
      { id: 'o5', name: 'Pitch Night', city: 'Kumasi', bio: 'Monthly founder showcases and startup support.', verified: true },
      { id: 'o6', name: 'Design Co.', city: 'Online', bio: 'Product design collective running reviews and clinics.', verified: true },
      { id: 'o7', name: 'Reel Society', city: 'Accra', bio: 'Film screenings, crews and filmmaking workshops.', verified: false }
    ];
    const P = (o) => Object.assign({ userId: null, city: 'Accra', mode: 'On-site', cat: 'Tech', skills: [], tags: [], paid: false, date: null, deadline: null, weeks: null, image: null, checkinCode: null, hidden: false, base: { likes: 0, going: 0 }, createdAt: at(-1) }, o,
      (o.type === 'event' || o.type === 'training') ? { checkinCode: o.checkinCode || code6() } : {});
    const posts = [
      P({ id: 'p0', orgId: 'o1', type: 'internship', title: 'Design Intern', kicker: '12 weeks · Paid', body: 'Join the studio on live client briefs: identities, packaging and book covers.', cat: 'Design', skills: ['Figma', 'Graphic design'], tags: ['On-site', 'Paid'], paid: true, deadline: at(-30), weeks: 12, base: { likes: 210, going: 64 }, createdAt: at(-40) }),
      P({ id: 'p1', orgId: 'o1', type: 'internship', title: 'Creative\nInternship', kicker: '3 months · Paid', body: 'Work alongside our design team on real client briefs. Open to students and recent graduates.', cat: 'Design', skills: ['Figma', 'Graphic design'], tags: ['On-site', '3 months', 'Paid'], paid: true, deadline: at(2.6), weeks: 12, base: { likes: 128, going: 38 }, createdAt: at(-0.1) }),
      P({ id: 'p2', orgId: 'o2', type: 'event', title: 'Intro to\nAPIs', kicker: 'Webinar · Free', body: 'A hands-on session building your first backend API. Bring a laptop and your questions.', city: 'Online', mode: 'Online', skills: ['Python', 'Backend', 'APIs'], tags: ['Webinar', 'Beginner friendly'], date: at(2, 16), deadline: at(2, 16), base: { likes: 342, going: 186 }, createdAt: at(-0.2) }),
      P({ id: 'p3', orgId: 'o4', type: 'course', title: 'SQL for\nAnalysts', kicker: '6 weeks · Certificate', body: 'Self-paced lessons with weekly projects. Finishing it adds a verified badge to your profile.', city: 'Online', mode: 'Online', skills: ['SQL', 'Data analysis'], tags: ['Self-paced', 'Certificate'], date: at(6, 9), deadline: at(6, 9), weeks: 6, base: { likes: 96, going: 230 }, createdAt: at(-1) }),
      P({ id: 'p4', orgId: 'o3', type: 'job', title: 'Studio\nAssistant', kicker: 'Part-time · Weekends', body: 'Help run sessions, manage files and learn production on the job.', cat: 'Music', skills: ['Music production'], tags: ['Part-time', 'Weekends'], paid: true, deadline: at(5), base: { likes: 57, going: 18 }, createdAt: at(-2) }),
      P({ id: 'p5', orgId: 'o2', type: 'internship', title: 'Backend\nIntern', kicker: '6 months · Paid', body: 'Build APIs and data pipelines with a small, friendly engineering team.', mode: 'Hybrid', skills: ['Python', 'APIs', 'SQL', 'Backend'], tags: ['Hybrid', 'Paid'], paid: true, deadline: at(12), weeks: 24, base: { likes: 77, going: 52 }, createdAt: at(-3) }),
      P({ id: 'p6', orgId: 'o4', type: 'internship', title: 'Data Analyst\nIntern', kicker: '6 months · Remote', body: 'Clean, analyse and visualise data for real partner projects.', city: 'Online', mode: 'Remote', skills: ['Python', 'SQL', 'Excel', 'Data analysis'], tags: ['Remote', '6 months'], deadline: at(8), weeks: 24, base: { likes: 64, going: 39 }, createdAt: at(-4) }),
      P({ id: 'p7', orgId: 'o3', type: 'internship', title: 'Audio\nIntern', kicker: '3 months', body: 'Assist engineers in the studio and learn mixing from the ground up.', cat: 'Music', skills: ['Music production'], tags: ['On-site', '3 months'], deadline: at(9), weeks: 12, base: { likes: 45, going: 22 }, createdAt: at(-0.5) }),
      P({ id: 'p8', orgId: 'o6', type: 'internship', title: 'UI/UX\nIntern', kicker: 'Remote · Paid', body: 'Design and test app screens with a senior product designer as your mentor.', city: 'Online', mode: 'Remote', cat: 'Design', skills: ['Figma', 'UX research'], tags: ['Remote', 'Paid'], paid: true, deadline: at(14), weeks: 12, base: { likes: 88, going: 47 }, createdAt: at(-1.5) }),
      P({ id: 'p9', orgId: 'o5', type: 'internship', title: 'Marketing\nIntern', kicker: 'Hybrid · Kumasi', body: 'Plan campaigns, write copy and help run monthly founder events.', city: 'Kumasi', mode: 'Hybrid', cat: 'Business', skills: ['Copywriting', 'Marketing'], tags: ['Hybrid'], deadline: at(21), weeks: 12, base: { likes: 31, going: 12 }, createdAt: at(-5) }),
      P({ id: 'p10', orgId: 'o5', type: 'event', title: 'Founders\nPitch Night', kicker: 'Meetup · Free', body: 'Five early-stage founders pitch, then open networking.', city: 'Kumasi', cat: 'Business', skills: ['Public speaking'], tags: ['Meetup'], date: at(1, 18), deadline: at(1, 18), base: { likes: 120, going: 94 }, createdAt: at(-2) }),
      P({ id: 'p11', orgId: 'o4', type: 'training', title: 'Data viz\nbootcamp', kicker: 'Workshop · 2 days', body: 'Two hands-on days turning messy data into clear charts.', skills: ['Data analysis', 'Excel'], tags: ['Workshop', 'Osu'], date: at(4, 10), deadline: at(3, 23), base: { likes: 73, going: 58 }, createdAt: at(-1) }),
      P({ id: 'p12', orgId: 'o3', type: 'event', title: 'Beat-making\nworkshop', kicker: 'Workshop · Free', body: 'Make a beat from scratch in two hours. Laptops provided.', cat: 'Music', skills: ['Music production'], tags: ['Workshop'], date: at(3, 15), deadline: at(3, 15), base: { likes: 99, going: 71 }, createdAt: at(-0.8) }),
      P({ id: 'p13', orgId: 'o6', type: 'event', title: 'Portfolio\nreview clinic', kicker: 'Online · Free', body: 'Get your portfolio reviewed live by working designers.', city: 'Online', mode: 'Online', cat: 'Design', skills: ['Figma', 'Graphic design', 'UX research'], tags: ['Clinic'], date: at(5, 17), deadline: at(5, 17), base: { likes: 140, going: 102 }, createdAt: at(-0.3) }),
      P({ id: 'p14', orgId: 'o7', type: 'event', title: 'Short film\nnight', kicker: 'Screening', body: 'Local shorts on the big screen, with a Q&A from the directors.', cat: 'Film', skills: ['Video editing'], tags: ['Screening'], date: at(6, 19), deadline: at(6, 19), base: { likes: 66, going: 80 }, createdAt: at(-0.6) }),
      P({ id: 'p15', orgId: 'o2', type: 'training', title: 'Backend\nbootcamp', kicker: '8 weeks · Online', body: 'Weekly live classes and projects: APIs, databases and deployment.', city: 'Online', mode: 'Online', skills: ['Python', 'Backend', 'APIs', 'SQL'], tags: ['Bootcamp', 'Certificate'], date: at(10, 18), deadline: at(9, 23), weeks: 8, base: { likes: 154, going: 120 }, createdAt: at(-2.5) }),
      P({ id: 'p16', orgId: 'o2', type: 'event', title: 'Builders\nNight', kicker: 'Meetup · Free', body: 'Show what you are building, meet other builders, eat jollof.', skills: ['Backend', 'Python'], tags: ['Meetup', 'East Legon'], date: new Date(Math.ceil((now + 2 * HOUR) / HOUR) * HOUR).toISOString(), deadline: new Date(Math.ceil((now + 2 * HOUR) / HOUR) * HOUR).toISOString(), checkinCode: 'BUILD7', base: { likes: 87, going: 63 }, createdAt: at(-0.4) }),
      P({ id: 'p17', orgId: 'o1', type: 'event', title: 'Open studio:\nBrand design', kicker: 'Studio visit · Free', body: 'See how a brand identity comes together, from first sketch to final files.', cat: 'Design', skills: ['Graphic design', 'Figma'], tags: ['Studio visit', 'Osu'], date: at(2, 17), deadline: at(2, 17), checkinCode: 'KORA24', base: { likes: 52, going: 31 }, createdAt: at(-0.05) }),
      P({ id: 'p18', orgId: 'o2', type: 'event', title: 'Git & GitHub\nbasics', kicker: 'Workshop · Free', body: 'Branches, pull requests and not losing your work.', skills: ['Backend'], tags: ['Workshop'], date: at(-10, 15), deadline: at(-10, 15), base: { likes: 61, going: 74 }, createdAt: at(-20) }),
      P({ id: 'p19', orgId: null, userId: 'u_demo', type: 'update', title: 'Looking for a\nSQL study buddy', kicker: 'Update', body: 'Starting the Data Hub SQL course next week. Anyone want to do the weekly projects together?', city: 'Accra', cat: 'Tech', skills: ['SQL'], createdAt: at(-0.7) })
    ];
    const U = (o) => Object.assign({ role: 'member', orgId: null, city: 'Accra', skills: [], interests: [], about: '', experience: [], education: [], photo: null, headline: '', joinedAt: at(-60) }, o);
    const users = [
      U({ id: 'u_demo', email: 'demo@wirely.app', name: 'Esi Mensah', headline: 'Data Science student · Backend developer', skills: ['Python', 'SQL', 'Backend', 'Figma'], interests: ['Tech', 'Design'], about: 'I like building things that turn messy data into something useful.', experience: ['Design Intern — Studio Kora — 2026'], education: ['BSc Data Science and Analytics — 2025–2029'] }),
      U({ id: 'u_org1', email: 'team@studiokora.example', name: 'Studio Kora team', role: 'org', orgId: 'o1' }),
      U({ id: 'u_kofi', email: 'kofi@example.com', name: 'Kofi Asante', headline: 'Illustration student', skills: ['Figma', 'Graphic design'], interests: ['Design'] }),
      U({ id: 'u_abena', email: 'abena@example.com', name: 'Abena Owusu', headline: 'UX researcher in training', skills: ['UX research', 'Figma'], interests: ['Design', 'Tech'] }),
      U({ id: 'u_yaw', email: 'yaw@example.com', name: 'Yaw Boateng', headline: 'Designer and video editor', city: 'Kumasi', skills: ['Graphic design', 'Video editing'], interests: ['Design', 'Film'] })
    ];
    const S = (userId, postId, extra) => Object.assign({ userId, postId, at: at(-1), checkedIn: false }, extra);
    return {
      v: 2, users, orgs, posts, likes: [], saves: [], reports: [],
      subs: [S('u_demo', 'p2'), S('u_demo', 'p16'), S('u_demo', 'p18', { checkedIn: true }), S('u_kofi', 'p17'), S('u_abena', 'p17'), S('u_kofi', 'p13')],
      enrollments: [],
      follows: [{ userId: 'u_demo', type: 'org', id: 'o2' }, { userId: 'u_demo', type: 'user', id: 'u_kofi' }, { userId: 'u_kofi', type: 'user', id: 'u_demo' }, { userId: 'u_abena', type: 'org', id: 'o1' }],
      comments: [
        { id: 'c1', postId: 'p1', userId: 'u_kofi', text: 'Is this open to first-years?', at: at(-0.08) },
        { id: 'c2', postId: 'p1', userId: 'u_org1', text: 'Yes! Second-years and up mostly, but strong first-years should apply too.', at: at(-0.06) }
      ],
      applications: [
        { id: 'a0', userId: 'u_demo', postId: 'p0', stage: 5, appliedAt: at(-35), startedAt: at(-24), tasks: [
          { id: 't1', text: 'Read the studio brand guide', done: true }, { id: 't2', text: 'Moodboard for the café client', done: true },
          { id: 't3', text: 'Portfolio review — Fri 2 PM', done: false }, { id: 't4', text: 'Logo explorations, round 2', done: false }] },
        { id: 'a1', userId: 'u_demo', postId: 'p5', stage: 3, appliedAt: at(-6), tasks: [] },
        { id: 'a2', userId: 'u_demo', postId: 'p6', stage: 1, appliedAt: at(-3), tasks: [] },
        { id: 'a3', userId: 'u_kofi', postId: 'p1', stage: 1, appliedAt: at(-0.05), tasks: [], note: 'I have been drawing book covers for two years. Portfolio on my profile.' },
        { id: 'a4', userId: 'u_abena', postId: 'p1', stage: 2, appliedAt: at(-1), tasks: [], note: 'I would love to bring research into brand work.' },
        { id: 'a5', userId: 'u_yaw', postId: 'p1', stage: 3, appliedAt: at(-2), tasks: [], note: 'Designer and editor, happy to relocate to Accra.' }
      ]
    };
  }

  const lc = (a) => (a || []).map((s) => String(s).toLowerCase());
  const user = (db, id) => db.users.find((u) => u.id === id);
  const orgOf = (db, id) => db.orgs.find((o) => o.id === id);
  const pubUser = (db, u) => {
    if (!u) return null;
    if (u.role === 'org') { const o = orgOf(db, u.orgId); return { id: u.id, name: o ? o.name : u.name, isOrg: true, orgId: u.orgId, verified: !!(o && o.verified), photo: null, headline: 'Organisation', city: o ? o.city : '' }; }
    return { id: u.id, name: u.name, headline: u.headline, city: u.city, photo: u.photo || null, isOrg: false };
  };
  const follows = (db, me, type, id) => !!me && db.follows.some((f) => f.userId === me.id && f.type === type && f.id === id);
  const isOwner = (me, p) => !!me && ((p.userId && p.userId === me.id) || (me.role === 'org' && p.orgId && p.orgId === me.orgId));
  const live = (p, now) => !p.hidden && (!p.deadline || new Date(p.deadline).getTime() > now);

  function view(db, me, p) {
    const org = p.orgId ? orgOf(db, p.orgId) : null;
    const author = p.userId ? user(db, p.userId) : null;
    const mine = (arr) => !!me && arr.some((x) => x.postId === p.id && x.userId === me.id);
    const sub = me ? db.subs.find((x) => x.postId === p.id && x.userId === me.id) : null;
    const enr = me ? db.enrollments.find((x) => x.postId === p.id && x.userId === me.id) : null;
    const app = me ? db.applications.find((a) => a.postId === p.id && a.userId === me.id) : null;
    const count = (arr) => arr.filter((x) => x.postId === p.id).length;
    const skills = lc(me && me.skills);
    const followed = me ? db.follows.filter((f) => f.userId === me.id && f.type === 'user').map((f) => f.id) : [];
    const friendIds = Array.from(new Set([...db.applications, ...db.subs, ...db.enrollments].filter((x) => x.postId === p.id && followed.includes(x.userId)).map((x) => x.userId)));
    const owner = isOwner(me, p);
    return Object.assign({}, p, {
      color: TYPE_COLOR[p.type] || '#FDE1D2',
      checkinCode: owner ? p.checkinCode : null,
      org: org ? { id: org.id, name: org.name, verified: !!org.verified } : null,
      author: author ? pubUser(db, author) : null,
      by: org ? org.name : author ? author.name : 'Wirely',
      verified: !!(org && org.verified),
      likes: (p.base.likes || 0) + count(db.likes), liked: mine(db.likes), saved: mine(db.saves),
      going: (p.base.going || 0) + count(db.subs) + count(db.applications) + count(db.enrollments),
      subscribed: !!sub, checkedIn: !!(sub && sub.checkedIn), enrolled: !!enr, completed: !!(enr && enr.completed),
      applied: !!app, stage: app ? app.stage : 0,
      fits: (p.skills || []).filter((s) => skills.includes(s.toLowerCase())),
      near: !!me && p.city === me.city,
      friends: friendIds.slice(0, 3).map((id) => pubUser(db, user(db, id))),
      comments: count(db.comments), isOwner: owner,
      following: org ? follows(db, me, 'org', org.id) : author ? follows(db, me, 'user', author.id) : false
    });
  }
  function score(db, me, p) {
    if (!me) return 0;
    const v = view(db, me, p);
    return v.fits.length * 3 + (v.near || p.city === 'Online' ? 1 : 0) + ((me.interests || []).includes(p.cat) ? 2 : 0) + v.friends.length;
  }

  const needUser = (me) => { if (!me) throw new Error('Please log in first.'); };
  const needOrg = (me) => { needUser(me); if (me.role !== 'org') throw new Error('Only organisation accounts can do that.'); };
  const needMember = (me) => { needUser(me); if (me.role === 'org') throw new Error('Organisation accounts cannot apply or register. Use a personal account.'); };
  const toggle = (arr, me, postId, extra) => {
    const i = arr.findIndex((x) => x.userId === me.id && x.postId === postId);
    if (i >= 0) { arr.splice(i, 1); return false; }
    arr.push(Object.assign({ userId: me.id, postId, at: new Date().toISOString() }, extra || {})); return true;
  };
  const getPost = (db, id) => { const p = db.posts.find((x) => x.id === id); if (!p) throw new Error('That post no longer exists.'); return p; };
  const orgApp = (db, me, appId) => {
    const a = db.applications.find((x) => x.id === appId);
    const p = a && db.posts.find((x) => x.id === a.postId);
    if (!a || !p || p.orgId !== me.orgId) throw new Error('Applicant not found.');
    return a;
  };
  const hasTeam = (db, orgId) => db.users.some((u) => u.role === 'org' && u.orgId === orgId);
  const one = (s) => String(s || '').replace(/\n/g, ' ');

  const api = {
    me(db, me) {
      needUser(me);
      const mine = (arr) => arr.filter((x) => x.userId === me.id);
      const org = me.role === 'org' ? orgOf(db, me.orgId) : null;
      return Object.assign(pubUser(db, me), {
        email: me.email, role: me.role, orgId: me.orgId, org: org ? { id: org.id, name: org.name, verified: !!org.verified, bio: org.bio, city: org.city } : null,
        skills: me.skills || [], interests: me.interests || [], about: me.about || '', experience: me.experience || [], education: me.education || [],
        realName: me.name, headline: me.headline || '', city: me.city,
        followers: db.follows.filter((f) => f.type === 'user' && f.id === me.id).length,
        followingCount: mine(db.follows).length,
        stats: { events: mine(db.subs).filter((s) => s.checkedIn).length, courses: mine(db.enrollments).length, posts: db.posts.filter((p) => p.userId === me.id).length }
      });
    },
    updateProfile(db, me, a) {
      needUser(me);
      ['name', 'headline', 'city', 'about', 'photo'].forEach((k) => { if (a[k] !== undefined) me[k] = a[k] === null ? null : String(a[k]).slice(0, k === 'photo' ? 400000 : 400); });
      ['skills', 'experience', 'education', 'interests'].forEach((k) => { if (Array.isArray(a[k])) me[k] = a[k].map((s) => String(s).trim()).filter(Boolean).slice(0, 30); });
      if (me.role === 'org') {
        const o = orgOf(db, me.orgId);
        if (o) { if (a.orgName) o.name = String(a.orgName).slice(0, 60); if (a.bio !== undefined) o.bio = String(a.bio).slice(0, 400); if (a.city) o.city = a.city; }
      }
      if (!me.name) me.name = 'New member';
      return api.me(db, me);
    },
    home(db, me, a) {
      const now = Date.now(); a = a || {};
      const size = 8, page = Math.max(0, a.page | 0);
      let list = db.posts.filter((p) => live(p, now));
      if (a.filter === 'Following') {
        if (!me) list = [];
        else {
          const f = db.follows.filter((x) => x.userId === me.id);
          list = list.filter((p) => f.some((x) => (x.type === 'org' && x.id === p.orgId) || (x.type === 'user' && x.id === p.userId)));
        }
      } else if (TYPE_FILTER[a.filter]) list = list.filter((p) => TYPE_FILTER[a.filter].includes(p.type));
      list.sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt));
      const out = { feed: list.slice(page * size, page * size + size).map((p) => view(db, me, p)), more: list.length > (page + 1) * size, page };
      if (page === 0) {
        out.fresh = me ? list.filter((p) => score(db, me, p) >= 3).length : list.length;
        out.closing = db.posts.filter((p) => live(p, now) && ['internship', 'job', 'course', 'training'].includes(p.type) && p.deadline)
          .sort((x, y) => new Date(x.deadline) - new Date(y.deadline)).slice(0, 6).map((p) => view(db, me, p));
        const city = (me && me.city) || 'Accra';
        out.city = city;
        out.near = db.posts.filter((p) => live(p, now) && (p.type === 'event' || p.type === 'training') && p.city === city && new Date(p.date) - now < 8 * DAY)
          .sort((x, y) => new Date(x.date) - new Date(y.date)).slice(0, 6).map((p) => view(db, me, p));
        out.forYou = me && me.role !== 'org' ? db.posts.filter((p) => live(p, now) && (p.type === 'internship' || p.type === 'job') && !db.applications.some((x) => x.userId === me.id && x.postId === p.id))
          .map((p) => [score(db, me, p), p]).filter((x) => x[0] >= 3).sort((x, y) => y[0] - x[0]).slice(0, 4).map((x) => view(db, me, x[1])) : [];
      }
      return out;
    },
    post(db, me, a) {
      const p = getPost(db, a.id);
      const v = view(db, me, p);
      v.commentList = db.comments.filter((c) => c.postId === p.id).sort((x, y) => new Date(x.at) - new Date(y.at))
        .map((c) => ({ id: c.id, text: c.text, at: c.at, author: pubUser(db, user(db, c.userId)), mine: !!me && c.userId === me.id }));
      v.reported = !!me && db.reports.some((r) => r.postId === p.id && r.userId === me.id);
      return v;
    },
    toggleLike(db, me, a) { needUser(me); getPost(db, a.id); toggle(db.likes, me, a.id); return view(db, me, getPost(db, a.id)); },
    toggleSave(db, me, a) { needUser(me); getPost(db, a.id); toggle(db.saves, me, a.id); return view(db, me, getPost(db, a.id)); },
    act(db, me, a) {
      needMember(me);
      const p = getPost(db, a.id);
      if (p.type === 'update') throw new Error('Nothing to sign up for on an update.');
      if (p.type === 'internship' || p.type === 'job') {
        const i = db.applications.findIndex((x) => x.userId === me.id && x.postId === p.id);
        if (i >= 0) { if (db.applications[i].stage < 5) db.applications.splice(i, 1); }
        else {
          if (!live(p, Date.now())) throw new Error('Applications for this have closed.');
          db.applications.push({ id: newId('a'), userId: me.id, postId: p.id, stage: 1, appliedAt: new Date().toISOString(), tasks: [], note: String(a.note || '').slice(0, 500) });
        }
      } else if (p.type === 'course') toggle(db.enrollments, me, p.id, { completed: false });
      else {
        const s = db.subs.find((x) => x.userId === me.id && x.postId === p.id);
        if (s && s.checkedIn) throw new Error('You already attended this one.');
        toggle(db.subs, me, p.id, { checkedIn: false });
      }
      return view(db, me, p);
    },
    checkIn(db, me, a) {
      needMember(me);
      const p = getPost(db, a.id);
      const s = db.subs.find((x) => x.userId === me.id && x.postId === p.id);
      if (!s) throw new Error('Register for this event first.');
      if (!p.checkinCode || String(a.code || '').trim().toUpperCase() !== p.checkinCode) throw new Error('That code does not match. Ask the organiser for the check-in code.');
      if (p.date && new Date(p.date) - Date.now() > 12 * HOUR) throw new Error('Check-in opens on the day of the event.');
      s.checkedIn = true; s.checkedInAt = new Date().toISOString();
      return view(db, me, p);
    },
    createPost(db, me, a) {
      needUser(me);
      const type = ['internship', 'job', 'event', 'course', 'training', 'update'].includes(a.type) ? a.type : 'update';
      if (me.role !== 'org' && type !== 'update' && type !== 'event') throw new Error('Only organisations can post internships, jobs, courses and training. You can post updates and events.');
      const title = String(a.title || '').trim().slice(0, 60);
      if (!title) throw new Error('Give your post a title.');
      if (type !== 'update' && !a.date) throw new Error('Add a date or deadline.');
      const when = a.date ? new Date(a.date).toISOString() : null;
      const p = {
        id: newId('p'), orgId: me.role === 'org' ? me.orgId : null, userId: me.id, type, title,
        kicker: String(a.kicker || '').slice(0, 40) || (type === 'update' ? 'Update' : type[0].toUpperCase() + type.slice(1)),
        body: String(a.body || '').slice(0, 1200), city: CITIES.includes(a.city) ? a.city : (me.city || 'Accra'), mode: a.city === 'Online' ? 'Online' : (a.mode || 'On-site'),
        cat: CATS.includes(a.cat) ? a.cat : 'Tech', skills: (a.skills || []).slice(0, 8).map(String), tags: (a.tags || []).slice(0, 5).map(String), paid: !!a.paid,
        date: ['event', 'training', 'course'].includes(type) ? when : null, deadline: type === 'update' ? null : when,
        weeks: a.weeks ? Math.min(52, Math.max(1, a.weeks | 0)) : (type === 'internship' ? 12 : null),
        image: typeof a.image === 'string' && a.image.startsWith('data:image/') ? a.image.slice(0, 600000) : null,
        checkinCode: (type === 'event' || type === 'training') ? code6() : null, hidden: false,
        base: { likes: 0, going: 0 }, createdAt: new Date().toISOString()
      };
      db.posts.push(p);
      return view(db, me, p);
    },
    deletePost(db, me, a) {
      needUser(me);
      const p = getPost(db, a.id);
      if (!isOwner(me, p)) throw new Error('You can only delete your own posts.');
      db.posts = db.posts.filter((x) => x.id !== p.id);
      ['likes', 'saves', 'subs', 'enrollments', 'applications', 'comments', 'reports'].forEach((k) => { db[k] = db[k].filter((x) => x.postId !== p.id); });
      return { ok: true };
    },
    addComment(db, me, a) {
      needUser(me);
      getPost(db, a.id);
      const text = String(a.text || '').trim().slice(0, 500);
      if (!text) throw new Error('Write something first.');
      db.comments.push({ id: newId('c'), postId: a.id, userId: me.id, text, at: new Date().toISOString() });
      return api.post(db, me, { id: a.id });
    },
    deleteComment(db, me, a) {
      needUser(me);
      const c = db.comments.find((x) => x.id === a.id);
      if (!c) return { ok: true };
      const p = db.posts.find((x) => x.id === c.postId);
      if (c.userId !== me.id && !(p && isOwner(me, p))) throw new Error('You can only delete your own comments.');
      db.comments = db.comments.filter((x) => x.id !== c.id);
      return { ok: true };
    },
    report(db, me, a) {
      needUser(me);
      const p = getPost(db, a.id);
      if (!REPORT_REASONS.includes(a.reason)) throw new Error('Pick a reason.');
      if (!db.reports.some((r) => r.postId === p.id && r.userId === me.id)) db.reports.push({ id: newId('r'), postId: p.id, userId: me.id, reason: a.reason, at: new Date().toISOString() });
      if (new Set(db.reports.filter((r) => r.postId === p.id).map((r) => r.userId)).size >= HIDE_AFTER_REPORTS) p.hidden = true;
      return { ok: true, hidden: p.hidden };
    },
    follow(db, me, a) {
      needUser(me);
      if (a.type === 'user' && a.id === me.id) throw new Error("You can't follow yourself.");
      if (a.type === 'org' ? !orgOf(db, a.id) : !user(db, a.id)) throw new Error('Not found.');
      const i = db.follows.findIndex((f) => f.userId === me.id && f.type === a.type && f.id === a.id);
      if (i >= 0) db.follows.splice(i, 1); else db.follows.push({ userId: me.id, type: a.type, id: a.id, at: new Date().toISOString() });
      return { following: i < 0 };
    },
    internships(db, me) {
      needMember(me);
      const now = Date.now();
      const apps = db.applications.filter((x) => x.userId === me.id).map((x) => {
        const p = getPost(db, x.postId), weeks = p.weeks || 12;
        const week = x.startedAt ? Math.min(weeks, Math.floor((now - new Date(x.startedAt)) / (7 * DAY)) + 1) : 0;
        return Object.assign({}, x, { post: view(db, me, p), stageName: STAGES[x.stage], week, weeks, canSimulate: !hasTeam(db, p.orgId) });
      });
      const active = apps.filter((x) => x.stage === 5), pending = apps.filter((x) => x.stage >= 1 && x.stage < 5);
      const declined = apps.filter((x) => x.stage === -1), done = apps.filter((x) => x.stage === 6);
      const browse = db.posts.filter((p) => (p.type === 'internship' || p.type === 'job') && live(p, now) && !apps.some((x) => x.postId === p.id))
        .map((p) => [score(db, me, p), p]).sort((x, y) => y[0] - x[0] || new Date(x[1].deadline) - new Date(y[1].deadline)).map((x) => view(db, me, x[1]));
      return { active, pending, declined, done, browse, counts: { active: active.length, pending: pending.length, browse: browse.length } };
    },
    simulateReply(db, me, a) {
      needMember(me);
      const x = db.applications.find((y) => y.id === a.id && y.userId === me.id);
      if (!x) throw new Error('Application not found.');
      const p = getPost(db, x.postId);
      if (hasTeam(db, p.orgId)) throw new Error(`${orgOf(db, p.orgId).name} reviews applications themselves.`);
      if (x.stage >= 1 && x.stage < 4) x.stage += 1;
      return { stage: x.stage, stageName: STAGES[x.stage] };
    },
    acceptOffer(db, me, a) {
      needMember(me);
      const x = db.applications.find((y) => y.id === a.id && y.userId === me.id);
      if (!x || x.stage !== 4) throw new Error('There is no offer to accept yet.');
      x.stage = 5; x.startedAt = new Date().toISOString();
      x.tasks = [{ id: newId('t'), text: 'Say hello to your team', done: false }, { id: newId('t'), text: 'Set up your tools and accounts', done: false }];
      return { ok: true };
    },
    withdraw(db, me, a) {
      needMember(me);
      db.applications = db.applications.filter((y) => !(y.id === a.id && y.userId === me.id && y.stage < 5));
      return { ok: true };
    },
    requestCompletion(db, me, a) {
      needMember(me);
      const x = db.applications.find((y) => y.id === a.id && y.userId === me.id && y.stage === 5);
      if (!x) throw new Error('Internship not found.');
      const p = getPost(db, x.postId);
      if (!hasTeam(db, p.orgId)) { x.stage = 6; x.completedAt = new Date().toISOString(); return { confirmed: true }; }
      x.completionRequested = true;
      return { confirmed: false };
    },
    toggleTask(db, me, a) {
      needUser(me);
      const x = db.applications.find((y) => y.id === a.appId && y.userId === me.id);
      const t = x && x.tasks.find((y) => y.id === a.taskId);
      if (t) t.done = !t.done;
      return { ok: true };
    },
    addTask(db, me, a) {
      needUser(me);
      const x = db.applications.find((y) => y.id === a.appId && y.userId === me.id);
      const text = String(a.text || '').trim().slice(0, 120);
      if (x && text) x.tasks.push({ id: newId('t'), text, done: false });
      return { ok: true };
    },
    events(db, me, a) {
      const now = Date.now(); a = a || {};
      const q = String(a.q || '').toLowerCase().trim();
      let list = db.posts.filter((p) => !p.hidden && ['event', 'training', 'course'].includes(p.type) && p.date && new Date(p.date).getTime() > now - 3 * HOUR);
      if (a.city && a.city !== 'Anywhere') list = list.filter((p) => p.city === a.city);
      if (a.cat && a.cat !== 'All') list = list.filter((p) => p.cat === a.cat);
      if (a.day) list = list.filter((p) => { const d = new Date(p.date); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === a.day; });
      if (q) list = list.filter((p) => (p.title + ' ' + p.body + ' ' + p.tags.join(' ') + ' ' + view(db, me, p).by).toLowerCase().includes(q));
      list.sort((x, y) => new Date(x.date) - new Date(y.date));
      const going = me ? db.subs.filter((s) => s.userId === me.id && db.posts.some((p) => p.id === s.postId && new Date(p.date) > now)).length : 0;
      return { list: list.map((p) => view(db, me, p)), going };
    },
    profile(db, me, a) {
      const target = a && a.userId ? user(db, a.userId) : me;
      if (!target) throw new Error('Profile not found.');
      if (target.role === 'org') return Object.assign(api.org(db, me, { id: target.orgId }), { redirectOrg: true });
      const now = Date.now(), verified = [], upcoming = [];
      const P = (id) => db.posts.find((x) => x.id === id);
      db.subs.filter((s) => s.userId === target.id).forEach((s) => {
        const p = P(s.postId); if (!p) return;
        if (s.checkedIn) verified.push({ kind: 'Attended', label: one(p.title), by: view(db, me, p).by, color: TYPE_COLOR[p.type], postId: p.id });
        else if (new Date(p.date) > now) upcoming.push(view(db, me, p));
      });
      db.enrollments.filter((s) => s.userId === target.id).forEach((s) => { const p = P(s.postId); if (p) (s.completed ? verified.push({ kind: 'Completed', label: one(p.title), by: view(db, me, p).by, color: TYPE_COLOR.course, postId: p.id }) : upcoming.push(view(db, me, p))); });
      db.applications.filter((s) => s.userId === target.id && s.stage >= 5).forEach((s) => { const p = P(s.postId); if (p) verified.push({ kind: s.stage === 6 ? 'Internship completed' : 'Interning', label: one(p.title), by: view(db, me, p).by, color: TYPE_COLOR.internship, postId: p.id }); });
      const posts = db.posts.filter((p) => p.userId === target.id && !p.hidden).sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt)).map((p) => view(db, me, p));
      const isMe = !!me && me.id === target.id;
      const saved = isMe ? db.saves.filter((s) => s.userId === me.id).map((s) => P(s.postId)).filter((p) => p && !p.hidden).map((p) => view(db, me, p)) : [];
      const base = isMe ? api.me(db, me) : Object.assign(pubUser(db, target), { stats: { events: db.subs.filter((s) => s.userId === target.id && s.checkedIn).length, courses: db.enrollments.filter((s) => s.userId === target.id).length, posts: posts.length } });
      return Object.assign({}, base, {
        skills: target.skills || [], about: target.about || '', experience: target.experience || [], education: target.education || [],
        verified, upcoming: isMe ? upcoming : [], posts, saved, isMe,
        followers: db.follows.filter((f) => f.type === 'user' && f.id === target.id).length,
        followingCount: db.follows.filter((f) => f.userId === target.id).length,
        isFollowing: follows(db, me, 'user', target.id)
      });
    },
    org(db, me, a) {
      const o = orgOf(db, a.id);
      if (!o) throw new Error('Organisation not found.');
      const posts = db.posts.filter((p) => p.orgId === o.id && live(p, Date.now())).sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt)).map((p) => view(db, me, p));
      return Object.assign({}, o, { verified: !!o.verified, posts, followers: db.follows.filter((f) => f.type === 'org' && f.id === o.id).length, isFollowing: follows(db, me, 'org', o.id), isMine: !!me && me.role === 'org' && me.orgId === o.id });
    },
    search(db, me, a) {
      const q = String((a && a.q) || '').toLowerCase().trim();
      if (!q) return { posts: [], orgs: [], people: [] };
      const now = Date.now();
      const posts = db.posts.filter((p) => live(p, now) && (p.title + ' ' + p.body + ' ' + p.type + ' ' + p.cat + ' ' + p.city + ' ' + p.skills.join(' ')).toLowerCase().includes(q)).slice(0, 20).map((p) => view(db, me, p));
      const orgs = db.orgs.filter((o) => (o.name + ' ' + o.bio + ' ' + o.city).toLowerCase().includes(q)).map((o) => Object.assign({}, o, { verified: !!o.verified }));
      const people = db.users.filter((u) => u.role !== 'org' && (!me || u.id !== me.id) && (u.name + ' ' + u.headline + ' ' + (u.skills || []).join(' ')).toLowerCase().includes(q)).slice(0, 10).map((u) => pubUser(db, u));
      return { posts, orgs, people };
    },
    notifications(db, me) {
      needUser(me);
      const now = Date.now(), out = [];
      const P = (id) => db.posts.find((y) => y.id === id);
      if (me.role === 'org') {
        const mine = db.posts.filter((p) => p.orgId === me.orgId);
        mine.forEach((p) => {
          const fresh = db.applications.filter((x) => x.postId === p.id && x.stage === 1).length;
          if (fresh) out.push({ icon: 'user', text: `${fresh} new ${fresh === 1 ? 'applicant' : 'applicants'} for ${one(p.title)}`, postId: p.id, dash: true });
          db.applications.filter((x) => x.postId === p.id && x.completionRequested && x.stage === 5).forEach((x) => out.push({ icon: 'check', text: `${user(db, x.userId).name} asked you to confirm they completed ${one(p.title)}`, postId: p.id, dash: true }));
        });
      } else {
        db.applications.filter((x) => x.userId === me.id).forEach((x) => {
          const p = P(x.postId); if (!p) return;
          const t = one(p.title);
          if (x.stage === 4) out.push({ icon: 'gift', text: `You have an offer for ${t}!`, postId: p.id });
          else if (x.stage === 3) out.push({ icon: 'chat', text: `Interview invite: ${t}`, postId: p.id });
          else if (x.stage === 2) out.push({ icon: 'eye', text: `${t}: your application was reviewed`, postId: p.id });
          else if (x.stage === -1) out.push({ icon: 'x', text: `${t}: not this time. Keep going, there's more for you.`, postId: p.id });
          else if (x.stage === 6 && x.completedAt && now - new Date(x.completedAt) < 7 * DAY) out.push({ icon: 'check', text: `${t} is confirmed on your profile`, postId: p.id });
        });
        db.subs.filter((s) => s.userId === me.id && !s.checkedIn).forEach((s) => {
          const p = P(s.postId);
          if (p && p.date && new Date(p.date) - now < 2 * DAY && new Date(p.date) > now - 6 * HOUR) out.push({ icon: 'cal', text: `${one(p.title)} is coming up. Check in when you arrive.`, postId: p.id });
        });
        db.saves.filter((s) => s.userId === me.id).forEach((s) => {
          const p = P(s.postId);
          if (p && p.deadline && new Date(p.deadline) - now < 3 * DAY && new Date(p.deadline) > now) out.push({ icon: 'clock', text: `Saved: ${one(p.title)} closes soon`, postId: p.id });
        });
      }
      db.comments.filter((c) => c.userId !== me.id && now - new Date(c.at) < 3 * DAY).forEach((c) => {
        const p = P(c.postId);
        if (p && isOwner(me, p)) out.push({ icon: 'chat', text: `${pubUser(db, user(db, c.userId)).name} commented on ${one(p.title)}`, postId: p.id });
      });
      db.follows.filter((f) => f.type === 'user' && f.id === me.id && f.at && now - new Date(f.at) < 7 * DAY).forEach((f) => out.push({ icon: 'user', text: `${user(db, f.userId).name} started following you`, userId: f.userId }));
      return out;
    },
    /* ---- organisation dashboard ---- */
    orgDashboard(db, me) {
      needOrg(me);
      const o = orgOf(db, me.orgId);
      const posts = db.posts.filter((p) => p.orgId === me.orgId).sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt)).map((p) => {
        const v = view(db, me, p);
        v.applicants = db.applications.filter((x) => x.postId === p.id).sort((x, y) => new Date(y.appliedAt) - new Date(x.appliedAt))
          .map((x) => ({ id: x.id, stage: x.stage, stageName: STAGES[x.stage], appliedAt: x.appliedAt, note: x.note || '', completionRequested: !!x.completionRequested, user: Object.assign(pubUser(db, user(db, x.userId)), { skills: user(db, x.userId).skills || [] }) }));
        v.attendees = db.subs.filter((x) => x.postId === p.id).map((x) => ({ checkedIn: !!x.checkedIn, user: pubUser(db, user(db, x.userId)) }));
        v.enrolled = db.enrollments.filter((x) => x.postId === p.id).map((x) => ({ completed: !!x.completed, user: pubUser(db, user(db, x.userId)) }));
        v.isLive = live(p, Date.now());
        return v;
      });
      const all = posts.flatMap((p) => p.applicants);
      return {
        org: Object.assign({}, o, { verified: !!o.verified, followers: db.follows.filter((f) => f.type === 'org' && f.id === o.id).length }), posts,
        stats: { open: posts.filter((p) => p.isLive).length, applicants: all.length, fresh: all.filter((x) => x.stage === 1).length, attendees: posts.reduce((n, p) => n + p.attendees.length, 0) }
      };
    },
    orgSetStage(db, me, a) {
      needOrg(me);
      const x = orgApp(db, me, a.appId);
      const stage = Number(a.stage);
      if (![1, 2, 3, 4, -1].includes(stage)) throw new Error('Unknown stage.');
      if (x.stage >= 5) throw new Error('This person already started.');
      x.stage = stage;
      return { ok: true, stageName: STAGES[stage] };
    },
    orgConfirmCompletion(db, me, a) {
      needOrg(me);
      const x = orgApp(db, me, a.appId);
      if (x.stage !== 5) throw new Error('This internship is not in progress.');
      x.stage = 6; x.completedAt = new Date().toISOString(); x.completionRequested = false;
      return { ok: true };
    },
    orgCheckIn(db, me, a) {
      needOrg(me);
      const p = getPost(db, a.postId);
      if (p.orgId !== me.orgId) throw new Error('Not your event.');
      const s = db.subs.find((x) => x.postId === p.id && x.userId === a.userId);
      if (!s) throw new Error('This person is not registered.');
      s.checkedIn = !s.checkedIn; if (s.checkedIn) s.checkedInAt = new Date().toISOString();
      return { checkedIn: s.checkedIn };
    },
    orgCompleteCourse(db, me, a) {
      needOrg(me);
      const p = getPost(db, a.postId);
      if (p.orgId !== me.orgId) throw new Error('Not your course.');
      const s = db.enrollments.find((x) => x.postId === p.id && x.userId === a.userId);
      if (!s) throw new Error('This person is not enrolled.');
      s.completed = !s.completed;
      return { completed: s.completed };
    }
  };

  function createUser(db, a) {
    const email = String(a.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Enter a valid email address.');
    if (db.users.some((u) => u.email === email)) throw new Error('An account with that email already exists. Log in instead.');
    const name = String(a.name || '').trim().slice(0, 60);
    if (!name) throw new Error(a.role === 'org' ? 'Enter your organisation\'s name.' : 'Enter your name.');
    const u = { id: newId('u'), email, name, role: 'member', orgId: null, headline: '', city: 'Accra', skills: [], interests: [], about: '', experience: [], education: [], photo: null, joinedAt: new Date().toISOString() };
    if (a.role === 'org') {
      const o = { id: newId('o'), name, city: 'Accra', bio: '', verified: false };
      db.orgs.push(o);
      u.role = 'org'; u.orgId = o.id; u.name = name + ' team';
    }
    db.users.push(u);
    return u;
  }
  const findByEmail = (db, email) => db.users.find((u) => u.email === String(email || '').trim().toLowerCase());

  return { seed, api, createUser, findByEmail, SKILLS, CITIES, CATS, STAGES, TYPE_COLOR, REPORT_REASONS };
});
