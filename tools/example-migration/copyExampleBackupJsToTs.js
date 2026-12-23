const fs = require('fs')
const path = require('path')
const { examplePages } = require('./exampleScripts')

const root = path.resolve(__dirname, '../..')

try {
  const plans = examplePages(process.argv.slice(2)).map(page => {
    const backup = path.join(root, 'ol-ext/examples', page.replace(/\.html$/, '.js.bak'))
    const target = path.join(root, 'examples', page.replace(/\.html$/, '.ts'))
    fs.accessSync(backup, fs.constants.R_OK)
    if (fs.existsSync(target)) throw new Error(`TypeScript example already exists at ${target}`)
    return { backup, target }
  })

  plans.forEach(({ backup, target }) => {
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(backup, target, fs.constants.COPYFILE_EXCL)
    console.log(`Created ${target}`)
  })
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
