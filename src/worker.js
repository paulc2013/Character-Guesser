// The front door. Hands each request to the right game, picture or file.
// Files in public/ are served by Cloudflare before this code runs.
import { groups, titles } from './catalog.js';
import { GameError, randomInt } from './room.js';
import { cleanProfile, profileFromCookie, profileToCookie } from './profile.js';
import { findPicture } from './picture-store.js';

export { GameRoom } from './game-room.js';
export { Picture } from './picture-store.js';

const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels, so codes never spell anything
const CODE = /^[A-Z]{4}$/;
const MAX_BODY = 20_000;

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (error) {
      if (!(error instanceof GameError)) console.error(error);
      const message = error instanceof GameError ? error.message : 'Something went wrong. Try again.';
      return Response.json({ error: message }, { status: error instanceof GameError ? 400 : 500 });
    }
  },
};

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const [area, kind, code, action = ''] = url.pathname.split('/').filter(Boolean);
  const post = request.method === 'POST';

  if (area === 'pictures') {
    const picture = await findPicture(kind, env, ctx);
    return picture ?? notFound();
  }
  if (area !== 'api') return notFound();

  if (kind === 'titles') return json(
    groups.flatMap((group) => titles.filter((t) => t.group === group).map(({ id, name }) => ({ id, name, group }))),
  );

  if (kind === 'profile') {
    if (!post) return json(profileFromCookie(request.headers.get('Cookie')));
    const profile = cleanProfile(await readJson(request));
    return json(profile, { 'Set-Cookie': profileToCookie(profile, { secure: url.protocol === 'https:' }) });
  }

  if (kind !== 'rooms') return notFound();
  const room = (name) => ctx.exports.GameRoom.get(ctx.exports.GameRoom.idFromName(name));

  if (!code) {
    if (!post) return notFound();
    const body = await readJson(request);
    // Codes are random, so a clash with a running game is rare. Try another if it happens.
    for (let attempt = 0; attempt < 5; attempt++) {
      const fresh = Array.from({ length: 4 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
      const result = await room(fresh).create(fresh, body);
      if (!result.taken) return answer(result);
    }
    throw new GameError("Couldn't start a game. Try again.");
  }

  const name = code.toUpperCase();
  if (!CODE.test(name)) throw new GameError("There's no game with that code.");
  if (action === 'live') return room(name).fetch(request);
  const body = post ? await readJson(request) : { token: url.searchParams.get('token') };
  return answer(post ? await room(name).act(action, body) : await room(name).look(action, body));
}

const json = (body, headers = {}) => Response.json(body, { headers: { 'Cache-Control': 'no-store', ...headers } });
const notFound = () => Response.json({ error: 'Not found.' }, { status: 404 });
const answer = ({ error, view }) => {
  if (error) throw new GameError(error);
  return json(view);
};

async function readJson(request) {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new GameError('That was too much to send.');
  try {
    return Object(JSON.parse(text || '{}'));
  } catch {
    throw new GameError('That request could not be read.');
  }
}
