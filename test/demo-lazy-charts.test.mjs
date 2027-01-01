import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { charts } from '../lib/charts.js';
import { geojsonPart } from '../lib/geojson-part.js';
import { lazyCharts } from '../demo/lazy-charts.js';

// The Pages demo fetches a chart's GeoJSON only once the chart is ticked: a
// GeoJSON source loads its file when added, hidden or not. A fake map records
// what the page adds; the charts and styles are the real ones.

const loadPart = async (chart) =>
  geojsonPart(
    chart,
    JSON.parse(await readFile(new URL(`../styles/${chart.id}.json`, import.meta.url), 'utf8')),
  );

function fakeMap() {
  const sources = [];
  const layers = [];
  return {
    sources,
    layers,
    addSource(id) {
      assert.ok(!sources.includes(id), `${id} added once`);
      sources.push(id);
    },
    addLayer(layer, before) {
      const at = before === undefined ? layers.length : layers.findIndex((l) => l.id === before);
      assert.ok(at >= 0, `${before} is on the map`);
      layers.splice(at, 0, structuredClone(layer));
    },
    setLayoutProperty(id, name, value) {
      layers.find((layer) => layer.id === id).layout[name] = value;
    },
  };
}

const chart = (id) => charts.find((entry) => entry.id === id);
const sourcesOf = async (id) => Object.keys((await loadPart(chart(id))).sources);
const chartOf = (layer) => layer.id.slice(0, layer.id.indexOf(':'));

test('at load only the ticked chart adds its sources; a first tick adds the next', async () => {
  const map = fakeMap();
  const show = lazyCharts(map, charts, loadPart);
  await show(chart('ne-50m'), true);
  await show(chart('ne-110m'), false);
  await show(chart('ne-coastline-10m'), false);
  const at50 = await sourcesOf('ne-50m');
  assert.deepEqual(map.sources, at50, 'at load: the 50m chart alone');

  await show(chart('ne-coastline-10m'), true);
  const at10 = await sourcesOf('ne-coastline-10m');
  assert.deepEqual(map.sources, [...at50, ...at10], 'after a tick: 10m added');

  await show(chart('ne-coastline-10m'), false);
  await show(chart('ne-coastline-10m'), true);
  assert.equal(map.sources.length, at50.length + at10.length, 'a second tick adds nothing');
  process.stderr.write(
    `demo sources: ${at50.length} at load, ${at10.length} more after ticking ne-coastline-10m\n`,
  );
});

test("charts stack in charts.json's order whatever order they are ticked in", async () => {
  const map = fakeMap();
  const show = lazyCharts(map, charts, loadPart);
  await show(chart('ne-coastline-10m'), true);
  await show(chart('ne-50m'), true);
  await show(chart('ne-110m'), true);
  const order = [...new Set(map.layers.map(chartOf))];
  assert.deepEqual(
    order,
    charts.map((entry) => entry.id),
  );
  for (const entry of charts) {
    const style = (await loadPart(entry)).layers.map((layer) => layer.id);
    const drawn = map.layers.filter((layer) => chartOf(layer) === entry.id).map((l) => l.id);
    assert.deepEqual(drawn, style, `${entry.id} keeps its own layer order`);
  }
});

test('a chart hidden while it loads is added hidden', async () => {
  const map = fakeMap();
  const show = lazyCharts(map, charts, loadPart);
  const ticked = show(chart('ne-110m'), true);
  const unticked = show(chart('ne-110m'), false);
  await Promise.all([ticked, unticked]);
  assert.ok(map.layers.length > 0);
  for (const layer of map.layers) assert.equal(layer.layout.visibility, 'none', layer.id);
});

test('a load that fails is tried again on the next tick', async () => {
  const map = fakeMap();
  let calls = 0;
  const flaky = async (entry) => {
    if (calls++ === 0) throw new Error('offline');
    return loadPart(entry);
  };
  const show = lazyCharts(map, charts, flaky);
  await assert.rejects(show(chart('ne-50m'), true), /offline/);
  assert.equal(map.sources.length, 0);
  await show(chart('ne-50m'), true);
  assert.deepEqual(map.sources, await sourcesOf('ne-50m'));
});
