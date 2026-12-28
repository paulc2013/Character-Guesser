// One game room. Rules only: no networking in here.
import { titleLabel } from './catalog.js';
import { assignCharacters, difficulties, sharedTitleCount } from './match.js';
import { MAX_SEEN } from './profile.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;

export const randomInt = (max) => Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * max);

// An error whose message is meant for the player.
export class GameError extends Error {}

const describe = (c) => ({ id: c.id, name: c.name, title: titleLabel(c), picture: `/pictures/${c.id}` });

export class Room {
  constructor(code) {
    this.code = code;
    this.phase = 'lobby'; // lobby, playing, results
    this.settings = { showName: true, showTitle: true, difficulty: 'medium' };
    this.players = []; // in joining order; the first one is the host
    this.turnId = null;
    this.round = 0;
    this.nextId = 1;
  }

  // The token is the player's secret. The id is what other players see.
  join(token, profile) {
    if (!profile.name) throw new GameError('Add your name first.');
    const existing = this.byToken(token);
    if (existing) {
      existing.profile = profile;
      return existing;
    }
    if (this.players.length >= MAX_PLAYERS) throw new GameError(`This game is full (${MAX_PLAYERS} players).`);
    const player = {
      id: `p${this.nextId++}`, token, profile,
      character: null, confident: true, noPicture: false, status: 'waiting', questions: 0,
    };
    this.players.push(player);
    return player;
  }

  byToken(token) {
    return this.players.find((p) => p.token === token);
  }

  require(token) {
    const player = this.byToken(token);
    if (!player) throw new GameError("You're not in this game any more.");
    return player;
  }

  requireHost(token) {
    if (this.require(token) !== this.players[0]) throw new GameError('Only the host can do that.');
  }

  requirePhase(phase) {
    if (this.phase !== phase) throw new GameError('The game has already moved on.');
  }

  setSettings(token, changes) {
    this.requireHost(token);
    for (const key of ['showName', 'showTitle']) {
      if (typeof changes[key] === 'boolean') this.settings[key] = changes[key];
    }
    if (difficulties.includes(changes.difficulty)) this.settings.difficulty = changes.difficulty;
  }

  start(token, random) {
    this.requireHost(token);
    if (this.phase === 'playing') throw new GameError('The game has already started.');
    if (this.players.length < MIN_PLAYERS) throw new GameError(`You need at least ${MIN_PLAYERS} players.`);
    const picks = assignCharacters(this.players.map((p) => p.profile), {
      difficulty: this.settings.difficulty,
      random,
    });
    const dealt = picks.map((p) => p.character.id);
    this.players.forEach((player, i) => {
      Object.assign(player, picks[i], { noPicture: false, status: 'guessing', questions: 0 });
      player.profile.seen = [...player.profile.seen.filter((id) => !dealt.includes(id)), ...dealt].slice(-MAX_SEEN);
    });
    this.round += 1;
    this.phase = 'playing';
    this.turnId = this.players[randomInt(this.players.length)].id;
  }

  // Moves to the next player after `from` who is still guessing. Ends the round when there are none.
  advance(from = this.players.findIndex((p) => p.id === this.turnId)) {
    const count = this.players.length;
    for (let step = 1; step <= count; step++) {
      const next = this.players[(from + step) % count];
      if (next.status === 'guessing') {
        this.turnId = next.id;
        return;
      }
    }
    this.finish();
  }

  finish() {
    this.turnId = null;
    this.phase = 'results';
  }

  // Anyone can end a turn, because the asker may be holding their phone to their head.
  // The caller says whose turn it saw, so two people tapping at once only counts once.
  endTurn(token, turnId) {
    this.require(token);
    this.requirePhase('playing');
    if (turnId !== this.turnId) return;
    this.players.find((p) => p.id === turnId).questions += 1;
    this.advance();
  }

  // Someone else confirms that a player guessed right. Players can only give up for themselves.
  resolve(token, playerId, status) {
    const actor = this.require(token);
    this.requirePhase('playing');
    const player = this.players.find((p) => p.id === playerId);
    if (player?.status !== 'guessing') return;
    if (status === 'guessed' && player === actor) throw new GameError('Ask someone else to confirm your guess.');
    if (status === 'gave-up' && player !== actor) throw new GameError('Only they can give up.');
    player.status = status;
    if (player.id === this.turnId) {
      if (status === 'guessed') player.questions += 1;
      this.advance();
    }
  }

  endRound(token) {
    this.requireHost(token);
    this.requirePhase('playing');
    for (const p of this.players) if (p.status === 'guessing') p.status = 'gave-up';
    this.finish();
  }

  backToLobby(token) {
    this.requireHost(token);
    this.requirePhase('results');
    this.phase = 'lobby';
    for (const p of this.players) Object.assign(p, { character: null, status: 'waiting', questions: 0 });
  }

  // Players can leave. The host can also remove someone who has gone.
  leave(token, playerId) {
    const actor = this.require(token);
    const index = playerId ? this.players.findIndex((p) => p.id === playerId) : this.players.indexOf(actor);
    if (index < 0) return;
    if (this.players[index] !== actor) this.requireHost(token);
    const [gone] = this.players.splice(index, 1);
    if (this.phase !== 'playing' || !this.players.length) return;
    if (gone.id === this.turnId) this.advance(index - 1 + this.players.length);
    else if (!this.players.some((p) => p.status === 'guessing')) this.finish();
  }

  // The player's own character, for the screen they hold to their forehead.
  mine(token) {
    const player = this.require(token);
    if (this.phase !== 'playing' || !player.character) throw new GameError('There is no character to show.');
    return this.label(player);
  }

  // Follows the group's settings, except that the name always shows when there is no picture.
  label({ character: dealt, noPicture }) {
    const character = describe(dealt);
    return {
      picture: noPicture ? null : character.picture,
      name: this.settings.showName || noPicture ? character.name : null,
      title: this.settings.showTitle ? character.title : null,
    };
  }

  // What one player may see. Their own character is left out until they have finished guessing.
  // `online` holds the tokens of the players who are connected.
  viewFor(token, online = new Set()) {
    const me = this.require(token);
    const shown = (p) => {
      if (!p.character || (p === me && p.status === 'guessing')) return null;
      const finished = this.phase === 'results' || p.status !== 'guessing';
      return finished ? describe(p.character) : this.label(p);
    };
    return {
      code: this.code,
      phase: this.phase,
      round: this.round,
      settings: this.settings,
      you: me.id,
      hostId: this.players[0].id,
      turnId: this.turnId,
      sharedTitles: sharedTitleCount(this.players.map((p) => p.profile)),
      bestGuess: this.players.some((p) => p.character && !p.confident),
      // Sent once the answers are out, so the browser can remember them for next time.
      seen: this.phase === 'results' ? me.profile.seen : null,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.profile.name,
        online: online.has(p.token),
        status: p.status,
        questions: p.questions,
        character: shown(p),
      })),
    };
  }
}
