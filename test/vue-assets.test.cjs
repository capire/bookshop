const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')

const app = resolve(__dirname, '../app/vue')
const read = file => readFileSync(resolve(app, file), 'utf8')

test('CDN scripts and styles have exact versions, SRI, and anonymous CORS', () => {
  const html = read('index.html')
  const resources = [...html.matchAll(/<(?:script|link)\b[^>]*>/g)].map(match => match[0])
  const external = resources.filter(tag => /(?:src|href)="https:/.test(tag))
  assert.equal(external.length, 2)
  for (const tag of external) {
    assert.match(tag, /(?:src|href)="https:\/\/cdn\.jsdelivr\.net\/npm\/(?:vue|primitive-ui)@\d+\.\d+\.\d+\/dist\/[^"]+"/)
    assert.match(tag, /crossorigin="anonymous"/)
    const integrity = /integrity="sha384-([A-Za-z\d+/]{64})"/.exec(tag)
    assert.ok(integrity, tag)
    assert.equal(Buffer.from(integrity[1], 'base64').length, 48)
  }
  assert.doesNotMatch(read('app.js'), /\bfrom\s+["'](?:https?:|\/\/)/)
  assert.match(read('app.js'), /globalThis\.Vue/)
})

test('SPA CSP precedes resources and permits only the pinned CDN dependencies', () => {
  const html = read('index.html')
  const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)
  assert.ok(meta)
  assert.ok(meta.index < html.indexOf('<link'))
  assert.ok(meta.index < html.indexOf('<script'))
  const directives = Object.fromEntries(meta[1].split(';').map(directive => {
    const [name, ...sources] = directive.trim().split(/\s+/)
    return [name, sources]
  }))
  const script = /<script src="(https:[^"]+)"/.exec(html)[1]
  const style = /<link rel="stylesheet" href="(https:[^"]+)"/.exec(html)[1]
  assert.deepEqual(directives['script-src'], ["'self'", "'unsafe-eval'", script])
  assert.deepEqual(directives['style-src'], ["'self'", "'unsafe-inline'", style])
  for (const name of ['default-src', 'connect-src', 'form-action']) {
    assert.deepEqual(directives[name], ["'self'"])
  }
  for (const name of ['object-src', 'base-uri']) assert.deepEqual(directives[name], ["'none'"])
})
