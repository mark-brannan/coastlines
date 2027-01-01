import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { access, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import plugin, {
  BODY_CAP,
  CHART_ID,
  STYLE_URL,
  chartStyle,
  chartsMethods,
  fileUrl,
  geojsonMethods,
  served,
  streamFile,
} from '../lib/plugin.js';
import packageEntry from '../lib/index.js';
import { find, localUrl } from '../lib/catalogue.js';

const pkg = createRequire(import.meta.url)('../package.json');

const SMALL = 'ne-coastline-110m';
const LARGE = 'ne-coastline-10m';
const FIXTURE = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [1, 1],
        ],
      },
    },
  ],
};

const SHORT = 'ne-land-110m';

/**
 * A package root whose data/ holds a stand-in for SMALL, padded to its pinned length, and one
 * for SHORT at the wrong length, as a half-finished sync would leave it.
 */
/** Every temp dir a test makes, removed once the file's tests are done. */
const tempDirs = [];
const tempDir = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'coastlines-plugin-'));
  tempDirs.push(dir);
  return dir;
};
after(() => Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true }))));

async function fixtureRoot() {
  const dir = await tempDir();
  await mkdir(join(dir, 'data'));
  const text = JSON.stringify(FIXTURE);
  await writeFile(join(dir, 'data', `${SMALL}.geojson`), text.padEnd(find(SMALL).bytes, ' '));
  await writeFile(join(dir, 'data', `${SHORT}.geojson`), text);
  return pathToFileURL(`${dir}/`);
}

/** Serves `handler` on a free port with Express's `req.params.id` from the last path segment. */
async function serve(handler) {
  const server = createServer((req, res) => {
    req.params = { id: decodeURIComponent(req.url.split('/').pop()) };
    handler(req, res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const close = () =>
    new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
  return { base, close };
}

test('the package is a Signal K plugin, enabled with nothing to configure', () => {
  assert.ok(pkg.keywords.includes('signalk-node-server-plugin'));
  assert.equal(pkg['signalk-plugin-enabled-by-default'], true);
  assert.equal(packageEntry, plugin, 'the main entry default-exports the plugin constructor');
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}), [], 'no runtime dependencies');
});

test('start registers the geojson and charts providers; stop leaves nothing to undo', () => {
  const registered = [];
  const instance = plugin({ registerResourceProvider: (p) => registered.push(p) });
  assert.equal(instance.id, 'coastlines');
  instance.start({});
  assert.deepEqual(
    registered.map((p) => p.type),
    ['geojson', 'charts'],
  );
  for (const { type, methods } of registered)
    for (const method of ['listResources', 'getResource', 'setResource', 'deleteResource'])
      assert.equal(typeof methods[method], 'function', `${type} ${method}`);
  instance.stop();
});

test('the routes are registered readonly where the server offers router.access', () => {
  const routes = [];
  const levels = [];
  plugin({}).registerWithRouter({
    access: (level) => {
      levels.push(level);
      return { get: (path, handler) => routes.push({ path, handler, level }) };
    },
    get: () => assert.fail('a server with access() must not get the admin-only plain route'),
  });
  assert.deepEqual(levels, ['readonly']);
  assert.deepEqual(
    routes.map((r) => [r.path, r.level]),
    [
      ['/geojson/:id', 'readonly'],
      ['/charts/ne-50m/style.json', 'readonly'],
    ],
  );
  for (const { path, handler } of routes) assert.equal(typeof handler, 'function', path);
});

test('below signalk-server 2.38.0, with no router.access, the routes fall back to a plain get', () => {
  const routes = [];
  plugin({}).registerWithRouter({ get: (path, handler) => routes.push({ path, handler }) });
  assert.deepEqual(
    routes.map((r) => r.path),
    ['/geojson/:id', '/charts/ne-50m/style.json'],
  );
  assert.equal(fileUrl(SMALL), `/plugins/coastlines/geojson/${SMALL}`);
});

test('listResources: every GeoJSON file, with provenance and url, no shapefile or notice', async () => {
  const list = await geojsonMethods().listResources({});
  assert.deepEqual(
    Object.keys(list),
    served().map((e) => e.id),
  );
  assert.ok(list[SMALL] && list[LARGE]);
  assert.equal(list['gshhg-land-h'], undefined, 'a shapefile is not GeoJSON');
  assert.equal(list['gshhg-licence'], undefined);
  const small = list[SMALL];
  assert.equal(small.bytes, find(SMALL).bytes);
  assert.deepEqual(small.bbox, find(SMALL).bbox);
  assert.equal(small.url, fileUrl(SMALL));
  assert.equal(small.provenance.sha256, find(SMALL).sha256);
  assert.equal(small.provenance.version, 'v5.1.2');
  assert.match(small.provenance.url, /\/v5\.1\.2\/geojson\/ne_110m_coastline\.geojson$/);
  assert.equal(small.features, undefined, 'the list carries no geometry');
});

