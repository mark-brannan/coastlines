import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const records = require('../catalogue.json');

// One row per upstream source: where its files live, and the one licence they carry.
// A new source arrives with its own row; an unknown host fails.
const SOURCES = [
  {
    name: 'Natural Earth',
    prefix: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/',
    licence: 'public domain',
  },
  {
    name: 'GSHHG',
    prefix: 'https://github.com/mark-brannan/coastlines/releases/download/data-gshhg-',
    licence: 'LGPL-3.0-or-later',
  },
];

const sourceOf = (url) => SOURCES.find((s) => url.startsWith(s.prefix));

// Returns the problems with one record, empty when its upstreams agree with its licence.
const problems = (r) => {
  const out = [];
  const seen = new Set();
  for (const url of r.provenance.upstream) {
    const source = sourceOf(url);
    if (!source) {
      out.push(`${r.id}: unknown upstream ${url}`);
      continue;
    }
    seen.add(source.name);
    if (source.licence !== r.provenance.licence)
      out.push(`${r.id}: ${source.name} is ${source.licence}, record says ${r.provenance.licence}`);
  }
  if (seen.size > 1) out.push(`${r.id}: mixes sources ${[...seen].sort().join(' and ')}`);
  return out;
};

test('every catalogue record draws on one source whose licence it carries', () => {
  assert.ok(records.length > 0);
  for (const r of records) assert.deepEqual(problems(r), []);
});

test('several files from one source are fine', () => {
  const multi = records.filter((r) => r.provenance.upstream.length > 1);
  assert.ok(multi.length > 0, 'the catalogue has a record joining several files');
  for (const r of multi) assert.deepEqual(problems(r), []);
});

test('a record mixing Natural Earth and GSHHG fails', () => {
  const ne = records.find((r) => sourceOf(r.provenance.upstream[0])?.name === 'Natural Earth');
  const gshhg = records.find((r) => sourceOf(r.provenance.upstream[0])?.name === 'GSHHG');
  const mixed = {
    id: 'fixture-mixed',
    provenance: {
      upstream: [ne.provenance.upstream[0], gshhg.provenance.upstream[0]],
      licence: ne.provenance.licence,
    },
  };
  const found = problems(mixed);
  assert.ok(
    found.some((p) => /mixes sources GSHHG and Natural Earth/.test(p)),
    found.join('\n'),
  );
  assert.ok(
    found.some((p) => /GSHHG is LGPL-3.0-or-later/.test(p)),
    found.join('\n'),
  );
});

test('a licence that does not match its host fails, and an unknown host fails', () => {
  const upstream = records[0].provenance.upstream.slice(0, 1);
  assert.equal(problems({ id: 'x', provenance: { upstream, licence: 'MIT' } }).length, 1);
  const unknown = {
    id: 'y',
    provenance: { upstream: ['https://example.com/a.shp'], licence: 'MIT' },
  };
  assert.match(problems(unknown)[0], /unknown upstream/);
});
