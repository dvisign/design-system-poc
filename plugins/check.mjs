import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const calls = [
  ['initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'check', version: '1' } }],
  ['notifications/initialized'], ['tools/list'],
  ['tools/call', { name: 'relay_catalog' }],
  ['tools/call', { name: 'relay_tokens', arguments: { theme: 'dark' } }],
  ['tools/call', { name: 'relay_catalog', arguments: { component: '__proto__' } }],
]
const input = calls.map(([method, params], id) =>
  JSON.stringify({ jsonrpc: '2.0', id: id === 1 ? undefined : id, method, params })).join('\n') + '\n'

for (const host of ['claude', 'codex']) {
  const server = fileURLToPath(new URL('./out/' + host + '/server.mjs', import.meta.url))
  const { status, stderr, stdout } = spawnSync(process.execPath, [server], { input, encoding: 'utf8' })
  assert.equal(status, 0, stderr)
  const replies = stdout.trim().split('\n').map(line => JSON.parse(line))
  assert.deepEqual(replies.map(r => r.id), [0, 2, 3, 4, 5])
  assert.equal(replies[0].result.protocolVersion, '2025-06-18')
  const extension = replies[0].result.capabilities.experimental['openai/settings']
  assert.equal(replies[1].result.tools.length, host === 'codex' ? 18 : 26)
  const entry = replies[1].result.tools.find(t => t.name === 'relay_connections')
  assert.deepEqual(entry._meta['openai/ui'].entrypoints.map(e => e.type), ['global'])
  const setup = replies[1].result.tools.find(t => t.name === 'relay_setup')
  assert.equal(setup._meta.ui.resourceUri, entry._meta.ui.resourceUri)
  assert.deepEqual(setup._meta['openai/ui'].entrypoints, [{ type: 'thread' }])
  assert.deepEqual(setup._meta.ui.visibility, ['model', 'app'])
  const prefs = replies[1].result.tools.find(t => t.name === 'relay_preferences')
  if(host==='claude')assert.deepEqual(prefs._meta, { ui: { visibility: ['app'] } })
  assert.deepEqual(entry._meta.ui.visibility, ['app'])
  assert.equal(entry._meta.ui.resourceUri, host==='codex'?'ui://relay-design/status.html':'ui://relay-design/connections-v3.html')
  for (const name of [extension.readTool, extension.updateTool]) {
    assert(replies[1].result.tools.find(tool => tool.name === name)?.outputSchema.required.includes('values'))
  }
  const data = i => JSON.parse(replies[i].result.content[0].text).data
  const { Button, DataTable, Icon } = data(2)
  assert.equal(Button.props.variant.defaultExpression, "'primary'")
  assert.equal(Button.props.variant.choices.length, 5)
  assert.deepEqual(Button.props.leadingIcon.choices, Icon.props.name.choices)
  assert.equal(DataTable.props.columns.required, true)
  assert.deepEqual(Object.keys(data(3)), ['dark'])
  assert.match(data(3).dark.action, /^#[a-f0-9]{6}$/i)
  assert.equal(replies[4].error.code, -32602)

  console.log(host, 'stdio OK')
  // Isolate settings checks from real user profiles, including on Windows.
  const home = mkdtempSync(join(tmpdir(), 'relay-check-'))
  const env = { ...process.env, USERPROFILE: home, HOME: home }
  delete env.RELAY_FIGMA_MCP_OAUTH_TOKEN
  const call = (name, args = {}) => {
    const input = JSON.stringify({ jsonrpc: '2.0', method: 'tools/call', id: 1, params: { name, arguments: args } }) + '\n'
    const run = spawnSync(process.execPath, [server], { input, env, encoding: 'utf8' })
    assert.equal(run.status, 0, run.stderr)
    const result = JSON.parse(run.stdout).result
    return result.isError ? 'rejected' : result.structuredContent ?? JSON.parse(result.content[0].text)
  }
  const settings = { figmaConnection: 'figma', figmaUserId: '123', planKey: 'team::42',
    libraryKey: 'ExampleLibrary123', githubConnection: 'github', githubLogin: 'designer',
    repository: 'example/kit', branch: 'feature/kit' }
  assert.equal(call('relay_status'), null)
  const field = {component:'Input',props:{label:'Name',defaultValue:'Relay'}}
  assert.equal(call('relay_resolve_props',field).state,'filled')
  assert.equal(call('relay_resolve_props',{component:'Button',props:{label:'Save',disabled:true}}).disabled,'true')
  assert.equal(call('relay_resolve_props',{component:'Button',props:{label:'Save',variant:'invalid'}}),'rejected')
  assert.equal(call('relay_find_components',{query:'radio'}).components[0].name,'Radio')
  const found = call('relay_find_components').components
  const byName = name => found.find(c=>c.name===name)
  const allowed = tool => replies[1].result.tools.find(t=>t.name===tool).inputSchema.properties
  assert.deepEqual(allowed('relay_get_design_system').component.enum,found.map(c=>c.name))
  assert.deepEqual(byName('DataTable').capabilities,{sourceRef:true,figmaRef:true,resolveProps:false,buildForm:false})
  assert.equal(byName('Icon').capabilities.figmaRef,false)
  assert.equal(byName('DataTable').supported,false)
  const formNames = found.filter(c=>c.capabilities.buildForm).map(c=>c.name).sort()
  assert.equal(formNames.length,6)
  for(const tool of ['relay_build_screen','relay_validate_screen',...(host==='claude'?['relay_prepare_screen']:[])]){
    assert.deepEqual(allowed(tool).controls.items.properties.component.enum.sort(),formNames)
    assert(allowed(tool).expectedSha.pattern)
  }
  assert.equal(call('relay_resolve_props',{component:'Button',props:{label:'Upload',leadingIcon:'plus'}}),'rejected')
  assert.equal(call('relay_get_design_system',{component:'Icon',expectedSha:'main'}),'rejected')
  assert.equal(call('relay_build_screen',{destination:'123',title:'Demo',controls:[field]}),'rejected')
  assert.equal(call('relay_build_screen',{code:'return 1'}),'rejected')
  const read = () => call(extension.readTool)
  const edit = set => call(extension.updateTool, { set })
  const initial = read()
  assert.deepEqual(Object.keys(initial.schema.properties), Object.keys(initial.values))
  assert.equal(initial.layout[0].items[0].kind, 'tool')
  assert.equal(initial.layout[0].items[0].tool, setup.name)
  if(host==='codex'){
    assert.deepEqual(initial.values,{})
    assert.equal(edit({repository:'example/test'}),'rejected')
    assert.deepEqual(call(entry.name),{})
    assert.deepEqual(call(setup.name),{})
    assert(!replies[1].result.tools.some(t=>t.name==='relay_configure'))
    continue
  }
  assert.match(initial.layout[0].title, /미연결/)
  const lookup = replies[1].result.tools.find(t => t.name === initial.layout[0].items[1].tool)
  assert.equal(lookup.name, 'relay_list_connections')
  assert.equal(lookup.annotations.readOnlyHint, true)
  assert.deepEqual(call(setup.name), {})
  assert.deepEqual(call(entry.name), {})
  assert.equal(call(prefs.name).repository, '')
  assert.equal(call(setup.name, { repository: 'other/test' }), 'rejected')
  assert.equal(edit({ libraryUrl: 'https://www.figma.com/design/ExampleLibrary123/Kit?t=ignore' }).values.libraryUrl,
    'https://www.figma.com/design/ExampleLibrary123')
  assert.equal(edit({ repository: 'https://github.com/example/kit.git' }).values.repository, 'example/kit')
  assert.equal(read().values.libraryUrl, 'https://www.figma.com/design/ExampleLibrary123')
  assert.equal(edit({ projectId: '1' }), 'rejected')
  assert.equal(edit({ branch: 'main', libraryUrl: 'https://other.com/design/ExampleLibrary123' }), 'rejected')
  assert.equal(read().values.branch, '')
  assert.equal(call('relay_git_probe', { repository: 'example/..' }), 'rejected')
  assert.deepEqual(call('relay_configure', settings), settings)
  for (const extra of [{ projectId: '123' }, { token: 'invalid' }]) {
    assert.equal(call('relay_configure', { ...settings, ...extra }), 'rejected')
  }
  const resolve = destination => call('relay_target', { destination })
  assert.deepEqual(resolve('123'), { projectId: '123', planKey: 'team::42' })
  assert.deepEqual(resolve('https://www.figma.com/files/team/42/project/987'), { projectId: '987', planKey: 'team::42' })
  assert.deepEqual(resolve('https://figma.com/design/Other123?node-id=3-4'), { fileKey: 'Other123', nodeId: '3:4' })
  for (const url of ['https://figma.com/files/team/12/project/987', 'https://figma.com/design/ExampleLibrary123', 'https://other.com/design/Other123', '']) {
    assert.equal(resolve(url), 'rejected')
  }
  assert.match(read().layout[0].title, /설정 저장됨/)
  assert.deepEqual(call(entry.name), {})
  assert.deepEqual(call(setup.name), {})
  assert.equal(call(prefs.name).repository, settings.repository)
  assert(read().layout[0].items[0].description.includes(settings.repository))
  assert.deepEqual(call('relay_status'), settings)
  assert.equal(edit({ branch: 'main' }).values.githubLogin, 'designer')
  assert.equal(call('relay_status'), null)
  assert.match(read().layout[0].title, /변경사항 확인 필요/)
  assert.equal(resolve('123'), 'rejected')
  assert.deepEqual(call('relay_configure', { ...settings, branch: 'main' }), call('relay_status'))
  console.log(host, 'profile persistence and target checks OK')
}
