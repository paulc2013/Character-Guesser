// Downloads pictures into public/pictures, so they are published with the game, and lists the
// characters it could not find one for. It goes one at a time and waits when Wikipedia asks,
// so the first run takes a while. Stopping and starting again picks up where it left off.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { characters } from '../src/catalog.js';
import { SlowDown, downloadPicture, extensionFor } from '../src/pictures.js';

const folder = fileURLToPath(new URL('../public/pictures/', import.meta.url));
await mkdir(folder, { recursive: true });
const ready = new Set((await readdir(folder)).map((file) => file.replace(/\.\w+$/, '')));
const missing = [];

for (const [i, character] of characters.entries()) {
  const { id, name } = character;
  while (!ready.has(id)) {
    await wait(1000);
    try {
      const { type, bytes } = await downloadPicture(character);
      await writeFile(`${folder}${id}.${extensionFor(type)}`, bytes);
      ready.add(id);
    } catch (error) {
      if (!(error instanceof SlowDown)) {
        missing.push(`${id} (${name}): ${error.message}`);
        break;
      }
      console.log(`Waiting ${error.seconds} seconds (${i} of ${characters.length} done).`);
      await wait(error.seconds * 1000);
    }
  }
}

console.log(`${characters.length - missing.length} of ${characters.length} pictures ready.`);
if (missing.length) console.log(`Missing:\n${missing.join('\n')}`);
