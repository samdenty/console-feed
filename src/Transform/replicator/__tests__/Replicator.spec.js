const vm = require('vm')
const fs = require('fs')
const ts = require('typescript')

const source = fs.readFileSync(require.resolve('../index.ts'), 'utf8')
const code = ts.transpile(source, { module: ts.ModuleKind.CommonJS })

function loadReplicator(setup = '') {
  const context = vm.createContext(
    { exports: {} },
    {
      codeGeneration: { strings: false, wasm: false },
    }
  )
  vm.runInContext('delete this.globalThis;' + setup, context)
  vm.runInContext(code, context)
  return (expression) => vm.runInContext(expression, context)
}

for (const alias of ['window', 'self', 'global', null]) {
  const environment = alias ? 'with only ' + alias : 'without global aliases'
  it('restores types without eval ' + environment, () => {
    const run = loadReplicator(alias ? 'this.' + alias + ' = this' : '')
    expect(run("'__consoleFeedGlobal__' in Object.prototype")).toBe(false)
    run(`
      const r = new exports.default()
      const data = [new TypeError('test'), new Uint8Array([42])]
      const result = r.decode(r.encode(data))
    `)
    expect(run('result[0] instanceof TypeError')).toBe(true)
    expect(run('result[1] instanceof Uint8Array')).toBe(true)
    expect(run('result[1][0]')).toBe(42)
  })
}

it('leaves existing prototype properties untouched', () => {
  const run = loadReplicator('Object.prototype.__consoleFeedGlobal__ = 42')
  expect(run('Object.prototype.__consoleFeedGlobal__')).toBe(42)
})

it('loads with a frozen prototype and no global aliases', () => {
  const run = loadReplicator('Object.freeze(Object.prototype)')
  expect(run('typeof exports.default')).toBe('function')
})
