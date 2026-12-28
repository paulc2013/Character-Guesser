// Finds and downloads character pictures from Wikipedia.
import { titleById } from './catalog.js';
import pictureList from './picture-list.json' with { type: 'json' };

const HEADERS = { 'User-Agent': 'guess-the-character-game/0.1' };
const TIMEOUT = 10_000;
const MAX_BYTES = 1_900_000; // the most Cloudflare can store in one piece
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
export const EXTENSIONS = Object.values(TYPES);

// Works out the type from the bytes, because wikis often send WebP under a .png name.
function typeOf(bytes) {
  const text = (from, to) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (text(1, 4) === 'PNG') return 'image/png';
  if (text(0, 3) === 'GIF') return 'image/gif';
  if (text(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export class SlowDown extends Error {
  constructor(seconds) {
    super('Wikipedia asked us to slow down');
    this.seconds = seconds;
  }
}

async function get(url) {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT) });
  if (res.status === 429) throw new SlowDown(Number(res.headers.get('retry-after')) || 60);
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return res;
}

// The articles a character might have, the most specific first: "Iago (Aladdin)" before "Iago".
export function articleNames({ name, alias, titleIds }) {
  const names = [...new Set([name, name.replace(/^The /, ''), alias].filter(Boolean))];
  const { in: hints } = titleById.get(titleIds[0]);
  return [...new Set([...names.flatMap((n) => hints.map((hint) => `${n} (${hint})`)), ...names])].slice(0, 50);
}

const PERSON = /character|hero|villain|protagonist|antagonist|monster|giant|dragon|robot|ogre|elf|mascot|species|figure/i;
const WORK = /film|novel|book|series|franchise|game|show|album|soundtrack|episode|company/i;

// Chooses the article that is about this character, not a namesake, a film or a list.
export function chooseArticle(character, { normalized = [], redirects = [], pages = [] }) {
  const { about } = titleById.get(character.titleIds[0]);
  const links = new Map([...normalized, ...redirects].map((link) => [link.from, link]));
  const articles = new Map(pages.map((page) => [page.title, page]));
  for (const name of articleNames(character)) {
    let title = name;
    let section = false; // a link into part of an article means the character has none of their own
    for (let hops = 0; links.has(title) && hops < 5; hops++) {
      section ||= Boolean(links.get(title).tofragment);
      title = links.get(title).to;
    }
    const page = articles.get(title);
    if (!page?.thumbnail || section || page.pageprops || /^list of|characters/i.test(title)) continue;
    const text = page.description ?? '';
    if (/legend|myth|folk/i.test(text)) continue; // the original Mulan or Hercules, not the one in the film
    const isWork = WORK.test(text) && !PERSON.test(text);
    const isGeneric = /^fictional character$/i.test(text);
    if (!isWork && (about.test(`${title} ${text}`) || isGeneric)) return page;
  }
  return null;
}

// Looks up to 50 article names in one request.
export async function lookUp(names) {
  const query = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', redirects: '1',
    prop: 'pageimages|description|pageprops', ppprop: 'disambiguation',
    piprop: 'thumbnail', pithumbsize: '800', pilicense: 'any', pilimit: '50',
    titles: names.join('|'),
  });
  return (await (await get(`https://en.wikipedia.org/w/api.php?${query}`)).json()).query ?? {};
}

// Returns { type, bytes }, or throws if there is no picture to be had.
export async function downloadPicture(character) {
  let url = pictureList[character.id];
  // Characters too new to be in the list are looked up on the spot.
  if (url === undefined) url = chooseArticle(character, await lookUp(articleNames(character)))?.thumbnail.source;
  if (!url) throw new Error('there is none on Wikipedia');
  const bytes = new Uint8Array(await (await get(url)).arrayBuffer());
  const type = typeOf(bytes);
  if (!type || bytes.length > MAX_BYTES) throw new Error('the picture was not usable');
  return { type, bytes };
}
