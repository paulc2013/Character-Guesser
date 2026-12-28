import { randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { characterById, titles } from './src/catalog.js';
import { Pictures } from './src/pictures.js';
import { cleanProfile, profileFromCookie, profileToCookie } from './src/profile.js';
import { GameError, Room } from './src/room.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const PUBLIC = here('./public');
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels, so codes never spell anything
const ROOM_LIFETIME = 6 * 60 * 60_000;
const MAX_ROOMS = 500;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

export function createServer({ picturesDir = process.env.PICTURES_DIR ?? here('./pictures') } = {}) {
  const rooms = new Map();
  const streams = new Map(); // room code -> Set of { token, res }
  const pictures = new Pictures(picturesDir);

  function newRoom() {
    if (rooms.size >= MAX_ROOMS) throw new GameError('Too many games are running. Try again later.');
    let code;
    do code = Array.from({ length: 4 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
    while (rooms.has(code));
    const room = new Room(code);
    rooms.set(code, room);
    return room;
  }

  function findRoom(code) {
    const room = rooms.get(code.toUpperCase());
    if (!room) throw new GameError("There's no game with that code.");
    room.touchedAt = Date.now();
    return room;
  }

  function broadcast(room) {
    for (const stream of streams.get(room.code) ?? []) {
      if (room.byToken(stream.token)) {
        stream.res.write(`data: ${JSON.stringify(room.viewFor(stream.token))}\n\n`);
      } else {
        stream.res.end('event: gone\ndata: {}\n\n');
      }
    }
  }

  function closeRoom(code) {
    for (const { res } of streams.get(code) ?? []) res.end('event: gone\ndata: {}\n\n');
    streams.delete(code);
    rooms.delete(code);
  }

  function openStream(req, res, room, token) {
    const player = room.require(token);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no',
    });
    const stream = { token, res };
    if (!streams.has(room.code)) streams.set(room.code, new Set());
    const set = streams.get(room.code);
    set.add(stream);
    player.online = true;
    broadcast(room);
    req.on('close', () => {
      set.delete(stream);
      player.online = [...set].some((s) => s.token === token);
      broadcast(room);
    });
  }

  // Fetches the round's pictures while everyone gets ready, and notes any that can't be found.
  function warmPictures(room) {
    for (const player of room.players) {
      const { character } = player;
      pictures.get(character.id).catch((error) => {
        console.warn(`No picture for ${character.id}: ${error.message}`);
        if (player.character !== character) return;
        player.noPicture = true;
        broadcast(room);
      });
    }
  }

  const actions = {
    settings: (room, token, body) => room.setSettings(token, body),
    start: (room, token) => {
      room.start(token);
      warmPictures(room);
    },
    'end-turn': (room, token, body) => room.endTurn(token, body.turnId),
    guessed: (room, token, body) => room.resolve(token, body.playerId, 'guessed'),
    'give-up': (room, token) => room.resolve(token, room.require(token).id, 'gave-up'),
    'end-round': (room, token) => room.endRound(token),
    lobby: (room, token) => room.backToLobby(token),
    leave: (room, token, body) => room.leave(token, body.playerId),
  };

  async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean);
    const json = (body, headers = {}) => {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
      res.end(JSON.stringify(body));
    };

    if (parts[0] === 'pictures') {
      if (!characterById.has(parts[1])) return notFound(res);
      try {
        const { type, bytes } = await pictures.get(parts[1]);
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'private, max-age=604800' });
        return res.end(bytes);
      } catch {
        return notFound(res);
      }
    }

    if (parts[0] !== 'api') return serveFile(url.pathname, res);

    const post = req.method === 'POST';
    const body = post ? await readJson(req) : {};
    const secure = req.headers['x-forwarded-proto'] === 'https';

    if (parts[1] === 'titles') return json(titles.map(({ id, name, group }) => ({ id, name, group })));

    if (parts[1] === 'profile') {
      if (!post) return json(profileFromCookie(req.headers.cookie));
      const profile = cleanProfile(body);
      return json(profile, { 'Set-Cookie': profileToCookie(profile, { secure }) });
    }

    if (parts[1] === 'rooms') {
      const token = String((post ? body.token : url.searchParams.get('token')) ?? '');
      if (!/^[\w-]{16,64}$/.test(token)) throw new GameError('Something is wrong with this browser. Reload the page.');
      if (post && parts.length === 2) {
        const profile = cleanProfile(body.profile);
        if (!profile.name) throw new GameError('Add your name first.');
        const room = newRoom();
        room.join(token, profile);
        return json(room.viewFor(token));
      }
      if (parts.length !== 3 && parts.length !== 4) return notFound(res);
      const room = findRoom(parts[2]);
      const action = parts[3];
      if (!post) {
        if (action === 'events') return openStream(req, res, room, token);
        if (action === 'mine') return json(room.mine(token));
        if (!action) return json(room.viewFor(token));
        return notFound(res);
      }
      if (action === 'join') room.join(token, cleanProfile(body.profile));
      else if (Object.hasOwn(actions, action)) actions[action](room, token, body);
      else return notFound(res);
      if (room.players.length === 0) closeRoom(room.code);
      else broadcast(room);
      return json(room.byToken(token) ? room.viewFor(token) : {});
    }
    return notFound(res);
  }

  async function serveFile(pathname, res) {
    const file = path.join(PUBLIC, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(PUBLIC + path.sep)) return notFound(res);
    try {
      const bytes = await readFile(file);
      const cache = pathname.startsWith('/vendor/') ? 'public, max-age=2592000' : 'no-cache';
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': cache });
      res.end(bytes);
    } catch {
      notFound(res);
    }
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      if (!(error instanceof GameError)) console.error(error);
      if (res.headersSent) return res.end();
      res.writeHead(error instanceof GameError ? 400 : 500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: error instanceof GameError ? error.message : 'Something went wrong. Try again.' }));
    });
  });

  const heartbeat = setInterval(() => {
    for (const set of streams.values()) for (const { res } of set) res.write(': still here\n\n');
    for (const room of rooms.values()) if (Date.now() - room.touchedAt > ROOM_LIFETIME) closeRoom(room.code);
  }, 20_000);
  server.on('close', () => clearInterval(heartbeat));
  return server;
}

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end('{"error":"Not found."}');
}

async function readJson(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 20_000) throw new GameError('That was too much to send.');
  }
  try {
    return Object(JSON.parse(text || '{}'));
  } catch {
    throw new GameError('That request could not be read.');
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  createServer().listen(port, () => {
    console.log(`Guess the Character is running at http://localhost:${port}`);
    const addresses = Object.values(os.networkInterfaces()).flat().filter((a) => a.family === 'IPv4' && !a.internal);
    for (const { address } of addresses) console.log(`Phones on the same Wi-Fi can open http://${address}:${port}`);
  });
}
