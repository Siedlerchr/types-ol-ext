const path = require('path')

const scriptTag = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi
const externalEntries = {
  'storymap/map.rlt2.html': 'map.rlt.js',
}

function scriptSource(attributes) {
  return attributes.match(/(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i)?.slice(1)
    .find(value => value !== undefined)
}

function isRuntimeScript(src) {
  return /(?:^|\/)openlayers\.org\/.*\/ol\.js$|^https?:\/\/cdn\.jsdelivr\.net\/npm\/ol@[^/]+\/dist\/ol\.js$|^(?:\.\.\/)+ol\/v[^/]+\/+ol\.js$|^(?:\.\.\/)+dist\/ol-ext(?:\.min)?\.js$|^\/v2\/polyfill\.min\.js$/i
    .test(src.split(/[?#]/)[0])
}

function isInlineEntry(code) {
  return /ol\.(?:Map|PerspectiveMap|ext)\b|ol\.layer\.Geoportail\.getCapabilities\(|MapIFrameAPI\.ready\(/.test(code)
}

function isExternalEntry(src, page) {
  const relative = src.replace(/^\.\//, '')
  return relative === path.posix.basename(page, '.html') + '.js'
    || relative === externalEntries[page]
}

function examplePages(args) {
  if (!args.length) throw new Error('Specify example paths relative to examples/, ending in .html.')
  const pages = args.map(arg => path.posix.normalize(arg.replace(/\\/g, '/')))
  if (pages.some(page => path.posix.isAbsolute(page) || page.startsWith('../')
    || /^[A-Za-z]:/.test(page) || path.posix.extname(page) !== '.html')) {
    throw new Error('Example paths must identify HTML files inside examples/.')
  }
  return [...new Set(pages)]
}

module.exports = {
  scriptTag,
  scriptSource,
  isRuntimeScript,
  isInlineEntry,
  isExternalEntry,
  examplePages,
}