test('getResource under the cap is the file as parsed JSON, and a property path into it', async () => {
  const methods = geojsonMethods({ root: await fixtureRoot() });
  assert.ok(find(SMALL).bytes <= BODY_CAP);
  assert.deepEqual(await methods.getResource(SMALL), FIXTURE);
  assert.equal(await methods.getResource(SMALL, 'features.0.geometry.type'), 'LineString');
  await assert.rejects(methods.getResource(SMALL, 'features.9'), /no features\.9/);
});

test('a property path walks own properties only, never the prototype chain', async () => {
  const methods = geojsonMethods({ root: await fixtureRoot() });
  for (const path of ['constructor', '__proto__', 'toString', 'features.constructor']) {
    await assert.rejects(methods.getResource(SMALL, path), /no /, path);
  }
});

test('getResource over the cap is the descriptor, and reads no file', async () => {
  assert.ok(find(LARGE).bytes > BODY_CAP);
  const methods = geojsonMethods({ root: await fixtureRoot() });
  const body = await methods.getResource(LARGE);
  assert.equal(body.url, fileUrl(LARGE));
  assert.equal(body.bytes, find(LARGE).bytes);
  assert.equal(body.features, undefined);
  assert.equal(await methods.getResource(LARGE, 'provenance.sha256'), find(LARGE).sha256);
});

test('an id this package does not serve is rejected, never answered empty', async () => {
  const methods = geojsonMethods({ root: await fixtureRoot() });
  await assert.rejects(methods.getResource('noaa-ne-coastline-50m'), /not a coastlines id/);
  await assert.rejects(methods.getResource('gshhg-land-h'), /not a coastlines id/);
});

test('only an id this package does not serve rejects as ENOENT; a listed one it cannot read does not', async () => {
  const methods = geojsonMethods({ root: await fixtureRoot() });
  await assert.rejects(methods.getResource('no-such-id'), { code: 'ENOENT' });
  for (const listed of ['ne-coastline-50m', SHORT])
    await assert.rejects(methods.getResource(listed), (error) => error.code === undefined, listed);
});

test('listResources keeps the layers whose extent touches the bbox', async () => {
  const SHELVES = 'ne-antarctic-ice-shelves-polys-50m'; // south of 64.8° S, every longitude
  const BORDERS = 'ne-admin-0-boundary-lines-land-50m'; // 141.0° W to 145.9° E
  const cases = [
    // bbox, shelves listed, borders listed
    [[-10, -10, 10, 10], false, true],
    [[-10, -80, 10, -70], true, false],
    [[170, -10, -170, 10], false, false], // across the antimeridian, clear of the borders
    [[140, -10, -170, 10], false, true], // across it, touching them in the west
    [[170, -10, 230, 10], false, true], // the same crossing written past 180
    ['-10,-10,10,10', false, true],
  ];
  for (const [bbox, shelves, borders] of cases) {
    const list = await geojsonMethods().listResources({ bbox });
    assert.equal(SHELVES in list, shelves, `${SHELVES} in ${bbox}`);
    assert.equal(BORDERS in list, borders, `${BORDERS} in ${bbox}`);
  }
});

test('a bbox that is not four numbers, south first, rejects', async () => {
  for (const bbox of ['here', [1, 2, 3], [0, 10, 1, -10], [0, 0, 1, null], 5])
    await assert.rejects(geojsonMethods().listResources({ bbox }), /bbox/, JSON.stringify(bbox));
});

test('a body whose file is not synced rejects without naming the install path', async () => {
  const methods = geojsonMethods({ root: await fixtureRoot() });
  await assert.rejects(methods.getResource('ne-coastline-50m'), (error) => {
    assert.equal(
      error.message,
      'geojson/ne-coastline-50m: data/ne-coastline-50m.geojson not synced',
    );
    return true;
  });
});

test('a body whose file is not at its pinned length rejects as not synced, like the route', async () => {
  const methods = geojsonMethods({ root: await fixtureRoot() });
  await assert.rejects(
    methods.getResource(SHORT),
    /ne-land-110m: data\/ne-land-110m.geojson not synced/,
  );
});

test('a body whose file cannot be read for another reason is not reported as not synced', async () => {
  const root = await fixtureRoot();
  // A directory where the file should be: reading it fails with EISDIR, not ENOENT.
  await mkdir(new URL('data/ne-coastline-50m.geojson', root));
  const methods = geojsonMethods({ root });
  await assert.rejects(methods.getResource('ne-coastline-50m'), (error) => {
    assert.match(error.message, /unreadable: EISDIR/);
    assert.doesNotMatch(error.message, /not synced/);
    return true;
  });
});

test('set and delete reject', async () => {
  const methods = geojsonMethods();
  await assert.rejects(methods.setResource(SMALL, {}), /read-only/);
  await assert.rejects(methods.deleteResource(SMALL), /read-only/);
});

