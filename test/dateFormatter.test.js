// -----------------------------------------------------------------------------
// Date formatters are created once and reused: a new Intl.DateTimeFormat at
// every call keeps native memory, freed too late for a small container.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../src/i18n.js';

const START = Date.parse('2026-10-14T12:05:00.000Z');
const HOUR = 3_600_000;

/** How many formatters `run` creates over 200 calls, one hour apart. */
function created(run) {
  const Original = Intl.DateTimeFormat;
  let count = 0;
  Intl.DateTimeFormat = class extends Original {
    constructor(...args) {
      super(...args);
      count += 1;
    }
  };
  try {
    for (let i = 0; i < 200; i += 1) run(START + i * HOUR);
  } finally {
    Intl.DateTimeFormat = Original;
  }
  return count;
}

test('the time of the next reading', () => {
  const count = created((at) => T.paused(at, 'Europe/Paris'));
  assert.ok(count <= 1, `${count} formatters created`);
});

test('each time zone keeps its own time', () => {
  assert.match(T.paused(START, 'Europe/Paris').en, /14:05/);
  assert.match(T.paused(START, 'Europe/London').en, /13:05/);
});

test('an unknown time zone still throws', () => {
  assert.throws(() => T.paused(START, 'Not/AZone'), RangeError);
  assert.throws(() => T.paused(START, 'Not/AZone'), RangeError);
});
