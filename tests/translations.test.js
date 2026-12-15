import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGS } from '../src/i18n.js';
import { translations as duel } from '../src/duel/strings.js';
import { translations as racing } from '../src/racing/strings.js';
import { translations as area } from '../src/area/strings.js';
import { translations as heat } from '../src/heatstrings.js';
import { translations as trainer } from '../src/trainer/strings.js';
import { translations as duelHelp } from '../src/duel/help.js';
import { translations as racingHelp } from '../src/racing/help.js';
import { translations as areaHelp } from '../src/area/help.js';
import { translations as trainerHelp } from '../src/trainer/help.js';

/** Every string leaf with its path, e.g. "rejected.long", in a stable order. */
function leaves(v, path = '') {
  if (typeof v === 'string') return [[path, v]];
  if (Array.isArray(v)) return v.flatMap((x, i) => leaves(x, `${path}[${i}]`));
  return Object.keys(v).sort().flatMap((k) => leaves(v[k], path ? `${path}.${k}` : k));
}
/** The same, but the items of a list share one path ("names[]"): Russian word forms have three items, not two. */
function byPath(v) {
  const m = new Map();
  for (const [k, text] of leaves(v)) {
    const key = k.replace(/\[\d+\]/g, '[]');
    m.set(key, [...(m.get(key) || []), text]);
  }
  return m;
}
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const tags = (html) => {
  const count = {};
  for (const m of html.matchAll(/<(\w+)/g)) count[m[1]] = (count[m[1]] || 0) + 1;
  return count;
};

test('the interface languages are English, Russian and German, and every module has all of them', () => {
  assert.deepEqual(LANGS, ['en', 'ru', 'de']);
  for (const [name, t] of Object.entries({ duel, racing, area, heat, trainer, duelHelp, racingHelp, areaHelp, trainerHelp })) {
    assert.deepEqual(Object.keys(t).sort(), [...LANGS].sort(), name);
  }
});

for (const [name, t] of Object.entries({ duel, racing, area, heat, trainer })) {
  for (const lang of ['ru', 'de']) {
    test(`${name} strings: ${lang} has the same keys and placeholders as English`, () => {
      const en = byPath(t.en), other = byPath(t[lang]);
      assert.deepEqual([...other.keys()], [...en.keys()], 'same keys');
      for (const [k, texts] of other) {
        for (const text of texts) {
          assert.ok(text.trim().length > 0, `${k} is empty`);
          assert.equal(placeholders(text), placeholders(en.get(k)[0]), `${k}: placeholders differ`);
        }
      }
    });
  }
}

for (const [name, t] of Object.entries({ duelHelp, racingHelp, areaHelp, trainerHelp })) {
  for (const lang of ['ru', 'de']) {
    test(`${name}: ${lang} has a title and the same structure as English`, () => {
      assert.ok(t[lang].title.length > 0);
      assert.deepEqual(tags(t[lang].html), tags(t.en.html), 'same tags: sections, list items, key caps');
    });
  }
}

test('German text has no Cyrillic letters', () => {
  const all = [duel, racing, area, heat, trainer].flatMap((t) => leaves(t.de).map(([, v]) => v));
  all.push(...[duelHelp, racingHelp, areaHelp, trainerHelp].map((t) => t.de.html + t.de.title));
  assert.ok(all.every((s) => !/[Ѐ-ӿ]/.test(s)));
});

test('word forms: two for English and German, three for Russian', () => {
  for (const key of ['turnWord', 'crashWord']) {
    assert.equal(racing.en[key].length, 2);
    assert.equal(racing.de[key].length, 2);
    assert.equal(racing.ru[key].length, 3);
  }
});
