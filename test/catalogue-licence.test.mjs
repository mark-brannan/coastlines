import { test } from 'node:test';
import assert from 'node:assert/strict';
import { band, catalogue, drift } from '../lib/bands.js';

// The licence rules live in drift(): each record draws on one source, and carries that source's
// licence. These tests change a record, ask drift(), and put the record back.

/** Drift after `change` is made to a record, the change undone afterwards. */
function driftWith(id, field, change) {
  const record = band(id);
  const was = structuredClone(record[field]);
  change(record);
  try {
    return drift().join('\n');
  } finally {
    record[field] = was;
  }
}

test('every catalogue record draws on one source whose licence it carries', () => {
  assert.ok(catalogue.length > 0);
  assert.deepEqual(drift(), []);
});

test('several files from one source are fine', () => {
  const multi = catalogue.filter((r) => r.provenance.upstream.length > 1);
  assert.ok(multi.length > 0, 'the catalogue has a record joining several files');
  assert.deepEqual(drift(), []);
});

test('a record mixing Natural Earth and GSHHG fails', () => {
  const found = driftWith('gshhg-h-land', 'inputs', (r) => r.inputs.push('ne-land-10m'));
  assert.match(found, /gshhg-h-land: built from 2 sources/);
});

test('a licence that does not match its source fails', () => {
  assert.match(
    driftWith('ne-10m-land', 'provenance', (r) => (r.provenance.licence = 'MIT')),
    /ne-10m-land: licence MIT is not ne's public domain/,
  );
});

test('an unknown upstream host fails', () => {
  const found = driftWith('ne-10m-land', 'provenance', (r) => {
    r.provenance.upstream = ['https://example.com/a.shp'];
  });
  assert.match(found, /ne-10m-land: upstream differs from its inputs/);
});
