// Character pictures. Each one is looked up on the title's fan wiki the first time it is needed,
// then kept in the pictures folder, so later rounds don't depend on the wiki.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { characterById } from './catalog.js';

const HEADERS = { 'User-Agent': 'guess-the-character-game/0.1' };
const TIMEOUT = 10_000;
const MAX_BYTES = 8_000_000;
const RETRY_AFTER = 5 * 60_000;
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

// Works out the type from the bytes, because wikis often send WebP under a .png name.
function typeOf(bytes) {
  const text = (from, to) => bytes.subarray(from, to).toString('latin1');
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (text(1, 4) === 'PNG') return 'image/png';
  if (text(0, 3) === 'GIF') return 'image/gif';
  if (text(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

async function get(url) {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return res;
}

export async function findPictureUrl(character) {
  const query = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', redirects: '1',
    prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '900', titles: character.page,
  });
  const res = await get(`https://${character.wiki}.fandom.com/api.php?${query}`);
  const page = (await res.json()).query?.pages?.[0];
  if (!page || page.missing) throw new Error(`no page called "${character.page}"`);
  if (!page.thumbnail) throw new Error(`no picture on "${page.title}"`);
  return page.thumbnail.source;
}

export class Pictures {
  constructor(folder) {
    this.folder = folder;
    this.pending = new Map();
    this.failed = new Map();
  }

  async cached(id) {
    for (const [type, ext] of Object.entries(TYPES)) {
      try {
        return { type, bytes: await readFile(path.join(this.folder, `${id}.${ext}`)) };
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    return null;
  }

  async download(id) {
    const url = await findPictureUrl(characterById.get(id));
    const bytes = Buffer.from(await (await get(url)).arrayBuffer());
    const type = typeOf(bytes);
    if (!type || bytes.length > MAX_BYTES) throw new Error('the picture was not usable');
    await mkdir(this.folder, { recursive: true });
    const file = path.join(this.folder, `${id}.${TYPES[type]}`);
    await writeFile(`${file}.part`, bytes);
    await rename(`${file}.part`, file);
    return { type, bytes };
  }

  // Returns { type, bytes }, or throws if there is no picture to be had.
  async get(id) {
    const cached = await this.cached(id);
    if (cached) return cached;
    const failure = this.failed.get(id);
    if (failure && Date.now() - failure.at < RETRY_AFTER) throw failure.error;
    if (!this.pending.has(id)) {
      const job = this.download(id)
        .catch((error) => {
          this.failed.set(id, { at: Date.now(), error });
          throw error;
        })
        .finally(() => this.pending.delete(id));
      this.pending.set(id, job);
    }
    return this.pending.get(id);
  }
}