test('the streamed route sends the bytes with a sha256 ETag, then 304s', async () => {
  const root = await fixtureRoot();
  const { base, close } = await serve(streamFile({ root }));
  try {
    const bytes = await readFile(new URL(`data/${SMALL}.geojson`, root));
    const first = await fetch(`${base}/geojson/${SMALL}`);
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('content-type'), 'application/geo+json');
    assert.equal(first.headers.get('cache-control'), 'private, no-cache');
    assert.equal(Number(first.headers.get('content-length')), bytes.length);
    const etag = first.headers.get('etag');
    assert.equal(etag, `"${find(SMALL).sha256.slice('sha256:'.length)}"`);
    assert.deepEqual(Buffer.from(await first.arrayBuffer()), bytes);

    for (const ifNoneMatch of [etag, `W/${etag}`, `"other", ${etag}`]) {
      const again = await fetch(`${base}/geojson/${SMALL}`, {
        headers: { 'if-none-match': ifNoneMatch },
      });
      assert.equal(again.status, 304, ifNoneMatch);
    }
    const stale = await fetch(`${base}/geojson/${SMALL}`, { headers: { 'if-none-match': '"x"' } });
    assert.equal(stale.status, 200);
    await stale.arrayBuffer();
  } finally {
    await close();
  }
});

test('the streamed route 404s an unknown id, a missing file and one not at its pinned length', async () => {
  const { base, close } = await serve(streamFile({ root: await fixtureRoot() }));
  try {
    for (const id of ['no-such-id', 'gshhg-land-h', LARGE, SHORT]) {
      const res = await fetch(`${base}/geojson/${id}`);
      assert.equal(res.status, 404, id);
      await res.text();
    }
  } finally {
    await close();
  }
});

test('the streamed route reports a stat fault other than a missing file as itself', async () => {
  // A file where data/ should be: stat fails with ENOTDIR, not ENOENT.
  const dir = await tempDir();
  await writeFile(join(dir, 'data'), '');
  const { base, close } = await serve(streamFile({ root: pathToFileURL(`${dir}/`) }));
  try {
    const res = await fetch(`${base}/geojson/${SMALL}`);
    assert.equal(res.status, 500);
    const text = await res.text();
    assert.match(text, /unreadable: ENOTDIR/);
    assert.doesNotMatch(text, /not synced/);
  } finally {
    await close();
  }
});

test('the charts list is one map-style chart, and its id reads back the same entry', async () => {
  const methods = chartsMethods();
  const list = await methods.listResources({});
  assert.deepEqual(Object.keys(list), [CHART_ID]);
  assert.match(CHART_ID, /^[A-Za-z0-9_-]{8,}$/, "signalk-server's rule for a chart id");
  assert.equal(list[CHART_ID].type, 'mapstyleJSON');
  assert.equal(list[CHART_ID].url, STYLE_URL);
  assert.deepEqual(await methods.getResource(CHART_ID), list[CHART_ID]);
});

test("one property of the chart survives the server's merge of every provider's answer", async () => {
  for (const [property, expected] of [
    ['url', STYLE_URL],
    ['maxzoom', 7],
    ['scale', 50_000_000],
  ]) {
    const merged = Object.assign({}, await chartsMethods().getResource(CHART_ID, property));
    assert.equal(merged.value, expected, property);
    assert.equal(merged.$source, 'coastlines');
    assert.ok(Date.parse(merged.timestamp), property);
  }
});

test('the charts provider rejects ids that are not its own, and every write', async () => {
  const methods = chartsMethods();
  for (const id of ['ne-50m', 'someone-elses-chart'])
    await assert.rejects(methods.getResource(id), { code: 'ENOENT' }, id);
  await assert.rejects(methods.getResource(CHART_ID, 'constructor'), /no constructor/);
  await assert.rejects(methods.setResource(CHART_ID, {}), /read-only/);
  await assert.rejects(methods.deleteResource(CHART_ID), /read-only/);
});

test('the chart style draws only from GeoJSON files this plugin streams, no tiles', () => {
  const { sources, layers } = chartStyle();
  const streamed = new Set(served().map((entry) => fileUrl(entry.id)));
  for (const [id, source] of Object.entries(sources)) {
    assert.equal(source.type, 'geojson', id);
    assert.ok(streamed.has(source.data), source.data);
  }
  assert.ok(Object.values(sources).some((s) => s.data === fileUrl('ne-coastline-50m')));
  for (const layer of layers) {
    assert.ok(layer.source in sources, layer.id);
    assert.equal(layer['source-layer'], undefined, `${layer.id}: GeoJSON sources have no layers`);
    assert.equal(layer.maxzoom, 7, `${layer.id} stops at the end of the chart's range`);
  }
});

test('the style route answers with the chart style as JSON', async () => {
  const routes = {};
  plugin({}).registerWithRouter({ get: (path, handler) => (routes[path] = handler) });
  const { base, close } = await serve(routes['/charts/ne-50m/style.json']);
  try {
    const res = await fetch(`${base}/style.json`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/json');
    assert.deepEqual(await res.json(), chartStyle());
  } finally {
    await close();
  }
});

const synced = await access(localUrl(find(SMALL))).then(
  () => true,
  () => false,
);

test(
  'with data/ synced, a body is the published file',
  { skip: synced ? false : 'data/ not synced; run `npm run sync`' },
  async () => {
    const published = JSON.parse(await readFile(localUrl(find(SMALL)), 'utf8'));
    assert.deepEqual(await geojsonMethods().getResource(SMALL), published);
  },
);
