it('restores errors and typed arrays without globalThis or eval', () => {
  const descriptor = Object.getOwnPropertyDescriptor(window, 'globalThis')
  const originalEval = window.eval
  try {
    delete window.globalThis
    window.eval = () => {
      throw new Error('eval is disabled')
    }

    const Replicator = require('..').default
    const replicator = new Replicator()
    const encoded = replicator.encode([
      new TypeError('test'),
      new Uint8Array([42]),
    ])
    const [error, bytes] = replicator.decode(encoded)

    expect(error).toBeInstanceOf(TypeError)
    expect(bytes).toBeInstanceOf(Uint8Array)
    expect(bytes[0]).toBe(42)
  } finally {
    window.eval = originalEval
    if (descriptor) Object.defineProperty(window, 'globalThis', descriptor)
  }
})
