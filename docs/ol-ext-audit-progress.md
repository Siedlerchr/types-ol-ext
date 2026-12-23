# ol-ext 4.0.39 audit progress

Updated 2026-12-23. The declaration audit is complete within the documented scope. The audit plan is in `.scratch/to-plan/ol-ext-declaration-audit.md` and the module decisions, exclusions, findings and validation limits are in the [declaration audit](ol-ext-4.0.39-audit.md).

- Branch `audit/ol-ext-4.0.39`, draft PR https://github.com/Siedlerchr/types-ol-ext/pull/212. The audit uses ol-ext 4.0.39 and OpenLayers 10.11.0. The project release version was not changed.
- Controls, interactions, sources, geometry, rendering, styles, formats, overlays, legends, animations, inputs and utilities have module decisions recorded. Named exports, prototype extensions and option candidates were reconciled against the release, with private and excluded modules documented.
- The final integrated `make -f docs/audit-status.mk audit-verify` passed: `npm test` includes the full unsuppressed example compilation; `npm run lint` and `git diff --check` passed. A previous clean isolated `npm ci` installed TypeScript 5.9.3 and OpenLayers 10.11.0; dependencies have not changed since that check.
- Contour, StrokeImage and animation examples were exercised in Chrome. Upstream PR https://github.com/Viglino/ol-ext/pull/1194 contains the separately validated import and inheritance fixes; they are not part of release 4.0.39. ExportMap map export still has a compose-event context limitation.
- Known limits include missing `proj4` for InseeBin/DFCI, upstream import and runtime defects, FontSymbol fill/stroke nullability and prototype-augmentation constraints. Live services, many browser interactions and some rendering paths were not tested. See the detailed report for exact triggers, evidence and limitations.
- Preserve `.scratch/` and `.codegraph/`; they are intentionally untracked. Run `make -f docs/audit-status.mk audit-status` for this checkpoint and `make -f docs/audit-status.mk audit-plan` for the plan states.

## Example migration

The ol-ext `v4.0.39` tag contains 241 example HTML pages. The working tree
has 224 matching TypeScript entry points, including five uncommitted habitat,
land-cover and statistics ports. All 224 are served by the example server.
The [migration inventory](ol-ext-example-ports.md#remaining-examples) lists
the 17 unmatched pages. Of these, 13 use OpenLayers and ol-ext and still
need ports. Two standalone MapLibre demos, a bookmarklet and the superseded
Pirates demo account for the other four.

### Upstream issues found during the migration review

- The CarHab WFS, statistics WFS and as-yet-unported Geoportail WFS examples
  still reference legacy `wxs.ign.fr` WFS endpoints. Chrome confirmed DNS
  failures for that host on the CarHab WFS and statistics WFS ports. The
  standalone `layer/map.maplibre.gl.html` also uses that host for its style
  and imagery.
- `layer/map.layer.maplibre copy.html` defines its own layer and calls
  `ol.layer.Layer.call(this, options)`. That constructor call is
  incompatible with the OpenLayers 10 class. The copy exercises a distinct
  integration and needs a class-based port.
- `style/map.style.flowarrow.html` can dispatch its initial selection before
  the asynchronous CSV request fills the flow data. The port needs to
  trigger the initial selection after the data arrives.
- The legacy `map.pirate-old.html` references missing PirateMap assets in
  the release. The current Pirates example already has a TypeScript port.
