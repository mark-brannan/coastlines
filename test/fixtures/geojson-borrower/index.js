// A second plugin, written from docs/geojson-resource-type.md alone: it serves one layer of its
// own as `geojson` and reads anyone's. It imports nothing, so it cannot lean on coastlines' code.
const TYPE = 'geojson';
const LIST = `/signalk/v2/api/resources/${TYPE}`;
const ID = 'geojson-borrower-moorings';

const MOORINGS = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'North buoy' },
      geometry: { type: 'Point', coordinates: [-122.4, 47.6] },
    },
  ],
};

const refuse = async () => {
  throw new Error('read-only');
};

export default function borrower(app) {
  return {
    id: 'geojson-borrower',
    name: 'GeoJSON borrower',
    schema: { type: 'object', properties: {} },
    start() {
      app.registerResourceProvider({
        type: TYPE,
        methods: {
          listResources: async () => ({ [ID]: { name: 'Moorings' } }),
          getResource: async (id) => {
            if (id === ID) return MOORINGS;
            throw Object.assign(new Error(`no ${id}`), { code: 'ENOENT' });
          },
          setResource: refuse,
          deleteResource: refuse,
        },
      });
    },
    stop() {},
  };
}

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

/** Every plugin's layers, by id, that touch `bbox`. */
export const listLayers = (server, bbox) =>
  getJson(new URL(bbox ? `${LIST}?bbox=${JSON.stringify(bbox)}` : LIST, server));

/** One layer as a FeatureCollection, whichever plugin serves it and whatever its size. */
export async function readLayer(server, id) {
  const body = await getJson(new URL(`${LIST}/${id}`, server));
  return body.type === 'FeatureCollection' ? body : getJson(new URL(body.url, server));
}
