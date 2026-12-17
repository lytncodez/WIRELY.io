// Run with: npm test   (uses Node's built-in test runner, no installs)
const test = require('node:test');
const assert = require('node:assert');
const Core = require('../../client/core.js');
const fresh = () => { const db = Core.seed(); return { db, me: db.users.find((u) => u.id === 'u_demo'), team: db.users.find((u) => u.id === 'u_org1') }; };

test('home feed pages and matches skills', () => {
  const { db, me } = fresh();
  const h = Core.api.home(db, me, {});
  assert.ok(h.feed.length > 0 && h.feed.length <= 8);
  assert.ok(h.more, 'there is a second page');
  assert.ok(h.forYou.every((p) => p.type === 'internship' || p.type === 'job'));
});

test('apply, org moves stages, member accepts offer', () => {
  const { db, me, team } = fresh();
  Core.api.act(db, me, { id: 'p1' });
  const app = db.applications.find((a) => a.userId === me.id && a.postId === 'p1');
  assert.equal(app.stage, 1);
  assert.throws(() => Core.api.simulateReply(db, me, { id: app.id }), /reviews applications themselves/);
  Core.api.orgSetStage(db, team, { appId: app.id, stage: 4 });
  Core.api.acceptOffer(db, me, { id: app.id });
  assert.equal(app.stage, 5);
  Core.api.requestCompletion(db, me, { id: app.id });
  Core.api.orgConfirmCompletion(db, team, { appId: app.id });
  assert.equal(app.stage, 6);
  assert.ok(Core.api.profile(db, me).verified.some((v) => v.kind === 'Internship completed'));
});

test('only the right code checks you in, and only checked-in events are verified', () => {
  const { db, me } = fresh();
  const p = db.posts.find((x) => x.id === 'p17');
  p.date = new Date(Date.now() + 3600e3).toISOString();
  Core.api.act(db, me, { id: 'p17' });
  assert.ok(!Core.api.profile(db, me).verified.some((v) => v.postId === 'p17'));
  assert.throws(() => Core.api.checkIn(db, me, { id: 'p17', code: 'WRONG1' }), /does not match/);
  Core.api.checkIn(db, me, { id: 'p17', code: 'kora24' });
  assert.ok(Core.api.profile(db, me).verified.some((v) => v.postId === 'p17' && v.kind === 'Attended'));
});

test('members cannot post internships; organisations can', () => {
  const { db, me, team } = fresh();
  assert.throws(() => Core.api.createPost(db, me, { type: 'internship', title: 'X', date: '2030-01-01' }), /Only organisations/);
  const p = Core.api.createPost(db, team, { type: 'internship', title: 'Junior Designer', date: '2030-01-01' });
  assert.equal(p.by, 'Studio Kora');
});

test('three reports hide a post', () => {
  const { db } = fresh();
  ['u_demo', 'u_kofi', 'u_abena'].forEach((id) => Core.api.report(db, db.users.find((u) => u.id === id), { id: 'p4', reason: 'Asks me to pay to apply' }));
  assert.ok(db.posts.find((p) => p.id === 'p4').hidden);
  assert.ok(!Core.api.home(db, null, { filter: 'Jobs' }).feed.some((p) => p.id === 'p4'));
});

test('follow shows up in the Following feed', () => {
  const { db, me } = fresh();
  Core.api.follow(db, me, { type: 'org', id: 'o3' });
  const f = Core.api.home(db, me, { filter: 'Following' }).feed;
  assert.ok(f.some((p) => p.org && p.org.id === 'o3'));
});
