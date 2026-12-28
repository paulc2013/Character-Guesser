// Runs the real Worker on Cloudflare's local test server.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { unstable_startWorker as startWorker } from 'wrangler';

const token = (n) => `token-number-${String(n).padStart(8, '0')}`;
const profile = (name) => ({ name, titles: { hpm: 2 }, seen: [] });

// Stands in for Wikipedia. It only knows Luna Lovegood.
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 1, 2, 3, 4]);
let downloads = 0;
function wikipedia(request) {
  if (!request.url.includes('/w/api.php')) {
    downloads += 1;
    return new Response(PNG);
  }
  const titles = new URL(request.url).searchParams.get('titles').split('|');
  const luna = { title: 'Luna Lovegood', description: 'Harry Potter character', thumbnail: { source: 'https://upload.wikimedia.org/luna.png' } };
  return Response.json({ query: { pages: titles.includes('Luna Lovegood') ? [luna] : [] } });
}

test('phones can join, play, see pictures and leave', async (t) => {
  const worker = await startWorker({
    config: fileURLToPath(new URL('../wrangler.jsonc', import.meta.url)),
    dev: { server: { port: 0 }, inspector: false, persist: false, logLevel: 'none', outboundService: wikipedia },
  });
  t.after(() => worker.dispose());
  const base = new URL('/api/', await worker.url);
  const post = async (path, body) => {
    const res = await fetch(new URL(path, base), { method: 'POST', body: JSON.stringify(body) });
    return { status: res.status, headers: res.headers, body: await res.json() };
  };

  const saved = await post('profile', profile('Åsa'));
  const back = await fetch(new URL('profile', base), { headers: { Cookie: saved.headers.get('set-cookie').split(';')[0] } });
  assert.deepEqual(await back.json(), profile('Åsa'));

  const { code } = (await post('rooms', { token: token(0), profile: profile('A') })).body;
  assert.match(code, /^[A-Z]{4}$/);
  assert.equal((await post(`rooms/${code}/start`, { token: token(0) })).status, 400);
  assert.equal((await post('rooms/AAAA/join', { token: token(1), profile: profile('B') })).status, 400);

  const live = (n) => new WebSocket(`${String(base).replace(/^http/, 'ws')}rooms/${code}/live?token=${token(n)}`);
  const socket = live(0);
  assert.equal(JSON.parse((await once(socket, 'message'))[0].data).players[0].online, true);
  const next = once(socket, 'message');
  await post(`rooms/${code.toLowerCase()}/join`, { token: token(1), profile: profile('B') });
  assert.deepEqual(JSON.parse((await next)[0].data).players.map((p) => p.name), ['A', 'B']);

  for (let i = 0; i < 2; i++) {
    const picture = await fetch(new URL('/pictures/hpm-luna-lovegood', base));
    assert.equal(picture.headers.get('content-type'), 'image/png');
    assert.deepEqual(new Uint8Array(await picture.arrayBuffer()), PNG);
  }
  assert.equal(downloads, 1);
  assert.equal((await fetch(new URL('/pictures/hpm-griphook', base))).status, 404);

  await post(`rooms/${code}/join`, { token: token(2), profile: profile('C') });
  const game = (await post(`rooms/${code}/start`, { token: token(0) })).body;
  assert.equal(game.phase, 'playing');
  assert.equal(game.players[0].character, null);
  const mine = await (await fetch(new URL(`rooms/${code}/mine?token=${token(0)}`, base))).json();
  assert.ok(mine.name);

  assert.equal((await once(live(7), 'close'))[0].code, 4001);
  assert.equal((await fetch(new URL(`rooms/${code}?token=${token(7)}`, base))).status, 400);
  const closed = once(socket, 'close');
  await post(`rooms/${code}/leave`, { token: token(0) });
  assert.equal((await closed)[0].code, 4001);
});
