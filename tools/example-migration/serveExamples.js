const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync, spawn } = require('child_process')
const glob = require('glob')
const {
  scriptTag, scriptSource, isRuntimeScript, isInlineEntry, isExternalEntry,
} = require('./exampleScripts')

const root = path.resolve(__dirname, '../..')
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ol-ext-examples-'))
const upstream = path.join(root, 'ol-ext')
const tag = process.env.OL_EXT_TAG || 'v4.0.39'
const archive = execFileSync('git', ['-C', upstream, 'archive', tag, 'examples', 'dist'], {
  maxBuffer: 256 * 1024 * 1024,
})
execFileSync('tar', ['-xf', '-', '-C', temp], { input: archive })
fs.copyFileSync(path.join(root, 'node_modules/ol/ol.css'), path.join(temp, 'ol.css'))
fs.copyFileSync(path.join(root, 'node_modules/maplibre-gl/dist/maplibre-gl.css'), path.join(temp, 'maplibre-gl.css'))
const examples = glob.sync('examples/**/*.ts', { cwd: root })
const available = []
for (const example of examples) {
  const relative = example.replace(/\.ts$/, '.html')
  const htmlPath = path.join(temp, relative)
  if (!fs.existsSync(htmlPath)) {
    console.warn(`No ${tag} HTML found for ${example}; skipping`)
    continue
  }
  let replaced = false
  let html = fs.readFileSync(htmlPath, 'utf8')
  const portSource = fs.readFileSync(path.join(root, example), 'utf8')
  const bundleName = path.basename(example, '.ts') + '.js'
  const bundleScript = `<script src="${bundleName}"></script>`
  const usesPaintMap = portSource.includes('/.shared/paint')
  const usesMapLibreLayer = portSource.includes('/.shared/maplibre-layer')
  html = html.replace(scriptTag, (whole, attrs, body) => {
    const src = scriptSource(attrs)
    if (src) {
      if (isExternalEntry(src, relative.slice('examples/'.length))) {
        if (replaced) return ''
        replaced = true
        return bundleScript
      }
      if (usesPaintMap && (src === './paint.js' || /FileSaver(?:\.min)?\.js/i.test(src))) return ''
      if (isRuntimeScript(src)) return ''
      if (usesMapLibreLayer && /\/(?:maplibre-gl@|three@)/.test(src)) return ''
      // These ports import the corresponding ol-ext modules in their bundles.
      const bundledExtras = {
        'examples/layer/map.layer.geoportail.wfs.html': /FileSaver(?:\.min)?\.js/i,
        'examples/layer/map.layer.gppvtile.html': /\/(?:chroma\.min\.cjs|spectrum\.min\.js)/,
        'examples/misc/geoportail.loader.html': /(?:geoportail\.loader\.shannon\.js|FileSaver(?:\.min)?\.js)/i,
        'examples/storymap/geotiff.html': /\/npm\/geotiff$/,
        'examples/storymap/map.rlt2.html': /FileSaver(?:\.min)?\.js/i,
        'examples/storymap/map.rlt3.html': /(?:\/npm\/geotiff$|FileSaver(?:\.min)?\.js)/i,
        'examples/style/map.fontawesome.5.html': /\/FontAwesome(?:5)?Def\.js/i,
        'examples/filter/map.filter.texture.html': /\/TextureImage\.js/i,
        'examples/style/map.style.font.html': /\/(?:FontMaki(?:2)?Def|FontAwesomeDef)\.js/i,
        'examples/misc/map.control.cloud.html': /\/Cloud\.js/i,
      }
      if (/\/olms\.js$/.test(src) && portSource.includes("from 'ol-mapbox-style'")) return ''
      if (bundledExtras[relative]?.test(attrs)) return ''
      const fontDefinition = attrs.match(/\/dist\/extra\/(Font\w+Def)\.js/)
      if (fontDefinition && portSource.includes(`ol-ext/style/${fontDefinition[1]}`)) return ''
      if (/\/dist\/extra\/Exif2Geojson\.js/i.test(attrs) && portSource.includes('ol-ext/utils/Exif2Geojson')) return ''
      if (/\/jspdf[/.]/i.test(attrs) && portSource.includes('from \'jspdf\'')) return ''
      if (/\/jspdf[/.]/i.test(attrs) && portSource.includes('/.shared/print')) return ''
      if (/FileSaver(?:\.min)?\.js/i.test(attrs) && portSource.includes('/.shared/download')) return ''
      if (/\/webfont\.js/i.test(attrs) && portSource.includes('/.shared/font-awesome')) return ''
      if (src === './RoutingDSR.js' && portSource.includes('/.shared/routing-dsr')) return ''
      if (relative === 'examples/misc/map.iframe.html' && (/^\.\/api\//.test(src) || /\/extra\/IFrameAPI\.js$/.test(src))) return ''
      if (relative === 'examples/misc/map.iframe.api.html' && /\/extra\/MapIFrameAPI\.js$/.test(src)) return ''
      return whole
    }
    if (replaced && /WebFont\.load\(/.test(body) && portSource.includes('/.shared/font-awesome')) return ''
    if (isInlineEntry(body)
      || (usesPaintMap && /ol\.(?:source\.OilPainting|filter\.Pointillism)\b/.test(body))) {
      if (replaced) return ''
      replaced = true
      return bundleScript
    }
    return whole
  })
  if (!replaced) {
    console.warn(`Could not identify the main script in ${relative}; skipping`)
    continue
  }
  html = html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/ol@latest\/ol\.css|\.\.\/ol\/v[^/]+\/+ol\.css/g, '/ol.css')
  if (usesMapLibreLayer) {
    html = html.replace(/https:\/\/unpkg\.com\/maplibre-gl@[^/]+\/dist\/mapbox-gl\.css/g, '/maplibre-gl.css')
  }
  fs.writeFileSync(htmlPath, html)
  available.push(relative)
}
console.log('Building examples into', temp)
execFileSync(path.join(root, 'node_modules/.bin/webpack'), [
  '-c', path.join(__dirname, 'webpack.config.js'), '--output-path', path.join(temp, 'examples'),
], { cwd: root, stdio: 'inherit' })
const port = process.env.PORT || '8765'
console.log(`Available TypeScript examples (${tag}):`)
for (const example of available) console.log(`  http://localhost:${port}/${example.split('/').map(encodeURIComponent).join('/')}`)
console.log('Press Ctrl+C to stop')
const server = spawn('python3', ['-m', 'http.server', port, '--directory', temp], { stdio: 'inherit' })
server.on('exit', code => { process.exitCode = code || 0 })
