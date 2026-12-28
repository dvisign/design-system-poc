import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = path => readFileSync(path, 'utf8')
const json = path => JSON.parse(read(path))
const { name, version } = json('package.json')
const config = ts.getParsedCommandLineOfConfigFile('tsconfig.json', { noEmit: true }, {
  ...ts.sys, onUnRecoverableConfigFileDiagnostic: error => { throw Error(error.messageText) },
})
const program = ts.createProgram(['src/index.ts'], config.options)
const checker = program.getTypeChecker()
const diagnostics = ts.getPreEmitDiagnostics(program)
if (diagnostics.length) throw Error(ts.formatDiagnostics(diagnostics, ts.createCompilerHost({})))

// Read the public parameter type and destructuring defaults without executing component code.
function contract(component) {
  const source = 'src/' + component + '/index.tsx'
  const fn = program.getSourceFile(source).statements.find(n =>
    ts.isFunctionDeclaration(n) && n.name?.text === component)
  const param = fn.parameters[0]
  const props = {}
  for (const symbol of checker.getTypeAtLocation(param).getProperties()) {
    const key = symbol.name
    const type = checker.getTypeOfSymbolAtLocation(symbol, param)
    const values = (type.isUnion() ? type.types : [type]).filter(t => !(t.flags & ts.TypeFlags.Undefined))
    const init = param.name.elements.find(e => e.name.getText() === key)?.initializer
    props[key] = {
      required: !(symbol.flags & ts.SymbolFlags.Optional),
      type: checker.typeToString(type, param, ts.TypeFormatFlags.NoTruncation),
      choices: values.every(t => t.isStringLiteral()) ? values.map(t => t.value) : undefined,
      defaultExpression: init?.getText(),
    }
  }
  return { source, props }
}
const buttonUrl = read('code-connect/Button.figma.ts').match(/^\/\/ url=(https:\/\/www\.figma\.com\/design\/\S+)/m)?.[1]
if (!buttonUrl) throw Error('Missing Button Code Connect URL')
const components = {
  Button: { ...contract('Button'), figma: buttonUrl, template: 'local', codeOnly: ['onClick'] },
  DataTable: { ...contract('DataTable'), figma: buttonUrl.split('?')[0] + '?node-id=1-12',
    limitation: 'Verify the original sample grid and exposed properties before mapping rows or columns.' },
  Icon: contract('Icon'),
}
// Source references help discovery, but do not imply library publication.
for (const [name, node] of Object.entries({
  Input: '45-59', Textarea: '45-114', Select: '45-185', Checkbox: '45-238', Radio: '45-287',
})) {
  components[name] = {
    ...contract(name),
    figma: buttonUrl.split('?')[0] + '?node-id=' + node,
    limitation: 'Verify library availability before use. Theme and focus are visual states, not React props.',
  }
}
const tokens = {}
for (const theme of ['light', 'dark']) {
  const { color } = json('tokens/' + theme + '.tokens.json')
  tokens[theme] = Object.fromEntries(Object.entries(color).map(([k, v]) => [k, v.$value.hex]))
}
for (const host of ['claude', 'codex']) {
  const dir = 'plugins/out/' + host
  mkdirSync(dir, { recursive: true })
  cpSync('plugins/' + host, dir, { recursive: true })
  cpSync('plugins/server.mjs', dir + '/server.mjs')
  cpSync('plugins/profile.mjs', dir + '/profile.mjs')
  cpSync('plugins/' + host + '/skills/setup/SKILL.md', dir + '/skills/setup/setup.md')
  const tar = (...args) => execFileSync('tar', args, { encoding: 'utf8' })
  if (host === 'claude') cpSync('plugins/settings.mjs', dir + '/settings.mjs')
  const app = ['connections.html', 'connections.mjs', 'host.mjs', 'mappings.mjs', 'screen.mjs', 'evidence.mjs']
  for (const file of app) if (host === 'claude' ? file !== 'host.mjs' : !file.startsWith('connections.')) cpSync('plugins/' + file, dir + '/' + file)
  const runtime = ['.mcp.json', 'server.mjs', 'profile.mjs', 'settings.mjs', 'catalog.json', ...app]
  const setup = ['skills/setup/SKILL.md', 'skills/setup/setup.md']
  const rules = read('docs/relay-ui/context.md').split('## 생성 규칙')[1]
  if (!rules) throw Error('Missing design rules')
  writeFileSync(dir + '/skills/' + (host === 'claude' ? 'design' : 'relay-design') + '/workflow.md', read('plugins/discovery.md') + '\n' + read(host === 'claude' ? 'plugins/claude/workflow.md' : 'plugins/run.md') + '\n' + rules.trim())
  writeFileSync(dir + '/catalog.json', JSON.stringify({ name, version, components, tokens }, null, 2))
  if (host === 'claude') {
    const version = json(dir + '/.claude-plugin/plugin.json').version
    const zip = 'plugins/out/relay-claude-' + version + '.zip'
    tar('-a', '-cf', zip, '-C', dir, ...runtime, ...setup, '.claude-plugin/plugin.json',
      'agents/figma-reader.md', 'skills/design/SKILL.md', 'skills/design/workflow.md', 'start.ps1')
    cpSync(zip, 'plugins/out/relay-claude.zip')
  }
  if (host === 'codex') {
    cpSync(dir + '/catalog.json', dir + '/skills/relay-design/catalog.json')
    cpSync(dir + '/skills', dir + '/.agents/skills', { recursive: true })
    // Keep a skills-only upload for clients that reject local MCP execution.
    const manifest = '.codex-plugin/plugin.json'
    const files = [manifest, ...runtime, ...setup, ...['SKILL.md', 'workflow.md', 'catalog.json'].map(f => 'skills/relay-design/' + f)]
    const zip = 'plugins/out/relay-codex.zip'
    tar('-a', '-cf', zip, '-C', dir, ...files)
    assert.deepEqual(tar('-tf', zip).trim().split(/\r?\n/).sort(), files.sort())
    const unpack = file => tar('-xOf', zip, file)
    const plugin = JSON.parse(unpack(manifest))
    assert.deepEqual(plugin, json('plugins/codex/' + manifest))
    assert.match(plugin.name, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.match(plugin.version, /^\d+\.\d+\.\d+$/)
    assert(plugin.description?.trim(), 'Missing description')
    assert(plugin.author?.name?.trim(), 'Missing author.name')
    assert.equal(plugin.skills, './skills')
    for (const key of ['displayName', 'shortDescription', 'longDescription', 'developerName', 'category']) {
      assert(plugin.interface?.[key]?.trim(), 'Missing interface.' + key)
    }
    assert.deepEqual(plugin.interface.capabilities, ['Read', 'Write'])
    assert.deepEqual(JSON.parse(unpack('skills/relay-design/catalog.json')), json(dir + '/catalog.json'))
    cpSync(zip, 'plugins/out/relay-codex-' + plugin.version + '.zip')
    // Opt-in private local source. No host settings are changed by the build.
    const local='plugins/out/relay-local'
    mkdirSync(local+'/.agents/plugins',{recursive:true})
    mkdirSync(local+'/plugins/relay',{recursive:true})
    writeFileSync(local+'/.agents/plugins/marketplace.json',JSON.stringify({
      name:'relay-local',interface:{displayName:'Relay Local'},
      plugins:[{name:plugin.name,source:{source:'local',path:'./plugins/relay'},
        policy:{installation:'AVAILABLE',authentication:'ON_INSTALL'},category:'Creativity'}]
    },null,2))
    tar('-xf',zip,'-C',local+'/plugins/relay')
    tar('-a','-cf','plugins/out/relay-codex-local-'+plugin.version+'.zip','-C',local,
      '.agents/plugins/marketplace.json',...files.map(f=>'plugins/relay/'+f))
    assert(!files.some(file => file.startsWith('welcome.')))
    assert.match(unpack('skills/setup/SKILL.md'), /relay_setup/)
    assert.equal(plugin.onboardingSkill, './skills/setup/SKILL.md')
    assert.equal(plugin.mcpServers, './.mcp.json')
    // Codex on Windows resolves an explicit relative cwd against the plugin root.
    // Substituting PLUGIN_ROOT in the test would hide startup error 267.
    assert.deepEqual(JSON.parse(unpack('.mcp.json')).mcpServers.relay, {
      type: 'stdio', command: 'node', args: ['./server.mjs'], cwd: '.',
    })
    const compat = 'plugins/out/skills-only'
    mkdirSync(compat + '/.codex-plugin', { recursive: true })
    const { mcpServers, ...skillsOnly } = plugin
    writeFileSync(compat + '/' + manifest, JSON.stringify(skillsOnly, null, 2))
    cpSync(dir + '/skills', compat + '/skills', { recursive: true })
    const fallback = 'plugins/out/relay-codex-skills-' + plugin.version + '.zip'
    tar('-a', '-cf', fallback, '-C', compat, manifest, ...files.filter(file => file.startsWith('skills/')))
    assert.deepEqual(JSON.parse(tar('-xOf', fallback, manifest)), skillsOnly)
    console.log('Codex ZIP verified:', plugin.name, plugin.version)
  }
}
