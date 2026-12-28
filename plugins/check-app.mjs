import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const home = mkdtempSync(join(tmpdir(), 'relay-app-'))
const env = { ...process.env }
process.env.USERPROFILE = process.env.HOME = home
const { openResource, appCall, folders } = await import('./out/claude/connections.mjs')
const browse = (args, token = 'test') => folders(args, token, async (url, options) => {
  assert.equal(options.headers['X-Figma-Token'], 'test')
  return {
  ok: true, json: async () => ({
    'v1/me': { id: '113' },
    'v2/teams/77/folders': { folders: [{id:'81',name:'Design System'}] },
    'v2/folders/81/folders': { folders: [{id:'82',name:'Foundations'}] },
    'v2/folders/81/files': { files: [{key:'ExampleFile123',name:'Relay UI'}] },
  })[url.replace('https://api.figma.com/','')],
  }
})
await assert.rejects(browse({team:'team::77',user:'114',folder:''}), /계정이 다릅니다/)
await assert.rejects(folders({team:'team::77',user:'113',folder:''}, ''), /인증이 없습니다/)
const { profile, target } = await import('./out/claude/profile.mjs')
const services = [
  { name: 'figma-test', tools: { whoami: {}, create_session: {}, get_metadata: {}, use_figma: {} } },
  { name: 'github', tools: { 'github.get_user_login': {}, 'github.get_repo': {}, 'github.fetch_file': {} } },
]
const mock = async (server, name, args) => {
  if (name === 'github.fetch_file' && args.ref === 'missing') throw Error('Branch not found')
  if(name==='github.fetch_file' && args.path==='figma.config.json')return {content:JSON.stringify({codeConnect:{include:['code-connect/**/*.figma.ts']}})}
  if(name==='github.fetch_file' && args.path.endsWith('.figma.ts'))return {content:'// url=https://www.figma.com/design/ExampleFile123?node-id=1-2\n// component=Button\n// source=src/Button/index.tsx'}
  if(name==='get_code_connect_map')return {'1:2':{componentName:'Button',source:'src/Button/index.tsx',label:'React',hasTemplate:true}}
  return ({
    whoami: { whoami: { user_id: '113', email: 'designer@example.org', plans: [{ key: 'team::77', name: 'Design Team' }] } },
    create_session: { sessionId: 'sample' }, get_metadata: '<canvas/>',
    'github.get_user_login': { login: 'designer' }, 'github.get_repo': { default_branch: 'main' },
    'github.list_repositories': { repositories: Array.from({length:50}, (_,i)=>({repository_full_name:'test/repo-'+i,default_branch:'dev'})) },
    'github.search_installed_repositories_v2': { repositories: [{repository_full_name:'dvisign/design-system-poc',default_branch:'main'}] },
    'github.fetch_file': { content: JSON.stringify({ name: '@dvisign/relay-ui', version: '0.2.0' }) },
  })[name]
}
const browser = await chromium.launch({ channel: 'chrome', headless: true, env })
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 820 } })
  const { connectionSummary } = await import('./out/claude/connections.mjs')
  const list = await appCall('relay_accounts', {}, fn => fn(services, mock))
  assert.equal(connectionSummary(list), 'Figma · figma-test\nGitHub · designer')
  assert.equal(connectionSummary({ figma: [] }), 'Figma · 연결 없음\nGitHub · 로그인 필요')
  await page.exposeFunction('bridge', async ({ method, params }) => {
    if (method === 'ui/initialize') return { protocolVersion: '2026-01-26', hostContext: {}, hostCapabilities: {} }
    assert.equal(method, 'tools/call')
    if(params.name==='relay_folders')assert.equal(params.arguments.box.length,344)
    try {
      return { structuredContent: await appCall(params.name, params.arguments, fn => fn(services, mock), browse) }
    } catch (error) { return { isError: true, content: [{ text: error.message }] } }
  })
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{width:100%;height:100vh;border:0}</style><iframe sandbox="allow-scripts"></iframe>'}))
  await page.goto('https://relay.test/')
  await page.evaluate(html => {
    const frame = document.querySelector('iframe')
    window.addEventListener('message', async ({ data }) => {
      if (data.id) frame.contentWindow.postMessage({ jsonrpc: '2.0', id: data.id, result: await window.bridge(data) }, '*')
    })
    frame.srcdoc = html
  }, openResource().text)
  const frame = page.frameLocator('iframe')
  const choose = selector => frame.locator(selector)
  await choose('#figma').selectOption('figma-test')
  await choose('#token').fill('test')
  await choose('#browse').click()
  await choose('#project option[value="81"]').waitFor({state:'attached',timeout:4000})
  assert.equal(await choose('#token').inputValue(),'')
  await choose('#project').selectOption('81')
  await choose('#file').selectOption('ExampleFile123')
  assert.equal(await choose('#library').inputValue(), 'https://www.figma.com/design/ExampleFile123')
  assert.equal(await choose('#project option[value="82"]').textContent(), 'Design System / Foundations')
  await choose('#more').click()
  await choose('#repo').selectOption('test/repo-2')
  assert.equal(await choose('#branch').inputValue(), 'dev')
  await choose('#query').fill('design-system-poc')
  await choose('#query').press('Enter')
  await choose('#repo').selectOption('dvisign/design-system-poc')
  assert.equal(await choose('#branch').inputValue(), 'main')
  await page.emulateMedia({colorScheme:'dark'})
  await page.setViewportSize({width:900,height:1160})
  await page.screenshot({path:'plugins/out/relay-picker-preview.png',fullPage:true})
  await choose('#save').click()
  await choose('#status[data-kind="ok"]').waitFor({ timeout: 5000 })
  assert.equal(profile().repository, 'dvisign/design-system-poc')
  assert.equal(profile().libraryFolder.id,'81')
  assert(!Object.hasOwn(profile(),'box'))
  await choose('#check').click()
  await choose('#cc').filter({hasText:'6/6'}).waitFor({timeout:4000})
  assert.deepEqual(target('123', profile()), { planKey: 'team::77', projectId: '123' })
  await page.screenshot({ path: 'plugins/out/relay-app-preview.png' })
  await choose('#branch').fill('missing')
  await choose('#save').click()
  await choose('#status[data-kind="error"]').waitFor({ timeout: 5000 })
  assert.equal(profile().branch, 'main')
  await choose('#refresh').click()
  await choose('#save:enabled').waitFor()
  assert.equal(await choose('#branch').inputValue(), 'main')
  assert.equal(await choose('#project').inputValue(),'81')
  await page.setViewportSize({ width: 360, height: 740 })
  assert(await choose('body').evaluate(el => el.scrollWidth <= window.innerWidth))
  console.log('App iframe: connection, save, failure, recovery and narrow viewport OK')
} finally { await browser.close() }
