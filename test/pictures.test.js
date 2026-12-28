import assert from 'node:assert/strict';
import test from 'node:test';
import { characterById } from '../src/catalog.js';
import { chooseArticle } from '../src/pictures.js';

const article = (title, description) => ({ title, description, thumbnail: { source: `https://example.com/${title}` } });
const choose = (id, result) => chooseArticle(characterById.get(id), result)?.title ?? null;

test('the right namesake is chosen', () => {
  assert.equal(choose('dis-iago', { pages: [
    article('Iago', "Fictional character in Shakespeare's Othello"),
    article('Iago (Aladdin)', "Fictional character in Disney's Aladdin franchise"),
  ] }), 'Iago (Aladdin)');
  assert.equal(choose('pix-marlin', { pages: [article('Marlin', 'Family of fish')] }), null);
  assert.equal(choose('mcu-korg', { pages: [article('Korg', 'Japanese musical instrument company')] }), null);
});

test('films, lists and links into part of an article are not used', () => {
  assert.equal(choose('pix-wall-e', { pages: [article('WALL-E', '2008 film by Andrew Stanton for Pixar')] }), null);
  assert.equal(choose('hpm-buckbeak', {
    redirects: [{ from: 'Buckbeak', to: 'Magical creatures', tofragment: 'Buckbeak' }],
    pages: [article('Magical creatures', 'Harry Potter species')],
  }), null);
});

test('renamed articles are followed', () => {
  assert.equal(choose('mcu-iron-man', {
    redirects: [{ from: 'Iron Man (Marvel Cinematic Universe)', to: 'Tony Stark (Marvel Cinematic Universe)' }],
    pages: [article('Tony Stark (Marvel Cinematic Universe)', 'Character in the Marvel Cinematic Universe')],
  }), 'Tony Stark (Marvel Cinematic Universe)');
});
