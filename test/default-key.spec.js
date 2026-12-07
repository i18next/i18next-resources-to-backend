import i18next from 'i18next'
import resourcesToBackend from '../index.js'
import should from 'should'

const read = (backend) => new Promise((resolve, reject) => {
  backend.read('en', 'errors', (err, data) => err ? reject(err) : resolve(data))
})

describe('a namespace with a top-level "default" key', () => {
  // what fetch(...).then((r) => r.json()) or JSON.parse(await readFile(...)) gives
  const errors = { default: 'Something went wrong', notFound: 'Page not found' }

  it('is kept as it is when a promise loader returns a plain object', async () => {
    const data = await read(resourcesToBackend(async () => JSON.parse(JSON.stringify(errors))))
    should(data).eql(errors)
  })

  it('is kept as it is when "default" holds an object', async () => {
    const nested = { default: { title: 'Error' }, notFound: 'Page not found' }
    const data = await read(resourcesToBackend(async () => JSON.parse(JSON.stringify(nested))))
    should(data).eql(nested)
  })

  it('can be translated with i18next', async () => {
    const i18n = i18next.createInstance()
    await i18n
      .use(resourcesToBackend(async () => JSON.parse(JSON.stringify(errors))))
      .init({ lng: 'en', fallbackLng: 'en', ns: ['errors'], defaultNS: 'errors' })
    i18n.t('notFound').should.equal('Page not found')
    i18n.t('default').should.equal('Something went wrong')
  })
})

describe('a module returned by the loader', () => {
  const errors = { default: 'Something went wrong', notFound: 'Page not found' }

  it('is unwrapped for a native ES module (import() of a JSON file)', async () => {
    const mod = await import(`data:text/javascript,export default ${encodeURIComponent(JSON.stringify(errors))}`)
    const data = await read(resourcesToBackend(() => Promise.resolve(mod)))
    should(data).eql(errors)
  })

  it('is unwrapped for a bundler namespace with named exports (webpack, Babel interop)', async () => {
    const json = { title: 'Error', notFound: 'Page not found' }
    const ns = { default: json, title: json.title, notFound: json.notFound }
    Object.defineProperty(ns, '__esModule', { value: true })
    const data = await read(resourcesToBackend(() => Promise.resolve(ns)))
    should(data).equal(json)
  })

  it('is unwrapped for a Babel interop namespace of a JSON file with a "default" key', async () => {
    // _interopRequireWildcard copies every key but "default", then sets default to the whole object
    const ns = { notFound: errors.notFound, default: errors }
    const data = await read(resourcesToBackend(() => Promise.resolve(ns)))
    should(data).equal(errors)
  })

  it('is unwrapped when __esModule is an enumerable key (loose Babel)', async () => {
    const json = { title: 'Error', notFound: 'Page not found' }
    const ns = { __esModule: true, default: json, title: json.title, notFound: json.notFound }
    const data = await read(resourcesToBackend(() => Promise.resolve(ns)))
    should(data).equal(json)
  })

  it('is unwrapped for a namespace of getters with another named export (esbuild, Bun)', async () => {
    const json = { title: 'Error' }
    const ns = {}
    Object.defineProperty(ns, 'default', { enumerable: true, get: () => json })
    Object.defineProperty(ns, 'formats', { enumerable: true, get: () => ['short'] })
    const data = await read(resourcesToBackend(() => Promise.resolve(ns)))
    should(data).equal(json)
  })

  it('is unwrapped for a frozen namespace with another named export (Rollup)', async () => {
    const json = { title: 'Error' }
    const ns = Object.freeze({ default: json, formats: ['short'] })
    const data = await read(resourcesToBackend(() => Promise.resolve(ns)))
    should(data).equal(json)
  })
})
