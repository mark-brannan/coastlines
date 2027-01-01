// The Pages demo: one MapLibre map, the three default charts as toggles. Each
// chart's style is the file the plugin serves; here its one vector source is
// replaced with a GeoJSON source per layer, which is the only change, so what
// the page shows is the style as authored. A chart joins the map, and its files
// are fetched, the first time it is ticked.
import { geojsonPart } from './geojson-part.js';
import { lazyCharts } from './lazy-charts.js';

const charts = await (await fetch('charts.json')).json();
const DEFAULT_ON = new Set(['ne-50m']);

const loadPart = async (chart) =>
  geojsonPart(chart, await (await fetch(`styles/${chart.id}.json`)).json());

const map = new maplibregl.Map({
  container: 'map',
  center: [-5, 45],
  zoom: 3,
  style: { version: 8, sources: {}, layers: [] },
  attributionControl: { customAttribution: 'Natural Earth' },
});
map.addControl(new maplibregl.NavigationControl());
const show = lazyCharts(map, charts, loadPart);
const loaded = new Promise((resolve) => map.on('load', resolve));

const panel = document.getElementById('charts');
for (const chart of charts) {
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = DEFAULT_ON.has(chart.id);
  const toggle = () =>
    loaded.then(() => show(chart, box.checked)).catch((error) => console.error(chart.id, error));
  box.addEventListener('change', toggle);
  if (box.checked) toggle();
  label.append(
    box,
    ` ${chart.name} `,
    Object.assign(document.createElement('code'), {
      textContent: `z${chart.minzoom}–${chart.maxzoom}`,
    }),
  );
  label.title = chart.description;
  panel.append(label);
}
const zoom = document.getElementById('zoom');
map.on('zoom', () => (zoom.textContent = map.getZoom().toFixed(1)));
map.on('load', () => (zoom.textContent = map.getZoom().toFixed(1)));
