import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from '../server.js';
import { characters, titleById } from '../src/catalog.js';
import { CONFIDENT, assignCharacters, familiarity, groupFamiliarity } from '../src/match.js';
import { cleanProfile, profileFromCookie, profileToCookie } from '../src/profile.js';
import { Room } from '../src/room.js';

const profile = (name, titles = {}, seen = []) => ({ name, titles, seen });
const token = (n) => `token-number-${String(n).padStart(8, '0')}`;

function roomOf(count) {
  const room = new Room('TEST');
  for (let i = 0; i < count; i++) room.join(token(i), profile(`P${i}`, { hpm: 2, mcu: 2, sb: 1 }));
  return room;
}

test('the catalog is well formed', () => {
  assert.equal(new Set(characters.map((c) => c.id)).size, characters.length);
  for (const c of characters) {
    assert.ok([1, 2, 3, 4].includes(c.fame), c.id);
    assert.match(c.id, /^[a-z0-9-]+$/);
    for (const id of c.titleIds) assert.ok(titleById.has(id), c.id);
  }
});

test('with shared titles, everyone knows every character, even when other titles differ', () => {
  const players = [
    profile('A', { hpm: 2, halo: 2, liz: 2 }),
    profile('B', { hpb: 2, mcu: 2, sb: 1 }),
    profile('C', { hpm: 1, sw: 2, sb: 2 }),
  ];
  for (let i = 0; i < 200; i++) {
    const picks = assignCharacters(players);
    assert.equal(new Set(picks.map((p) => p.character.id)).size, 3);
    for (const { character, confident } of picks) {
      assert.ok(confident);
      assert.ok(groupFamiliarity(players, character) >= CONFIDENT);
    }
  }
});

test('with nothing shared, it makes best guesses from very famous characters', () => {
  const players = [profile('A', { kh: 2 }), profile('B', { halo: 2 }), profile('C', { liz: 2 })];
  for (let i = 0; i < 50; i++) {
    for (const { character, confident } of assignCharacters(players)) {
      assert.equal(character.fame, 1);
      assert.equal(confident, false);
    }
  }
});

test('book readers know book-only characters and movie watchers might not', () => {
  const peeves = characters.find((c) => c.name === 'Peeves');
  assert.ok(familiarity(profile('A', { hpb: 2 }), peeves) > CONFIDENT);
  assert.ok(familiarity(profile('B', { hpm: 2 }), peeves) < CONFIDENT);
});

test('harder games pick more obscure characters', () => {
  const players = Array.from({ length: 4 }, () => profile('A', { hpm: 2, mcu: 2, got: 2 }));
  const average = (difficulty) => {
    const picks = Array.from({ length: 200 }, () => assignCharacters(players, { difficulty })).flat();
    return picks.reduce((sum, p) => sum + p.character.fame, 0) / picks.length;
  };
  assert.ok(average('easy') + 0.4 < average('medium'));
  assert.ok(average('medium') + 0.4 < average('hard'));
});

test('recently seen characters are avoided while new ones remain', () => {
  const seen = characters.filter((c) => c.titleIds.includes('hpm')).slice(0, 25).map((c) => c.id);
  const players = [profile('A', { hpm: 2 }, seen), profile('B', { hpm: 2 }), profile('C', { hpm: 2 })];
  for (let i = 0; i < 100; i++) {
    for (const { character } of assignCharacters(players)) assert.ok(!seen.includes(character.id));
  }
});

test('nobody is sent their own character until they finish', () => {
  const room = roomOf(4);
  room.start(token(0));
  for (let i = 0; i < 4; i++) {
    const view = room.viewFor(token(i));
    assert.equal(view.players[i].character, null);
    assert.equal(view.players.filter((p) => p.character).length, 3);
    assert.ok(!JSON.stringify(view).includes(room.players[i].character.id));
  }
  room.resolve(token(1), 'p1', 'guessed');
  assert.ok(room.viewFor(token(0)).players[0].character);
});

test('names and titles are only sent when the group wants them', () => {
  const room = roomOf(3);
  room.setSettings(token(0), { showName: false, showTitle: false });
  room.start(token(0));
  assert.equal(room.mine(token(0)).name, null);
  assert.equal(room.viewFor(token(0)).players[1].character.title, null);
});

test('turns skip players who are done, and the round ends when everyone is', () => {
  const room = roomOf(3);
  assert.throws(() => room.start(token(1)), /host/);
  room.start(token(0));
  room.turnId = 'p1';
  room.resolve(token(0), 'p2', 'guessed');
  room.endTurn(token(2), 'p1');
  assert.equal(room.turnId, 'p3');
  room.endTurn(token(2), 'p1'); // a late second tap changes nothing
  assert.equal(room.turnId, 'p3');
  assert.throws(() => room.resolve(token(2), 'p3', 'guessed'), /someone else/);
  room.resolve(token(2), 'p3', 'gave-up');
  assert.equal(room.turnId, 'p1');
  room.resolve(token(1), 'p1', 'guessed');
  assert.equal(room.phase, 'results');
});

test('leaving mid-round passes on the turn', () => {
  for (const [leaver, next] of [[0, 'p2'], [1, 'p3'], [2, 'p1']]) {
    const room = roomOf(3);
    room.start(token(0));
    room.turnId = `p${leaver + 1}`;
    room.leave(token(leaver));
    assert.equal(room.turnId, next);
  }
});

test('a late joiner waits for the next round', () => {
  const room = roomOf(3);
  room.start(token(0));
  room.join(token(9), profile('Late'));
  const view = room.viewFor(token(9));
  assert.equal(view.players[3].status, 'waiting');
  assert.equal(view.players.filter((p) => p.character).length, 3);
});

test('a full profile survives the cookie and fits in one', () => {
  const full = cleanProfile({
    name: 'ÅsaÅsaÅsaÅsaÅsaÅsaÅsa',
    titles: Object.fromEntries([...titleById.keys()].map((id) => [id, 2])),
    seen: characters.toSorted((a, b) => b.id.length - a.id.length).slice(0, 60).map((c) => c.id),
  });
  const cookie = profileToCookie(full, { secure: true });
  assert.ok(cookie.length < 4096, `cookie is ${cookie.length} bytes`);
  assert.deepEqual(profileFromCookie(cookie.split(';')[0]), full);
});

test('three phones can play over HTTP', async (t) => {
  const server = createServer({ picturesDir: '/nonexistent' });
  await new Promise((done) => server.listen(0, done));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const base = `http://localhost:${server.address().port}/api/rooms`;
  const post = async (where, body) => {
    const res = await fetch(base + where, { method: 'POST', body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  const { code } = (await post('', { token: token(0), profile: profile('A') })).body;
  assert.match(code, /^[A-Z]{4}$/);
  assert.equal((await post(`/${code}/start`, { token: token(0) })).status, 400);
  await post(`/${code.toLowerCase()}/join`, { token: token(1), profile: profile('B') });
  await post(`/${code}/join`, { token: token(2), profile: profile('C') });
  assert.equal((await post(`/${code}/start`, { token: token(0) })).body.phase, 'playing');
  assert.equal((await fetch(`${base}/${code}?token=${token(7)}`)).status, 400);
  const stream = await fetch(`${base}/${code}/events?token=${token(1)}`);
  const { value } = await stream.body.getReader().read();
  assert.match(Buffer.from(value).toString(), /"phase":"playing"/);
  assert.equal((await fetch(`http://localhost:${server.address().port}/..%2fpackage.json`)).status, 404);
});
