// Runs in the browser too: the Pages demo imports this file.

/** A chart's style, its one vector source replaced with a GeoJSON source per layer: no tiles. */
export function geojsonPart(chart, style, urlOf = (id) => `data/${id}.geojson`) {
  const sources = {};
  const layers = style.layers.map((layer) => {
    const cut = chart.layers.find((entry) => entry.name === layer['source-layer']);
    const source = `${chart.id}:${cut.id}`;
    sources[source] = { type: 'geojson', data: urlOf(cut.id) };
    const { 'source-layer': _dropped, ...rest } = layer;
    return { ...rest, id: `${chart.id}:${layer.id}`, source };
  });
  return { sources, layers };
}
