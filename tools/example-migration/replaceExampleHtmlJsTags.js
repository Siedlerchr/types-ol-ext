const fs = require('fs')
const path = require('path')
const {
  scriptTag, scriptSource, isRuntimeScript, isInlineEntry, isExternalEntry, examplePages,
} = require('./exampleScripts')

const upstream = path.resolve(__dirname, '../../ol-ext/examples')

try {
  const plans = examplePages(process.argv.slice(2)).map(page => {
    const htmlPath = path.join(upstream, page)
    const backupPath = htmlPath.replace(/\.html$/, '.js.bak')
    if (fs.existsSync(backupPath)) throw new Error(`Backup already exists at ${backupPath}`)

    const html = fs.readFileSync(htmlPath, 'utf8')
    const entry = path.posix.basename(page, '.html') + '.js'
    const scripts = []
    const converted = html.replace(scriptTag, (original, attributes, code) => {
      const src = scriptSource(attributes)
      if (src && isRuntimeScript(src)) return ''
      if (src ? !isExternalEntry(src, page) : !isInlineEntry(code)) return original

      const source = src ? fs.readFileSync(path.join(path.dirname(htmlPath), src), 'utf8') : code
      scripts.push(source)
      return scripts.length === 1 ? `<script src="${entry}"></script>` : ''
    })
    if (!scripts.length) throw new Error(`No example entry script found in ${page}`)
    return {
      htmlPath, backupPath, converted, source: scripts.join('\n;\n'),
    }
  })

  plans.forEach(({
    htmlPath, backupPath, converted, source,
  }) => {
    fs.writeFileSync(backupPath, source, { flag: 'wx' })
    fs.writeFileSync(htmlPath, converted)
    console.log(`Prepared ${htmlPath}`)
  })
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
