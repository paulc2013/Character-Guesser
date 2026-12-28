// Downloads every character's picture ahead of time and lists the ones it could not find.
import { fileURLToPath } from 'node:url';
import { characters } from '../src/catalog.js';
import { Pictures } from '../src/pictures.js';

const pictures = new Pictures(process.env.PICTURES_DIR ?? fileURLToPath(new URL('../pictures', import.meta.url)));
const queue = [...characters];
const missing = [];

async function worker() {
  for (let c = queue.shift(); c; c = queue.shift()) {
    try {
      await pictures.get(c.id);
    } catch (error) {
      missing.push(`${c.id} (${c.wiki}): ${error.message}`);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

console.log(`${characters.length - missing.length} of ${characters.length} pictures ready.`);
if (missing.length) console.log(`Missing:\n${missing.sort().join('\n')}`);
