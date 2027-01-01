// The `geojson` resource type as docs/geojson-resource-type.md defines it, read by a second plugin
// that has none of coastlines' code: test/fixtures/geojson-borrower.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BODY_CAP, fileUrl, geojsonMethods, RESOURCE_TYPE, streamFile } from '../lib/plugin.js';
import { find } from '../lib/catalogue.js';
import borrower, { listLayers, readLayer } from './fixtures/geojson-borrower/index.js';

const SMALL = 'ne-coastline-110m';
const LARGE = 'ne-coastline-10m';
const ICE_SHELVES = 'ne-antarctic-ice-shelves-polys-50m';
const OWN = 'geojson-borrower-moorings';
const LAYER = { type: 'FeatureCollection', features: [] };

/** Merges fulfilled answers and drops rejected ones, as signalk-server 2.38.2's getFromAll does. */
async function merged(providers, method, ...args) {
  const answers = await Promise.allSettled(providers.map((p) => p.methods[method](...args)));
  return Object.assign({}, ...answers.map((a) => a.value));
}

let dir;
let server;
let base;

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'coastlines-type-'));
  await mkdir(join(dir, 'data'));
  for (const id of [SMALL, LARGE])
    await writeFile(
      join(dir, 'data', `${id}.geojson`),
      JSON.stringify(LAYER).padEnd(find(id).bytes, ' '),
    );
  const root = pathToFileURL(`${dir}/`);

  const providers = [{ type: RESOURCE_TYPE, methods: geojsonMethods({ root }) }];
  borrower({ registerResourceProvider: (p) => providers.push(p) }).start();
  assert.deepEqual([...new Set(providers.map((p) => p.type))], [RESOURCE_TYPE]);

  const stream = streamFile({ root });
  server = createServer(async (req, res) => {
    const { pathname, searchParams } = new URL(req.url, 'http://localhost');
    const id = pathname.split('/').pop();
    if (pathname === fileUrl(id)) return stream(Object.assign(req, { params: { id } }), res);
    const bbox = searchParams.get('bbox');
    const body =
      id === RESOURCE_TYPE
        ? await merged(providers, 'listResources', bbox ? { bbox: JSON.parse(bbox) } : {})
        : await merged(providers, 'getResource', id);
    res.writeHead(Object.keys(body).length ? 200 : 404).end(JSON.stringify(body));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
});

test('the borrower reads a layer under the cap, one over it and its own, all the same way', async () => {
  assert.ok(find(SMALL).bytes <= BODY_CAP && find(LARGE).bytes > BODY_CAP);
  assert.deepEqual(await readLayer(base, SMALL), LAYER);
  assert.deepEqual(await readLayer(base, LARGE), LAYER);
  assert.equal((await readLayer(base, OWN)).features[0].properties.name, 'North buoy');
  await assert.rejects(readLayer(base, 'geojson-borrower-nope'), /^Error: 404/);
});

test('two plugins share the list, and a bbox drops only the layers outside it', async () => {
  const all = await listLayers(base);
  assert.ok(all[SMALL] && all[ICE_SHELVES] && all[OWN]);
  const tropics = await listLayers(base, [-10, -10, 10, 10]);
  assert.ok(tropics[SMALL]);
  assert.equal(tropics[ICE_SHELVES], undefined);
  assert.ok(tropics[OWN], 'a layer with no bbox is listed regardless');
});

test('an entry never carries the `type` that marks a layer', async () => {
  for (const [id, entry] of Object.entries(await listLayers(base)))
    assert.equal(Object.hasOwn(entry, 'type'), false, id);
});

test('the borrower imports nothing', async () => {
  const source = await readFile(
    new URL('./fixtures/geojson-borrower/index.js', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(source, /^\s*import\b|\bfrom '|\bimport\(|\brequire\(/m);
});

test("the definition's example entry is the one coastlines serves", async () => {
  const doc = await readFile(new URL('../docs/geojson-resource-type.md', import.meta.url), 'utf8');
  const example = JSON.parse(/```json\n(.*?)```/s.exec(doc)[1]);
  assert.deepEqual(example, (await geojsonMethods().listResources())[LARGE]);
});
