# ol-ext 4.0.39 audit progress

Updated 2026-12-23. The declaration audit is complete within the documented scope. The audit plan is in `.scratch/to-plan/ol-ext-declaration-audit.md` and the module decisions, exclusions, findings and validation limits are in the [declaration audit](ol-ext-4.0.39-audit.md).

- Branch `audit/ol-ext-4.0.39`, draft PR https://github.com/Siedlerchr/types-ol-ext/pull/212. The audit uses ol-ext 4.0.39 and OpenLayers 10.11.0. The project release version was not changed.
- Controls, interactions, sources, geometry, rendering, styles, formats, overlays, legends, animations, inputs and utilities have module decisions recorded. Named exports, prototype extensions and option candidates were reconciled against the release, with private and excluded modules documented.
- The final integrated `make -f docs/audit-status.mk audit-verify` passed: `npm test` includes the full unsuppressed example compilation; `npm run lint` and `git diff --check` passed. A previous clean isolated `npm ci` installed TypeScript 5.9.3 and OpenLayers 10.11.0; dependencies have not changed since that check.
- Contour, StrokeImage and animation examples were exercised in Chrome. The import and inheritance fixes merged upstream on 2026-11-14, including TinkerBell's filename casing. The npm release 4.0.39 still requires the TinkerBell webpack alias. ExportMap map export still has a compose-event context limitation. [Upstream PR #1194](https://github.com/Viglino/ol-ext/pull/1194)
- Known limits include missing `proj4` for InseeBin/DFCI, upstream import and runtime defects, FontSymbol fill/stroke nullability and prototype-augmentation constraints. Live services, many browser interactions and some rendering paths were not tested. See the detailed report for exact triggers, evidence and limitations.
- Preserve `.scratch/` and `.codegraph/`; they are intentionally untracked. Run `make -f docs/audit-status.mk audit-status` for this checkpoint and `make -f docs/audit-status.mk audit-plan` for the plan states.

## Example migration

The ol-ext `v4.0.39` tag contains 241 example HTML pages. The working tree
has 237 matching TypeScript entry points. The OpenLayers and ol-ext example
migration is complete. The [migration inventory](ol-ext-example-ports.md#pages-outside-the-migration)
lists the four pages outside its scope.

### Upstream issues found during the migration review

- The CarHab WFS, statistics WFS and as-yet-unported Geoportail WFS examples
  still reference legacy `wxs.ign.fr` WFS endpoints. Chrome confirmed DNS
  failures for that host on the CarHab WFS and statistics WFS ports. The
  standalone `layer/map.maplibre.gl.html` also uses that host for its style
  and imagery.
- `source/TileWFS` initializes the documented `featureLimit` but compares
  the cached feature count to `maxFeatures`, the per-request result limit.
  The declaration keeps both options. The release implementation prevents
  using them as independent limits.
- The Geoportail WFS example's default value omits the `key|type` separator
  that its source selection expects, so a first visit can query an empty
  type name. It also removes zero and false attribute values when asked
  to omit null values. The port reads the actual selection and preserves
  zero and false in exports.
- The vector-tile style editor loads the legacy OpenLayers 6 build and a
  global ol-mapbox-style adapter. The port uses the module adapter with the
  same OpenLayers classes as the other examples.
- The packaged `layer/Maplibre` module imports `maplibre-gl.js` and an
  unavailable named element helper, then calls the OpenLayers layer
  constructor as a function. The declaration now accepts the ordinary
  OpenLayers source used for attribution in the upstream example. The
  release still needs the implementation fixes tracked in
  [upstream PR #1194](https://github.com/Viglino/ol-ext/pull/1194).
  Both example ports use an example-local OpenLayers layer and the
  MapLibre 5 renderer so they can run against the audited release.
- `layer/map.layer.maplibre copy.html` defines its own layer and calls
  `ol.layer.Layer.call(this, options)`. That constructor call is
  incompatible with the OpenLayers 10 class. The copy exercises a distinct
  integration and needs a class-based port.
- `style/map.style.flowarrow.html` can dispatch its initial selection before
  the asynchronous CSV request fills the flow data. The port waits for the
  source features and the CSV before selecting the initial department.
- `storymap/map.control.timemap.html` adds DropFile as a control even
  though it is an interaction. Its playback stop condition also compares
  the current date against the same minimum date in opposite directions.
  The port registers the interaction and lets the playback button stop it.
- The GeoTIFF thumbnail example waits on `getView()`, which can stay pending
  when the OpenLayers source enters its error state. The port handles source
  errors and accepts full TIFF responses when the host lacks range support.
- `misc/map.awesome.gpp.html` requests its catalogue from `wxs.ign.fr` and
  retries the same randomly chosen candidate when a layer cannot serve the
  tile. The Géoplateforme catalogue lists zoom-specific matrix sets such as
  `PM_0_16`. The port checks the current catalogue and tries other compatible
  candidates at the requested resolution.
- `misc/map.georef2wmts.html` provides a file input with no change handler
  and defines a tile export function with no UI trigger. Replacing the
  image also writes directly to the source's private `_image` property.
  The port handles file input and drag-and-drop, creates a new GeoImage
  source, and exposes PNG tile export.
- The RLT2 and RLT3 scripts parse an absent saved position when their
  button is clicked before a map location is selected. An early WFS
  request failure can also leave their loading dialog open because the
  cleanup runs only after the image-loading loop. Both ports handle these
  paths and support cancelling the active request.
- RLT3 calls GeoTIFF's `readRGB()` and then treats the result as three
  planar channels. GeoTIFF returns interleaved RGB by default. The port
  explicitly requests interleaved data and converts it to canvas RGBA.
- The Geoportail loader reads `metakey` instead of `metaKey` in its
  freehand selection condition. Its Shannon helper also assigns to an
  undeclared `feature` variable. The port supports Ctrl and Command
  drag selection and keeps the Shannon calculation state local.
- `storymap/map.rlt.html` leaves its timeline playback timer running
  when the recording is stopped manually. Its 2016–2020 and 2021–2023
  WMTS capability records also reuse the 2011–2015 titles. The port stops
  playback with the recorder and labels both periods using their years.
- The legacy `map.pirate-old.html` references missing PirateMap assets in
  the release. The current Pirates example already has a TypeScript port.
