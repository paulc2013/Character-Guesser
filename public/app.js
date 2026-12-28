import { qrcode } from '/vendor/qrcode.js';

const app = document.getElementById('app');
const MIN_PLAYERS = 2;
const COUNTDOWN = 5;

// ---------------------------------------------------------------- Helpers

// h('button.main', { onclick }, 'Text') makes an element. Text is always set as text, never as HTML.
function h(tag, ...args) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name);
  if (classes.length) el.className = classes.join(' ');
  if (args[0]?.constructor === Object) {
    for (const [key, value] of Object.entries(args.shift())) {
      if (key in el) el[key] = value;
      else el.setAttribute(key, value);
    }
  }
  el.append(...args.flat(Infinity).filter((a) => a != null && a !== false));
  return el;
}

const show = (...children) => {
  app.replaceChildren(...children.flat().filter(Boolean));
};

let toastTimer;
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
}

// Private browsing can refuse storage. The game still works, it just won't remember.
const store = {
  get(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* not remembered */ }
  },
};

async function api(path, body) {
  let res;
  try {
    res = await fetch(`/api/${path}`, body && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the game. Check your connection.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Try again.');
  return data;
}

// Wraps a button's action: ignores double taps and shows what went wrong.
const action = (run) => async (event) => {
  const button = event?.currentTarget;
  if (button) button.disabled = true;
  try {
    await run();
  } catch (error) {
    toast(error.message);
  } finally {
    if (button) button.disabled = false;
  }
};

// For steps that are annoying to undo: the first tap asks, the second one does it.
function confirmTap(tag, label, question, run) {
  let armed = false;
  const button = h(tag, { type: 'button' }, label);
  const go = action(run);
  button.onclick = (event) => {
    if (armed) return go(event);
    armed = true;
    button.textContent = question;
    setTimeout(() => {
      armed = false;
      button.textContent = label;
    }, 3000);
  };
  return button;
}

// ---------------------------------------------------------------- Player

const token = store.get('token') ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
store.set('token', token);

let profile = null;
let titles = [];

async function saveProfile(next) {
  profile = await api('profile', next);
  store.set('profile', profile);
}

// ---------------------------------------------------------------- Home

const invitedTo = () => new URLSearchParams(location.search).get('game')?.toUpperCase() ?? null;
const setGameInUrl = (code) => history.replaceState(null, '', code ? `/?game=${code}` : '/');

function homeScreen() {
  const code = invitedTo();
  const input = h('input.code-input', {
    id: 'code', maxLength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, value: code ?? '',
  });
  const join = action(() => joinGame(input.value.trim()));
  const ready = profile?.name;

  show(
    h('div.note.hero', h('h1', 'Guess the Character'), h('p', 'Everyone can see who you are except you.')),
    ready
      ? [
        h('form.stack', { onsubmit: (e) => { e.preventDefault(); join(); } },
          h('label.field', { htmlFor: 'code' }, 'Game code', input),
          h('button.button.main', 'Join game')),
        !code && h('button.button', { type: 'button', onclick: action(createGame) }, 'Start a new game'),
        h('div.row.push',
          h('span.grow', `Playing as ${profile.name}`),
          h('button.link', { type: 'button', onclick: () => profileScreen() }, 'Edit profile')),
      ]
      : [
        h('p', code
          ? `You're joining game ${code}. First, tell us what you watch, read and play, so you get characters you know.`
          : 'Tell us what you watch, read and play, so you get characters you know.'),
        h('button.button.main', { type: 'button', onclick: () => profileScreen() }, 'Set up my profile'),
      ],
  );
}

async function createGame() {
  enterGame(await api('rooms', { token, profile }));
}

async function joinGame(code) {
  if (!/^[a-z]{4}$/i.test(code)) throw new Error('Game codes are 4 letters.');
  enterGame(await api(`rooms/${code}/join`, { token, profile }));
}

// ---------------------------------------------------------------- Profile

const LEVELS = ["Don't know it", 'Seen some', 'Know it well'];

function profileScreen() {
  const levels = { ...profile?.titles };
  const name = h('input', { id: 'name', maxLength: 20, autocomplete: 'nickname', value: profile?.name ?? '' });
  const groups = groupTitles();

  const tile = (title) => {
    const state = h('small');
    const button = h('button.title', { type: 'button' }, title.name, state);
    const paint = () => {
      const level = levels[title.id] ?? 0;
      button.dataset.level = level;
      state.textContent = LEVELS[level];
    };
    button.onclick = () => {
      levels[title.id] = ((levels[title.id] ?? 0) + 1) % 3;
      paint();
    };
    paint();
    return button;
  };

  const save = action(async () => {
    if (!name.value.trim()) {
      name.focus();
      throw new Error('Add your name first.');
    }
    if (!Object.values(levels).some(Boolean)) throw new Error('Pick at least one title you know.');
    await saveProfile({ name: name.value, titles: levels, seen: profile?.seen ?? [] });
    const code = invitedTo();
    homeScreen();
    if (code) await joinGame(code);
  });

  show(
    h('h1', 'Your profile'),
    h('label.field', { htmlFor: 'name' }, 'Your name', name),
    h('p', 'Tap a title once if you’ve seen some of it, or twice if you know it well. Skip the ones you don’t know.'),
    [...groups].map(([group, list]) => h('section.stack', h('h2', group), h('div.titles', list.map(tile)))),
    h('div.save-bar', h('button.button.main', { type: 'button', onclick: save }, 'Save')),
  );
  scrollTo(0, 0);
}

function groupTitles() {
  const groups = new Map();
  for (const t of titles) groups.set(t.group, [...(groups.get(t.group) ?? []), t]);
  return groups;
}

// ---------------------------------------------------------------- Game connection

let game = null;
let line = null; // the live connection to the game

const act = (name, body = {}) => api(`rooms/${game.code}/${name}`, { token, ...body }).then(update);

function enterGame(view) {
  setGameInUrl(view.code);
  game = null;
  update(view);
  connect(view.code);
}

const GONE = 4001;
const PING_EVERY = 25_000;

// Keeps a connection open for updates, and opens a new one when a phone sleeps or loses signal.
function connect(code) {
  line?.stop();
  const socket = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/rooms/${code}/live?token=${token}`);
  let answered = true;
  let retry = null;
  const reconnect = () => {
    current.stop();
    retry = setTimeout(() => connect(code), 1500);
  };
  const ping = setInterval(() => {
    if (!answered) return reconnect(); // the phone thinks it's connected, but nothing comes back
    answered = false;
    if (socket.readyState === WebSocket.OPEN) socket.send('ping');
  }, PING_EVERY);
  const current = {
    stop() {
      clearInterval(ping);
      clearTimeout(retry);
      socket.onmessage = socket.onclose = null;
      socket.close();
    },
  };
  line = current;
  socket.onmessage = ({ data }) => {
    answered = true;
    if (data !== 'pong') update(JSON.parse(data));
  };
  socket.onclose = ({ code: reason }) => {
    if (reason === GONE) leaveGame("You're no longer in that game.");
    else reconnect();
  };
}

async function refresh() {
  if (!game) return;
  try {
    update(await api(`rooms/${game.code}?token=${token}`));
  } catch { /* the next update will catch up */ }
}

function leaveGame(message) {
  line?.stop();
  line = null;
  closeForehead();
  game = null;
  setGameInUrl(null);
  homeScreen();
  if (message) toast(message);
}

let lastView = '';
function update(view) {
  if (!view.code) return;
  const text = JSON.stringify(view);
  if (game && text === lastView) return;
  lastView = text;
  const before = game;
  game = view;
  if (view.phase !== 'playing' || (before && before.round !== view.round) || me().status !== 'guessing') closeForehead();
  if (view.seen && view.seen.join() !== profile.seen.join()) saveProfile({ ...profile, seen: view.seen }).catch(() => {});
  ({ lobby: lobbyScreen, playing: playScreen, results: resultsScreen })[view.phase]();
  if (before?.phase !== view.phase) scrollTo(0, 0);
}

const me = () => game.players.find((p) => p.id === game.you);
const isHost = () => game.hostId === game.you;
const hostName = () => game.players.find((p) => p.id === game.hostId).name;

const leaveButton = () => confirmTap('button.link', 'Leave game', 'Tap again to leave', async () => {
  await api(`rooms/${game.code}/leave`, { token });
  leaveGame();
});

// ---------------------------------------------------------------- Lobby

function qr(text) {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  let path = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (code.isDark(y, x)) path += `M${x + 2} ${y + 2}h1v1h-1z`;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size + 4} ${size + 4}`);
  svg.setAttribute('class', 'qr');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR code to join this game');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.append(document.createElementNS(ns, 'path'));
  svg.firstChild.setAttribute('d', path);
  return svg;
}

async function shareLink(link) {
  if (navigator.share) {
    await navigator.share({ title: 'Guess the Character', url: link }).catch(() => {});
  } else if (navigator.clipboard) {
    await navigator.clipboard.writeText(link);
    toast('Link copied');
  } else {
    toast(link);
  }
}

function matchLine() {
  const { players, sharedTitles } = game;
  if (players.length < 2) return 'Your friends’ profiles decide which characters come up.';
  if (sharedTitles === 0) return 'You have no titles in common yet, so we’ll pick very famous characters.';
  return `You all know ${sharedTitles} ${sharedTitles === 1 ? 'title' : 'titles'} in common. Characters will come from there.`;
}

function settingsPanel() {
  const host = isHost();
  const toggle = (key, label) =>
    h('label.switch', label, h('input', {
      type: 'checkbox', role: 'switch', checked: game.settings[key], disabled: !host,
      onchange: action(() => act('settings', { [key]: !game.settings[key] })),
    }));
  return h('section.panel',
    h('h2', 'Shown with the picture'),
    h('div', toggle('showName', 'Character’s name'), toggle('showTitle', 'What they’re from')),
    h('h2', 'Difficulty'),
    h('div.choices', ['easy', 'medium', 'hard'].map((d) =>
      h('button', {
        type: 'button', 'aria-pressed': game.settings.difficulty === d, disabled: !host,
        onclick: action(() => act('settings', { difficulty: d })),
      }, d[0].toUpperCase() + d.slice(1)))),
    !host && h('p.tag', `${hostName()} chooses these.`));
}

function lobbyScreen() {
  const link = `${location.origin}/?game=${game.code}`;
  const missing = MIN_PLAYERS - game.players.length;
  show(
    h('section.note.invite',
      h('div', h('p', 'Game code'), h('p.code', game.code)),
      qr(link),
      h('button.small', { type: 'button', onclick: action(() => shareLink(link)) }, 'Share link')),
    h('section.panel',
      h('h2', `Players (${game.players.length} of 8)`),
      h('ul.people', game.players.map((p) =>
        h('li.row',
          h(p.online ? 'span.grow' : 'span.grow.away', p.name),
          p.id === game.hostId ? h('span.tag', 'Host') : !p.online && h('span.tag', 'Away'),
          isHost() && p.id !== game.you &&
            confirmTap('button.link', 'Remove', 'Sure?', () => act('leave', { playerId: p.id }))))),
      h('p.tag', matchLine())),
    settingsPanel(),
    h('div.stack.push',
      isHost()
        ? h('button.button.main', { type: 'button', disabled: missing > 0, onclick: action(() => act('start')) },
          missing > 0 ? `Waiting for ${missing} more` : 'Start game')
        : h('p', `Waiting for ${hostName()} to start.`),
      leaveButton()),
  );
}

// ---------------------------------------------------------------- Playing

const questions = (n) => `${n} ${n === 1 ? 'question' : 'questions'}`;

function portrait(character) {
  const box = h('div.portrait');
  const words = () => box.replaceChildren(h('span', character?.name ?? '?'));
  if (character?.picture) {
    box.append(h('img', { src: character.picture, alt: character.name ?? 'Their character', onerror: words }));
  } else {
    words();
  }
  return box;
}

function playerCard(p, ...extra) {
  return h(p.id === game.turnId ? 'article.card.turn' : 'article.card',
    portrait(p.character),
    h('div.about',
      h('strong', p.name),
      p.character?.name && h('span', p.character.name),
      p.character?.title && h('span.tag', p.character.title),
      h('span.tag', p.status === 'guessed' ? `Got it in ${questions(p.questions)}`
        : p.status === 'gave-up' ? 'Gave up' : questions(p.questions))),
    extra);
}

function playScreen() {
  const mine = me();
  const asker = game.players.find((p) => p.id === game.turnId);
  const yourTurn = asker.id === game.you;
  const others = game.players.filter((p) => p.id !== game.you && p.character);

  show(
    h('section.note',
      h('h1', yourTurn ? 'Your turn to ask' : `${asker.name} is asking`),
      h('p', yourTurn
        ? 'Ask one yes or no question about your character, or guess who you are.'
        : 'Answer yes or no. Look at their character below.'),
      h('button.button.dark', {
        type: 'button', onclick: action(() => act('end-turn', { turnId: asker.id })),
      }, 'Next player')),
    mine.status === 'guessing' &&
      h('button.button.main', { type: 'button', onclick: action(openForehead) }, 'Hold up my character'),
    mine.status === 'waiting' && h('p', 'You’ll get a character next round. You can answer questions until then.'),
    mine.character && h('p', `You were ${mine.character.name}.`),
    game.bestGuess && h('p.soft', 'Your group had little in common, so some characters are best guesses.'),
    h('section.stack',
      h('h2', others.length === 1 ? 'Their character' : 'Everyone else'),
      h('div.cards', others.map((p) =>
        playerCard(p, p.status === 'guessing' &&
          confirmTap('button.small', 'Guessed it', 'Sure?', () => act('guessed', { playerId: p.id })))))),
    h('div.row.push',
      mine.status === 'guessing' && confirmTap('button.link', 'Give up', 'Tap again to give up', () => act('give-up')),
      isHost() && confirmTap('button.link', 'End round', 'Tap again to end it', () => act('end-round')),
      leaveButton()),
  );
}

// The screen a player holds to their forehead. The countdown gives them time to lift the phone,
// and any tap hides it again, so they never have to look at it.
let forehead = null;

function closeForehead() {
  if (!forehead) return;
  clearInterval(forehead.timer);
  forehead.lock?.release().catch(() => {});
  forehead.el.remove();
  forehead = null;
}

async function openForehead() {
  const character = await api(`rooms/${game.code}/mine?token=${token}`);
  let image = null;
  if (character.picture) {
    image = h('img', { alt: '', src: character.picture });
    // Give a slow picture a moment, but don't leave everyone waiting for it.
    await Promise.race([image.decode(), new Promise((done) => { setTimeout(done, 8000); })]).catch(() => { image = null; });
  }
  closeForehead();
  const number = h('b', String(COUNTDOWN));
  const el = h('button.forehead.count', { type: 'button', onclick: closeForehead },
    h('span', 'Lift your phone to your forehead, screen facing out'), number, h('span', 'Tap the screen to hide it before you look'));
  document.body.append(el);
  const current = { el, timer: null, lock: null };
  forehead = current;
  // Only offered on https. Elsewhere the phone's own screen timeout applies.
  navigator.wakeLock?.request('screen').then((lock) => {
    if (forehead === current) current.lock = lock;
    else lock.release();
  }).catch(() => {});

  let left = COUNTDOWN;
  current.timer = setInterval(() => {
    left -= 1;
    number.textContent = left;
    if (left > 0) return;
    clearInterval(current.timer);
    const { name, title } = character;
    el.className = image ? 'forehead' : 'forehead words';
    el.replaceChildren(...[
      image,
      (name || title || !image) && h('div.label', name && h('b', name), title && h('span', title), !name && !image && h('b', 'No picture')),
    ].filter(Boolean));
  }, 1000);
}

// ---------------------------------------------------------------- Results

function resultsScreen() {
  const order = { guessed: 0, 'gave-up': 1 };
  const dealt = game.players.filter((p) => p.character)
    .sort((a, b) => order[a.status] - order[b.status] || a.questions - b.questions);
  const best = dealt[0]?.status === 'guessed' ? dealt.filter((p) => p.status === 'guessed' && p.questions === dealt[0].questions) : [];
  show(
    h('section.note',
      h('h1', best.length === 0 ? 'Nobody got it this time'
        : `${new Intl.ListFormat('en').format(best.map((p) => p.name))} got it fastest`),
      best.length > 0 && h('p', `It took ${questions(best[0].questions)}.`)),
    h('div.cards', dealt.map((p) => playerCard(p))),
    h('div.stack.push',
      isHost()
        ? [
          h('button.button.main', {
            type: 'button', disabled: game.players.length < MIN_PLAYERS, onclick: action(() => act('start')),
          }, 'Play again'),
          h('button.button', { type: 'button', onclick: action(() => act('lobby')) }, 'Change settings'),
        ]
        : h('p', `Waiting for ${hostName()} to start another round.`),
      leaveButton()),
  );
}

// ---------------------------------------------------------------- Start

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !game) return;
  refresh();
  connect(game.code);
});

async function start() {
  const [list, fromCookie] = await Promise.all([api('titles'), api('profile')]);
  titles = list;
  profile = fromCookie ?? store.get('profile');
  const code = invitedTo();
  if (code && profile) {
    try {
      return enterGame(await api(`rooms/${code}?token=${token}`)); // back after a reload
    } catch { /* not in it yet, so offer to join */ }
  }
  homeScreen();
}

start().catch((error) => show(
  h('h1', 'The game didn’t load'),
  h('p', error.message),
  h('button.button.main', { type: 'button', onclick: () => location.reload() }, 'Try again'),
));
