// The Pages demo's charts, each added to the map the first time it is shown. A
// GeoJSON source fetches its whole file the moment it is added, hidden or not,
// so a chart left unticked costs nothing until someone ticks it.

/** A chart's style, its one vector source replaced with a GeoJSON source per layer. */
export function geojsonPart(chart, style) {
  const sources = {};
  const layers = style.layers.map((layer) => {
    const cut = chart.layers.find((entry) => entry.name === layer['source-layer']);
    const source = `${chart.id}:${cut.id}`;
    sources[source] = { type: 'geojson', data: `data/${cut.id}.geojson` };
    const { 'source-layer': _dropped, ...rest } = layer;
    return { ...rest, id: `${chart.id}:${layer.id}`, source };
  });
  return { sources, layers };
}

/**
 * `show(chart, visible)` for a map: the first show of a chart loads its part and
 * adds its sources and layers, under any chart later in `charts` already there,
 * so the stack keeps the order of `charts` whatever order the ticks come in.
 * Hiding a chart never added adds nothing.
 */
export function lazyCharts(map, charts, loadPart) {
  const wanted = new Map();
  const adding = new Map();
  const added = new Map();

  const visibility = (chart) => (wanted.get(chart.id) ? 'visible' : 'none');

  function add(chart) {
    if (!adding.has(chart.id)) {
      const pending = (async () => {
        const part = await loadPart(chart);
        const index = charts.findIndex((entry) => entry.id === chart.id);
        const above = charts.slice(index + 1).find((later) => added.has(later.id));
        const before = above && added.get(above.id)[0];
        for (const [id, source] of Object.entries(part.sources)) map.addSource(id, source);
        for (const layer of part.layers) {
          const layout = { ...(layer.layout ?? {}), visibility: visibility(chart) };
          map.addLayer({ ...layer, layout }, before);
        }
        added.set(
          chart.id,
          part.layers.map((layer) => layer.id),
        );
      })();
      // A failed load is tried again on the next tick.
      pending.catch(() => adding.delete(chart.id));
      adding.set(chart.id, pending);
    }
    return adding.get(chart.id);
  }

  return async function show(chart, visible) {
    wanted.set(chart.id, visible);
    if (!visible && !adding.has(chart.id)) return;
    await add(chart);
    for (const id of added.get(chart.id))
      map.setLayoutProperty(id, 'visibility', visibility(chart));
  };
}
