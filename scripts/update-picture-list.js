// Brings src/picture-list.json up to date: where each character's picture is, or null if there is
// none. Only looks up characters that aren't in the list yet, and saves as it goes, so it can be
// stopped and started. It waits whenever Wikipedia asks, so a long list takes a while.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { characters } from '../src/catalog.js';
import { SlowDown, articleNames, chooseArticle, lookUp } from '../src/pictures.js';

const FILE = new URL('../src/picture-list.json', import.meta.url);
const OWN = new URL('../public/pictures/', import.meta.url);
const list = JSON.parse(readFileSync(FILE));

const save = () => {
  const inOrder = characters.filter(({ id }) => list[id] !== undefined).map(({ id }) => [id, list[id]]);
  writeFileSync(FILE, `${JSON.stringify(Object.fromEntries(inOrder), null, 2)}\n`);
};

// Pictures added by hand win.
for (const file of existsSync(OWN) ? readdirSync(OWN) : []) list[file.replace(/\.\w+$/, '')] = `/pictures/${file}`;

const queue = characters.filter(({ id }) => list[id] === undefined);
while (queue.length) {
  // Fill one request with as many characters as fit.
  const batch = [];
  const names = new Set();
  while (queue.length && new Set([...names, ...articleNames(queue[0])]).size <= 50) {
    for (const name of articleNames(queue[0])) names.add(name);
    batch.push(queue.shift());
  }
  try {
    const result = await lookUp([...names]);
    for (const character of batch) list[character.id] = chooseArticle(character, result)?.thumbnail.source ?? null;
    save();
    await wait(2000);
  } catch (error) {
    if (!(error instanceof SlowDown)) throw error;
    queue.unshift(...batch);
    console.log(`${queue.length} characters to go. Waiting ${error.seconds} seconds.`);
    await wait((error.seconds + 1) * 1000);
  }
}
save();

const missing = characters.filter(({ id }) => list[id] === null);
console.log(`${characters.length - missing.length} of ${characters.length} characters have a picture.`);
