# TypeScript ol-ext examples

See the [example migration tools](../tools/example-migration/README.md) for
setup and commands to inventory, convert, build and test examples.
To port a page, use the same relative path under `examples/` with a
`.ts` extension. Import OpenLayers and ol-ext modules directly, and keep
shared utilities under `examples/.shared/`.

When the upstream HTML has inline event handlers, expose only the
functions used by those handlers on `window` or attach equivalent
listeners from the TypeScript entry. Use the temporary example server
during development to preserve the upstream checkout.

The [migration inventory and browser checks](../docs/ol-ext-example-ports.md)
track port coverage. The [audit progress](../docs/ol-ext-audit-progress.md)
records upstream issues.
