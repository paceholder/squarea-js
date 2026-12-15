import test from 'node:test';
import assert from 'node:assert/strict';
import { plural, pick, lang } from '../src/i18n.js';

test('English is the default language', () => {
  assert.equal(lang, 'en');
  assert.equal(pick({ en: 'a', ru: 'б' }), 'a');
  assert.equal(pick({ en: 'a' }), 'a');
});

test('two-form plurals: 1 move, 2 moves', () => {
  assert.equal(plural(1, ['move', 'moves']), 'move');
  assert.equal(plural(0, ['move', 'moves']), 'moves');
  assert.equal(plural(5, ['move', 'moves']), 'moves');
});

test('three-form plurals follow the Russian rule', () => {
  const f = ['ход', 'хода', 'ходов'];
  const got = [1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 100, 111].map((n) => plural(n, f));
  assert.deepEqual(got, ['ход', 'хода', 'хода', 'ходов', 'ходов', 'ходов', 'ходов', 'ход', 'хода', 'ходов', 'ходов', 'ходов']);
});

test('German is picked from localStorage; decimals use a comma; plurals follow the English rule', async () => {
  globalThis.localStorage = { getItem: () => 'de', setItem() {} };
  const de = await import('../src/i18n.js?de'); // a fresh copy of the module, which reads the language when it loads
  delete globalThis.localStorage;
  assert.equal(de.lang, 'de');
  assert.equal(de.pick({ en: 'a', ru: 'б', de: 'c' }), 'c');
  assert.equal(de.pick({ en: 'a', ru: 'б' }), 'a', 'a missing language falls back to English');
  assert.equal(de.decimal(2.4), '2,4');
  assert.equal(de.plural(2, ['Zug', 'Züge']), 'Züge');
});

test('an unknown stored language falls back to English', async () => {
  globalThis.localStorage = { getItem: () => 'fr', setItem() {} };
  const m = await import('../src/i18n.js?fr');
  delete globalThis.localStorage;
  assert.equal(m.lang, 'en');
  assert.equal(m.decimal(2.4), '2.4');
});
