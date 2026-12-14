import test from 'node:test';
import assert from 'node:assert/strict';
import { help as duel } from '../src/duel/help.js';
import { help as racing } from '../src/racing/help.js';
import { help as area } from '../src/area/help.js';

for (const [name, help] of [['duel', duel], ['racing', racing], ['area', area]]) {
  test(`${name}: help has a title and a body with rules and controls`, () => {
    assert.ok(help.title.length > 0);
    assert.ok(help.html.length > 200);
    assert.match(help.html, /<h3>/, 'has a controls section');
  });

  test(`${name}: help is English only`, () => {
    assert.doesNotMatch(help.html + help.title, /[\u0400-\u04FF]/, 'no Cyrillic text');
  });
}
