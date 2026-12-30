// The extent of a GeoJSON value, [west, south, east, north], as RFC 7946 §5 writes a bbox.
// Recorded per file in the manifest so a catalogue listing reads no file.

function walk(coordinates, box) {
  if (typeof coordinates[0] === 'number') {
    const [x, y] = coordinates;
    if (x < box[0]) box[0] = x;
    if (y < box[1]) box[1] = y;
    if (x > box[2]) box[2] = x;
    if (y > box[3]) box[3] = y;
  } else for (const inner of coordinates) walk(inner, box);
}

function geometries(value) {
  if (!value) return [];
  if (value.type === 'FeatureCollection') return value.features.flatMap(geometries);
  if (value.type === 'Feature') return geometries(value.geometry);
  if (value.type === 'GeometryCollection') return value.geometries.flatMap(geometries);
  return [value];
}

/** The bbox of a FeatureCollection, Feature or geometry; `undefined` when it has no positions. */
export function bboxOf(value) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const geometry of geometries(value)) walk(geometry.coordinates, box);
  return box[0] === Infinity ? undefined : box;
}

/** A `bbox` query value, `[w,s,e,n]` as an array or a comma-separated string; throws on any other. */
export function parseBbox(value) {
  const box = typeof value === 'string' ? value.split(',').map((part) => parseFloat(part)) : value;
  if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite) || box[1] > box[3])
    throw new Error(`bbox is not [west, south, east, north]: ${JSON.stringify(value)}`);
  return box;
}

/** Whether two bboxes touch. West greater than east crosses the antimeridian (RFC 7946 §5.2). */
export function bboxesTouch([w1, s1, e1, n1], [w2, s2, e2, n2]) {
  if (s1 > n2 || s2 > n1) return false;
  const east1 = e1 < w1 ? e1 + 360 : e1;
  const east2 = e2 < w2 ? e2 + 360 : e2;
  return [-360, 0, 360].some((turn) => w1 <= east2 + turn && w2 + turn <= east1);
}
