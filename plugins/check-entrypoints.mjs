// Run against a disposable CODEX_HOME with the built plugin installed.
// Codex provides discovery, tools and resources. Chrome substitutes for the desktop renderer.
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { withHost } from './host.mjs'

assert(process.env.CODEX_HOME, 'Set CODEX_HOME to the isolated test installation')
const manifest = JSON.parse(readFileSync(new URL('./codex/.codex-plugin/plugin.json', import.meta.url)))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  process.env.USERPROFILE = process.env.HOME = mkdtempSync(join(tmpdir(), 'relay-fresh-'))
  await withHost(async (servers, invoke, readResource) => {
    const relay = servers.find(server => server.name === 'relay')
    assert.equal(relay?.serverInfo?.version, manifest.version)
    const surfaces = new Set()
    for (const tool of Object.values(relay.tools)) {
      const entries = tool._meta?.['openai/ui']?.entrypoints
      if (!entries) continue
      assert.equal(entries.length, 1)
      const surface = entries[0].type
      assert(!surfaces.has(surface))
      surfaces.add(surface)
      assert.equal(tool.name, surface === 'global' ? 'relay_connections' : 'relay_setup')
      assert.deepEqual(await invoke('relay', tool.name, {}), {})
      const { contents } = await readResource('relay', tool._meta.ui.resourceUri)
      assert.equal(contents[0].mimeType, 'text/html;profile=mcp-app')
      const page = await browser.newPage({ viewport: { width: surface === 'global' ? 920 : 390, height: 900 } })
      const calls = []
      await page.exposeFunction('bridge', async ({ method, params }) => {
        if (method === 'ui/initialize') return { protocolVersion: '2026-01-26', hostContext: {}, hostCapabilities: {} }
        assert.equal(method, 'tools/call')
        assert(['relay_verify', 'relay_mapping_status'].includes(params.name))
        calls.push(params.name)
        return { structuredContent: await invoke('relay', params.name, {}) }
      })
      await page.route('**/*', route => route.fulfill({
        contentType: 'text/html',
        body: '<style>body{margin:0}iframe{width:100%;height:100vh;border:0}</style><iframe sandbox="allow-scripts"></iframe>',
      }))
      await page.goto('https://relay.test/')
      await page.evaluate(html => {
        const frame = document.querySelector('iframe')
        window.addEventListener('message', async ({ source, data }) => {
          if (source !== frame.contentWindow || !data.id) return
          source.postMessage({ jsonrpc: '2.0', id: data.id, result: await window.bridge(data) }, '*')
        })
        frame.srcdoc = html
      }, contents[0].text)
      const form = page.frameLocator('iframe')
      await form.locator('#refresh:enabled').waitFor({ timeout: 65000 })
      for (const key of ['figma','github','cc','status']) {
        assert(await form.locator('#' + key).isVisible(), key)
      }
      assert.equal(calls[0],'relay_verify')
      assert.equal(await form.locator('input,select').count(),0)
      await page.screenshot({ path: 'plugins/out/relay-' + surface + '-entry.png' })
      console.log(manifest.version, surface, tool.name, 'settings form ready', calls)
      await page.close()
    }
    assert.deepEqual(surfaces, new Set(['global', 'thread']))
  })
} finally { await browser.close() }
