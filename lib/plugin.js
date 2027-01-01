// The Signal K face: a read-only `geojson` resource provider over this package's own data/.
// `getResource(id)` is the Natural Earth FeatureCollection; a file over the body cap answers with
// its catalogue entry instead, whose `url` streams the file from the plugin's own route. The
// type, for other plugins to read or serve: docs/geojson-resource-type.md. Beside it, one `charts`
// entry whose map style draws those same files, no tiles cut. The design and its budgets: issue #17.
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { bboxesTouch, parseBbox } from './bbox.js';
import { manifest, format, localPath, source, upstreamUrl } from './catalogue.js';
import { chart } from './charts.js';
import { geojsonPart } from './geojson-part.js';

const require = createRequire(import.meta.url);

export const PLUGIN_ID = 'coastlines';
export const RESOURCE_TYPE = 'geojson';

// The resources router parses and re-serialises every body it returns, about 9x the file in
// memory per request (#17, Q2); past this a consumer takes the streamed route instead.
export const BODY_CAP = 5 * 1024 * 1024;

const ROOT = new URL('../', import.meta.url);

/** The catalogue entries the `geojson` type serves: every GeoJSON file, in manifest order. */
export const served = () => manifest.files.filter((entry) => format(entry) === 'geojson');

const servedEntry = (id) => served().find((entry) => entry.id === id);

/** Where the plugin's route streams an id from, relative to the server root. */
export const fileUrl = (id) => `/plugins/${PLUGIN_ID}/${RESOURCE_TYPE}/${id}`;

/** An id's list entry: everything about the file but its features. */
export function describe(entry) {
  const from = source(entry);
  return {
    name: `Natural Earth ${entry.layer.replaceAll('_', ' ')}, ${entry.scale}`,
    description: entry.about,
    layer: entry.layer,
    scale: entry.scale,
    geometry: entry.geometry,
    bbox: entry.bbox,
    bytes: entry.bytes,
    url: fileUrl(entry.id),
    provenance: {
      source: from.name,
      version: from.ref ?? from.version,
      url: upstreamUrl(entry),
      sha256: entry.sha256,
      licence: from.licence,
    },
  };
}

const pick = (value, property) =>
  property === undefined
    ? value
    : property
        .split('.')
        .reduce((at, key) => (at != null && Object.hasOwn(at, key) ? at[key] : undefined), value);

/**
 * An entry's file as parsed JSON. Like the streamed route, it answers only for a file of the
 * pinned length: a missing one or one of another size is "not synced"; any other read fault
 * (permissions, say) is reported as itself.
 */
async function readPinned(entry, root) {
  const where = `${RESOURCE_TYPE}/${entry.id}: ${localPath(entry)}`;
  const bytes = await readFile(new URL(localPath(entry), root)).catch((error) => {
    throw new Error(
      error.code === 'ENOENT' ? `${where} not synced` : `${where} unreadable: ${error.code}`,
    );
  });
  if (bytes.length !== entry.bytes) throw new Error(`${where} not synced`);
  return JSON.parse(bytes.toString('utf8'));
}

// The server reads this code as "no such resource"; any other rejection is a failed read.
const noSuchId = (id, type = RESOURCE_TYPE) =>
  Object.assign(new Error(`${type}/${id}: not a coastlines id`), { code: 'ENOENT' });

const readOnly = () => Promise.reject(new Error('coastlines resources are read-only'));

/**
 * The provider's methods. `root` is the package root, the folder holding data/; tests point it
 * elsewhere. An id this package does not ship is rejected, never answered with an empty body: the
 * router merges every provider's answer to a GET (#17, Q7).
 */
export function geojsonMethods({ root = ROOT } = {}) {
  return {
    async listResources({ bbox } = {}) {
      const box = bbox === undefined ? undefined : parseBbox(bbox);
      const listed = box
        ? served().filter((entry) => !entry.bbox || bboxesTouch(entry.bbox, box))
        : served();
      return Object.fromEntries(listed.map((entry) => [entry.id, describe(entry)]));
    },
    async getResource(id, property) {
      const entry = servedEntry(id);
      if (!entry) throw noSuchId(id);
      const body = entry.bytes > BODY_CAP ? describe(entry) : await readPinned(entry, root);
      const value = pick(body, property);
      if (value === undefined) throw new Error(`${RESOURCE_TYPE}/${id}: no ${property}`);
      return value;
    },
    setResource: readOnly,
    deleteResource: readOnly,
  };
}

/**
 * The handler behind `fileUrl(id)`: the pinned file, byte for byte, with its sha256 as a strong
 * ETag so a consumer that has it gets a 304. Node's own req and res, plus `req.params.id`.
 */
