# The `geojson` resource type

> **Draft, not stable.** Any of this may change until this line goes. If you
> build on it, say so in an issue, so that a change can reach you.

A Signal K [custom resource type](https://github.com/SignalK/signalk-server/blob/v2.38.2/docs/develop/rest-api/resources_api.md)
for map layers: a list of named layers, each one a plain GeoJSON
FeatureCollection. Any plugin can read the layers on a server, or serve its
own beside them, without installing coastlines.

```
GET /signalk/v2/api/resources/geojson        the list: id → entry, no geometry
GET /signalk/v2/api/resources/geojson/<id>   the layer, or its entry if it is large
GET <url from the entry>                     the layer's file, at any size
```

## Reading a layer

```js
const get = async (path) => {
  const res = await fetch(new URL(path, server));
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
};
const body = await get('/signalk/v2/api/resources/geojson/ne-coastline-10m');
const layer = body.type === 'FeatureCollection' ? body : await get(body.url);
```

**An id answers with one of two bodies.** `type: "FeatureCollection"` is the
layer. A body without a `type` is the layer's entry, sent because the layer is
too large for the server to parse and write out again on each request; its
`url` serves the file. Where the line falls is each plugin's choice, so test
`type`, never a size. coastlines draws it at 5 MB (5,242,880 bytes).

- With security on, all three requests need a login. Before signalk-server
  2.38.0, `url` needs an administrator's.
- Ask for the whole body, not `/<id>/<property>`: the server merges every
  plugin's answer into one object, and a string comes back as numbered letters.

## The entry

One of coastlines' own:

```json
{
  "name": "Natural Earth coastline, 10m",
  "description": "The line, finest",
  "layer": "coastline",
  "scale": "10m",
  "geometry": "lines",
  "bbox": [-180, -85.221938, 180, 83.634101],
  "bytes": 10110735,
  "url": "/plugins/coastlines/geojson/ne-coastline-10m",
  "provenance": {
    "source": "Natural Earth",
    "version": "v5.1.2",
    "url": "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_coastline.geojson",
    "sha256": "sha256:6f75ae0e0de157b14946e2255eb1f5486d9a13819032e26d4610852d296788f6",
    "licence": "public domain"
  }
}
```

| Field                              |                                              |                                                                                                                                                               |
| ---------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                             | required                                     | For a person to read                                                                                                                                          |
| `url`                              | required if the id can answer with its entry | Path from the server's root                                                                                                                                   |
| `bbox`                             | recommended                                  | `[west, south, east, north]` in degrees; west greater than east crosses the antimeridian                                                                      |
| `bytes`                            | recommended                                  | Size of the file at `url`                                                                                                                                     |
| `provenance`                       | recommended                                  | `source`, `version`, `url`, `sha256`, `licence`. The hash is of the file at the entry's `url`; the server rewrites the resource body, so its bytes can differ |
| `description`, `layer`, `geometry` | optional                                     | `geometry` is `points`, `lines` or `polygons`                                                                                                                 |
| `scale`                            | optional                                     | The source's nominal scale as text: `50m` is 1:50 million, not metres                                                                                         |

An entry never has a `type` field. A reader ignores fields it does not know.

## Listing by area

`?bbox=[west,south,east,north]` lists the ids whose `bbox` touches the box. It
picks layers, never the features inside one. A plugin that does not filter, or
a layer with no `bbox`, is listed regardless, so a reader may get more than it
asked for.

coastlines rejects a box that is not four numbers, south before north; the
server then lists only the other plugins' layers. It applies no other filter:
`limit`, `zoom` and `distance` change nothing.

## Serving your own layers

Register a provider for `geojson` with the four methods Signal K requires, and
follow three rules.

1. **Start each id with your plugin's id and a hyphen:** `my-plugin-moorings`.
   When two plugins answer the same id, the server merges the two bodies into
   one and reports nothing. Plugin ids are already distinct on a server, so ids
   built on them need no list of who has what. coastlines' own ids are older
   than this rule and start with `ne-`; leave that prefix to it, even for a copy
   of a Natural Earth file. Of the three rules this one is a proposal, and the
   likeliest to change.
2. **Reject an id that is not yours with an error whose `code` is `ENOENT`,**
   never an empty answer. A layer you list but cannot read is a different
   failure: reject it without that code.
3. **Refuse writes by rejecting them** if your layers are read-only. The first
   plugin to register the type becomes the server's saved default for new
   entries. On a server where that is coastlines, which is read-only, a client
   creating a layer in your plugin must add `?provider=<your plugin id>`.

[A small plugin that does both](../test/fixtures/geojson-borrower/index.js),
written from this page and importing nothing, is part of coastlines' tests.

## What draws it

No chart plotter that we know of reads this type by itself. Freeboard-SK
dropped custom resource types in 3.5.0.
