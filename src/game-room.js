// Runs one game on Cloudflare: saves the room, and tells every phone when something changes.
// The rules themselves are in room.js.
import { DurableObject } from 'cloudflare:workers';
import { findPicture } from './picture-store.js';
import { cleanProfile } from './profile.js';
import { GameError, Room } from './room.js';

const LIFETIME = 6 * 60 * 60_000; // forget a game this long after anyone last did something
const GONE = 4001; // tells a phone not to reconnect

const ACTIONS = {
  join: (room, token, body) => room.join(token, cleanProfile(body.profile)),
  settings: (room, token, body) => room.setSettings(token, body),
  start: (room, token) => room.start(token),
  'end-turn': (room, token, body) => room.endTurn(token, body.turnId),
  guessed: (room, token, body) => room.resolve(token, body.playerId, 'guessed'),
  'give-up': (room, token) => room.resolve(token, room.require(token).id, 'gave-up'),
  'end-round': (room, token) => room.endRound(token),
  lobby: (room, token) => room.backToLobby(token),
  leave: (room, token, body) => room.leave(token, body.playerId),
};

function checkToken(token) {
  if (!/^[\w-]{16,64}$/.test(token ?? '')) throw new GameError('Something is wrong with this browser. Reload the page.');
  return token;
}

// Error types are lost between Cloudflare objects, so messages meant for players travel as data.
async function forPlayer(run) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof GameError) return { error: error.message };
    throw error;
  }
}

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Answered by Cloudflare itself, so a quiet game costs nothing while phones stay connected.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get('room');
      this.room = saved ? Object.assign(new Room(saved.code), saved) : null;
    });
  }

  open() {
    if (!this.room) throw new GameError("There's no game with that code.");
    return this.room;
  }

  async save() {
    await this.ctx.storage.put('room', { ...this.room });
    await this.ctx.storage.setAlarm(Date.now() + LIFETIME);
  }

  // ---- Called by worker.js. Each returns { view } or { error }.

  create(code, body) {
    return forPlayer(async () => {
      if (this.room) return { taken: true };
      const token = checkToken(body.token);
      const room = new Room(code);
      room.join(token, cleanProfile(body.profile));
      this.room = room;
      await this.save();
      return { view: this.viewFor(token) };
    });
  }

  look(what, body) {
    return forPlayer(() => {
      const token = checkToken(body.token);
      if (what === 'mine') return { view: this.open().mine(token) };
      return { view: this.viewFor(token) };
    });
  }

  act(action, body) {
    return forPlayer(async () => {
      const room = this.open();
      const token = checkToken(body.token);
      if (!Object.hasOwn(ACTIONS, action)) throw new GameError('Reload the page and try again.');
      ACTIONS[action](room, token, body);
      if (!room.players.length) {
        await this.close();
        return { view: {} };
      }
      await this.save();
      this.broadcast();
      if (action === 'start') this.ctx.waitUntil(this.warmPictures());
      return { view: room.byToken(token) ? this.viewFor(token) : {} };
    });
  }

  // ---- Live updates

  fetch(request) {
    const token = new URL(request.url).searchParams.get('token');
    if (request.headers.get('Upgrade') !== 'websocket') return new Response(null, { status: 426 });
    const { 0: phone, 1: socket } = new WebSocketPair();
    if (!this.room?.byToken(token)) {
      // A refused connection looks the same as a dropped one to a browser, so accept and say why.
      socket.accept();
      socket.close(GONE, 'gone');
    } else {
      this.ctx.acceptWebSocket(socket, [token]);
      this.broadcast();
    }
    return new Response(null, { status: 101, webSocket: phone });
  }

  webSocketClose(socket) {
    this.broadcast(socket);
  }

  webSocketError(socket) {
    this.broadcast(socket);
  }

  // `closing` is a connection that is ending but may still be listed.
  sockets(closing) {
    return this.ctx.getWebSockets().filter((s) => s !== closing && s.readyState === WebSocket.OPEN);
  }

  viewFor(token, closing) {
    const online = new Set(this.sockets(closing).map((s) => this.ctx.getTags(s)[0]));
    return this.open().viewFor(token, online);
  }

  broadcast(closing) {
    if (!this.room) return;
    for (const socket of this.sockets(closing)) {
      const [token] = this.ctx.getTags(socket);
      if (this.room.byToken(token)) socket.send(JSON.stringify(this.viewFor(token, closing)));
      else socket.close(GONE, 'gone');
    }
  }

  // Fetches the round's pictures while everyone gets ready, and notes any that can't be found.
  async warmPictures() {
    const { round } = this.room;
    const missing = await Promise.all(this.room.players.map(async ({ id, character }) => {
      if (!character) return null;
      const picture = await findPicture(character.id, this.env, this.ctx);
      await picture?.body?.cancel();
      return picture ? null : id;
    }));
    if (this.room?.round !== round || !missing.some(Boolean)) return;
    for (const player of this.room.players) if (missing.includes(player.id)) player.noPicture = true;
    await this.save();
    this.broadcast();
  }

  // ---- Ending

  async close() {
    this.room = null;
    for (const socket of this.ctx.getWebSockets()) socket.close(GONE, 'gone');
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  async alarm() {
    await this.close();
  }
}
