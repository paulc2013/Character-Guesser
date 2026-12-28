// Gets a character's picture: first from public/pictures, then from Wikipedia.
// Each picture found on Wikipedia is kept, so it is only fetched once.
import { DurableObject } from 'cloudflare:workers';
import { characterById } from './catalog.js';
import { EXTENSIONS, SlowDown, downloadPicture } from './pictures.js';

const RETRY_AFTER = 5 * 60_000;
const PATIENCE = 5; // seconds we'll wait if Wikipedia is busy, while players get ready
const HEADERS = { 'Cache-Control': 'private, max-age=604800' };

export async function findPicture(id, env, ctx) {
  if (!characterById.has(id)) return null;
  for (const extension of EXTENSIONS) {
    const file = await env.ASSETS.fetch(`https://assets.local/pictures/${id}.${extension}`);
    if (file.ok) return new Response(file.body, { headers: { ...HEADERS, 'Content-Type': file.headers.get('Content-Type') } });
    await file.body?.cancel();
  }
  const { Picture } = ctx.exports;
  const picture = await Picture.get(Picture.idFromName(id)).load(id);
  return picture && new Response(picture.bytes, { headers: { ...HEADERS, 'Content-Type': picture.type } });
}

export class Picture extends DurableObject {
  // Returns { type, bytes }, or null if there is no picture to be had.
  async load(id) {
    const saved = await this.ctx.storage.get('picture');
    if (saved) return saved;
    if (Date.now() < (this.retryAt ?? 0)) return null;
    // Several phones can ask at once. They all wait for the same download.
    this.pending ??= this.download(id).finally(() => { this.pending = null; });
    return this.pending;
  }

  async download(id) {
    try {
      const picture = await downloadPicture(characterById.get(id)).catch(async (error) => {
        if (!(error instanceof SlowDown) || error.seconds > PATIENCE) throw error;
        await new Promise((done) => { setTimeout(done, error.seconds * 1000); });
        return downloadPicture(characterById.get(id));
      });
      await this.ctx.storage.put('picture', picture);
      return picture;
    } catch (error) {
      console.warn(`No picture for ${id}: ${error.message}`);
      this.retryAt = Date.now() + (error instanceof SlowDown ? error.seconds * 1000 : RETRY_AFTER);
      return null;
    }
  }
}
