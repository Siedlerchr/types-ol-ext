# Example migration tools

Run these commands from the repository root. Install dependencies with
`npm ci`, and clone ol-ext into `ol-ext/` with the `v4.0.39` tag available
locally. Serving also requires Git, `tar`, and Python 3.

## Find and port examples

```sh
python3 tools/example-migration/example-inventory.py
python3 tools/example-migration/example-inventory.py --update-status
```

The inventory matches upstream HTML paths to TypeScript paths in
`examples/`. It includes standalone demos and support pages. The
`--update-status` flag refreshes the generated list in
[docs/audit-status.mk](../../docs/audit-status.mk).

To seed a draft, pass the example HTML path relative to `examples/`.

```sh
npm run replace-examples -- storymap/map.rlt2.html
npm run copy-examples -- storymap/map.rlt2.html
```

`replace-examples` rewrites the selected files in the local ol-ext checkout
and creates adjacent `.js.bak` files. It extracts inline code or reads the
external entry script, including aliases such as RLT2's `map.rlt.js`.
`copy-examples` copies the backups into the matching TypeScript paths under
`examples/`. Both commands refuse to overwrite their outputs. Review
companion scripts and replace legacy globals with TypeScript imports before
building the draft.

## Build and verify

- `npm run build-examples` writes bundles to the local `ol-ext/examples/`
  checkout and pairs with the HTML changed by `replace-examples`.
- `npm run serve-examples` builds against HTML and assets from the release
  tag in a temporary directory. Set `PORT` to change the default port
  `8765` or `OL_EXT_TAG` to select another tag.
- With the server running, use the Air Chrome DevTools executable for
  startup checks. `--match` filters by path and can be repeated.

  ```sh
  python3 tools/example-migration/check-example-loads.py "<chrome-devtools-path>" --match /map.rlt
  ```

  Review console errors and remote requests after navigation. Exercise any
  relevant controls or exports in Chrome, then stop the server with Ctrl+C.
- `python3 tools/example-migration/check-wmts-tiles.py 6/32/22 12/2074/1409`
  reports HTTP responses for individual Geoportail tiles. Supply
  `--layer` or repeated `--matrix` arguments to override the defaults.

## Release packaging

The npm release is prepared in `npm/` from the declaration tree and package
metadata. This entire tooling directory is also excluded from a repository
root npm pack by its `.npmignore`.