export function streamFile({ root = ROOT, log = () => {} } = {}) {
  return async (req, res) => {
    const entry = servedEntry(req.params.id);
    if (!entry)
      return void res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not a coastlines id');
    const path = new URL(localPath(entry), root);
    let fault;
    const size = await stat(path).then(
      ({ size }) => size,
      (error) => void (fault = error.code),
    );
    // The ETag promises the pinned bytes; a file of another size is not them. Like readPinned,
    // a missing file or one of another size is "not synced"; any other fault is reported as itself.
    if (fault && fault !== 'ENOENT')
      return void res
        .writeHead(500, { 'Content-Type': 'text/plain' })
        .end(`${localPath(entry)} unreadable: ${fault}`);
    if (size !== entry.bytes)
      return void res
        .writeHead(404, { 'Content-Type': 'text/plain' })
        .end(`${localPath(entry)} not synced`);
    const etag = `"${entry.sha256.replace(/^sha256:/, '')}"`;
    const headers = {
      ETag: etag,
      // Revalidate every time: the 304 is a few bytes, and an upgrade that moves a pin shows at once.
      'Cache-Control': 'private, no-cache',
    };
    const known = (req.headers['if-none-match'] ?? '').split(',').map((t) => t.trim());
    if (known.some((t) => t === '*' || t.replace(/^W\//, '') === etag))
      return void res.writeHead(304, headers).end();
    res.writeHead(200, {
      ...headers,
      'Content-Type': 'application/geo+json',
      'Content-Length': size,
    });
    const file = createReadStream(path);
    res.on('close', () => file.destroy());
    // Headers are out, so a read fault can only reset the connection; say so in the server log.
    file
      .on('error', (error) => {
        log(`${RESOURCE_TYPE}/${entry.id}: stream failed: ${error.code ?? error.message}`);
        res.destroy();
      })
      .pipe(res);
  };
}

const WORLD = chart('ne-50m');

/** The chart's id on the server. Plotters save it, and the server wants 8 characters or more. */
export const CHART_ID = `${PLUGIN_ID}-${WORLD.id}`;

/** Where the plugin's route serves the chart's map style, relative to the server root. */
export const STYLE_URL = `/plugins/${PLUGIN_ID}/charts/${WORLD.id}/style.json`;

/** The `charts` entry: a map style, which a plotter draws itself from the GeoJSON files. */
export const chartEntry = () => ({
  identifier: CHART_ID,
  name: `${WORLD.name}, not for navigation`,
  description: WORLD.description,
  type: 'mapstyleJSON',
  url: STYLE_URL,
  bounds: [-180, -90, 180, 90],
  minzoom: WORLD.minzoom,
  maxzoom: WORLD.maxzoom,
  // Freeboard-SK's first listing stacks charts by scale: this one under any finer chart.
  scale: 50_000_000,
});

/** The chart's hand-written style, over the streamed GeoJSON files instead of tiles. */
export function chartStyle() {
  const authored = require(`../styles/${WORLD.id}.json`);
  const { sources, layers } = geojsonPart(WORLD, authored, fileUrl);
  // A style zoom is one below the plotter's: 7 here stops drawing at zoom 8 in Freeboard-SK, just
  // past the chart's range. Closer in, the 50m shore is too coarse to show.
  const capped = layers.map((layer) => ({ ...layer, maxzoom: WORLD.maxzoom }));
  return { ...authored, sources, layers: capped };
}

/** The `charts` provider's methods: the one entry, read-only. */
export function chartsMethods() {
  return {
    listResources: async () => ({ [CHART_ID]: chartEntry() }),
    async getResource(id, property) {
      if (id !== CHART_ID) throw noSuchId(id, 'charts');
      if (property === undefined) return chartEntry();
      const value = pick(chartEntry(), property);
      if (value === undefined) throw new Error(`charts/${id}: no ${property}`);
      // The server merges answers as objects, so a bare string or number would not survive.
      return { value, timestamp: new Date().toISOString(), $source: PLUGIN_ID };
    },
    setResource: readOnly,
    deleteResource: readOnly,
  };
}

/** The plugin, as the Signal K server constructs it: `(app) => plugin`. */
export default function coastlines(app) {
  return {
    id: PLUGIN_ID,
    name: 'Coastlines',
    description:
      'Natural Earth geography as read-only resources: geojson/<id> for every file, and a world chart',
    schema: { type: 'object', properties: {} },
    start() {
      app.registerResourceProvider({ type: RESOURCE_TYPE, methods: geojsonMethods() });
      app.registerResourceProvider({ type: 'charts', methods: chartsMethods() });
    },
    // The server drops this plugin's resource providers when it stops it.
    stop() {},
    registerWithRouter(router) {
      // Unmarked /plugins/* routes are admin-only; router.access (signalk-server 2.38.0+) opens
      // these to read-only users. An older server has no access(), so it keeps the plain routes.
      const reader = router.access?.('readonly') ?? router;
      reader.get(`/${RESOURCE_TYPE}/:id`, streamFile({ log: (message) => app.error?.(message) }));
      reader.get(STYLE_URL.slice(`/plugins/${PLUGIN_ID}`.length), (req, res) => {
        const body = JSON.stringify(chartStyle());
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'private, no-cache',
        });
        res.end(body);
      });
    },
  };
}
