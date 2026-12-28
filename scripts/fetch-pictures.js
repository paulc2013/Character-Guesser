// Downloads the pictures ahead of time and lists the characters it could not find one for.
// It goes one at a time and waits when Wikipedia asks, so the first run takes a while.
// Stopping and starting again picks up where it left off.
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { characters } from '../src/catalog.js';
import { Pictures, SlowDown } from '../src/pictures.js';

const folder = process.env.PICTURES_DIR ?? fileURLToPath(new URL('../pictures', import.meta.url));
const missing = [];

for (const [i, { id, name }] of characters.entries()) {
  for (;;) {
    const pictures = new Pictures(folder);
    if (await pictures.cached(id)) break;
    try {
      await wait(1000);
      await pictures.get(id);
      break;
    } catch (error) {
      if (error instanceof SlowDown) {
        console.log(`Waiting ${error.seconds} seconds (${i} of ${characters.length} done).`);
        await wait(error.seconds * 1000 + 1000);
        continue;
      }
      missing.push(`${id} (${name}): ${error.message}`);
      break;
    }
  }
}

console.log(`${characters.length - missing.length} of ${characters.length} pictures ready.`);
if (missing.length) console.log(`Missing:\n${missing.join('\n')}`);
