// Picks characters that the whole group is likely to know.
import { characters, titleById } from './catalog.js';
import pictureList from './picture-list.json' with { type: 'json' };

// How likely a player is to know a character, by how well they know the title
// (2 = knows it well, 1 = has seen some) and the character's fame (1 to 4).
const KNOWS = {
  2: [1, 0.97, 0.88, 0.65],
  1: [0.95, 0.75, 0.4, 0.15],
};
// For titles a player hasn't picked: a stranger's chance, scaled by the title's popularity.
const STRANGER = [0.75, 0.25, 0.05, 0.01];

// How much each difficulty favours each fame level.
const DIFFICULTY = {
  easy: [1, 0.6, 0.1, 0],
  medium: [0.35, 1, 0.7, 0.15],
  hard: [0.05, 0.4, 1, 1],
};
export const difficulties = Object.keys(DIFFICULTY);

// The picture is half the fun, so characters known to have none come up less often.
const NO_PICTURE = 0.15;

// Below this, somebody in the group probably won't know the character.
export const CONFIDENT = 0.6;

export function familiarity(profile, character) {
  let best = 0;
  for (const id of character.titleIds) {
    const level = profile.titles[id] ?? 0;
    const chance = level
      ? KNOWS[level][character.fame - 1]
      : STRANGER[character.fame - 1] * titleById.get(id).popularity;
    best = Math.max(best, chance);
  }
  return best;
}

// The group is only as good as the player who knows the character least.
export const groupFamiliarity = (profiles, character) =>
  Math.min(...profiles.map((p) => familiarity(p, character)));

function pickWeighted(options, random) {
  const total = options.reduce((sum, o) => sum + o.weight, 0);
  let roll = random() * total;
  for (const option of options) {
    roll -= option.weight;
    if (roll < 0) return option;
  }
  return options.at(-1);
}

// Returns one { character, confident } per profile, all different.
export function assignCharacters(profiles, { difficulty = 'medium', random = Math.random } = {}) {
  const recentlySeen = new Set(profiles.flatMap((p) => p.seen));
  const scored = characters.map((character) => ({
    character,
    known: groupFamiliarity(profiles, character),
    fit: DIFFICULTY[difficulty][character.fame - 1],
    looks: pictureList[character.id] === null ? NO_PICTURE : 1,
    fresh: !recentlySeen.has(character.id),
    // Everyone picked a title this character is in. Otherwise it is only a best guess.
    picked: profiles.every((p) => character.titleIds.some((id) => p.titles[id])),
  }));

  const usedIds = new Set();
  const titleUses = new Map();

  return profiles.map(() => {
    const free = scored.filter((s) => !usedIds.has(s.character.id));
    // Prefer characters from titles everyone picked, that fit the difficulty and are new to
    // the group. Relax that step by step: repeats first, then difficulty, then best guesses.
    const known = free.filter((s) => s.picked && s.known >= CONFIDENT);
    const pools = [
      known.filter((s) => s.fresh && s.fit > 0),
      known.filter((s) => s.fit > 0),
      known,
    ];
    let pool = pools.find((p) => p.length > 0);
    const confident = Boolean(pool);
    if (!pool) {
      // Nothing is shared by everyone, so take the closest matches.
      const candidates = free.some((s) => s.fresh) ? free.filter((s) => s.fresh) : free;
      const cutoff = Math.max(...candidates.map((s) => s.known)) * 0.85;
      pool = candidates.filter((s) => s.known >= cutoff);
    }

    // Titles have very different numbers of characters, so weigh by title size
    // to stop the longest lists from taking over, and spread a round across titles.
    const titleSize = new Map();
    for (const s of pool) {
      const id = s.character.titleIds[0];
      titleSize.set(id, (titleSize.get(id) ?? 0) + 1);
    }
    const { character } = pickWeighted(
      pool.map((s) => {
        const id = s.character.titleIds[0];
        const spread = 0.25 ** (titleUses.get(id) ?? 0);
        const fit = confident ? Math.max(s.fit, 0.01) : 1;
        return { ...s, weight: (s.known ** 2 * fit * spread * s.looks) / Math.sqrt(titleSize.get(id)) };
      }),
      random,
    );
    usedIds.add(character.id);
    const id = character.titleIds[0];
    titleUses.set(id, (titleUses.get(id) ?? 0) + 1);
    return { character, confident };
  });
}

// How many titles every player knows, for the lobby's "how well do we match" line.
// Someone who read the books and someone who saw the movies have that title in common.
export function sharedTitleCount(profiles) {
  if (profiles.length === 0) return 0;
  const [first, ...rest] = profiles.map(
    (p) => new Set([...titleById.values()].filter((t) => p.titles[t.id]).map((t) => t.name)),
  );
  return [...first].filter((name) => rest.every((names) => names.has(name))).length;
}
