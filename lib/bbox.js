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
