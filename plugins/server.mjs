import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { execFileSync } from 'node:child_process'
import { screenTools, screenCall } from './screen.mjs'

import { fixedKit, profile, save, schema, target } from './profile.mjs'
import { capability, settingsTools, settingsResult, pending, syncSettings } from './settings.mjs'
import { appCall, appTools, connectionSummary, openResource, resource } from './connections.mjs'

const catalog = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url), 'utf8'))
const registry=screenTools(catalog)
const actions = [
  ...registry,
  ...appTools,
  ...settingsTools,
  { name: 'relay_list_connections', title: '사용 가능한 연결 보기', description: 'List available Figma connections and the active GitHub login without changing settings.',
    annotations: { readOnlyHint: true }, inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  ...fixedKit ? [] : [{ name: 'relay_git_probe', description: 'Check a selected GitHub repo and branch using the signed-in gh CLI. Use only when gh is selected.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: { repository: schema.properties.repository, branch: schema.properties.branch },
      required: ['repository'], additionalProperties: false } }],
  { name: 'relay_status', annotations:{readOnlyHint:true,destructiveHint:false}, description: 'Read saved identifiers. If null, follow setup instructions. Verify OAuth separately.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  ...fixedKit ? [] : [{ name: 'relay_configure', description: 'Save verified connection identifiers. No credentials or destination projects.',
    inputSchema: schema }],
  { name: 'relay_target', annotations:{readOnlyHint:true,destructiveHint:false}, description: 'Resolve a project ID or design URL for this request only.',
    inputSchema: { type: 'object', properties: { destination: { type: 'string' } }, required: ['destination'], additionalProperties: false } },
]
// Fixed GET endpoints only. Never pipe gh stderr or credentials to a model.
function probeGit(args) {
  const { repository, branch } = args
  if (!repository || Object.keys(args).some(key => !['repository', 'branch'].includes(key) ||
    typeof args[key] !== 'string' || !new RegExp(schema.properties[key].pattern).test(args[key])) ||
    /\/\.{1,2}$/.test(repository)) throw Error('Invalid GitHub repository or branch')
  const get = (endpoint, field) => {
    try {
      return execFileSync('gh', ['api', '--hostname', 'github.com', '--method', 'GET', endpoint, '--jq', field],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout: 12000 }).trim()
    } catch (e) {
      throw Error(e.code === 'ENOENT' ? 'Install GitHub CLI or select a GitHub connector' : 'Check gh login, repository access and branch')
    }
  }
  const login = get('user', '.login')
  const base = 'repos/' + repository
  const ref = branch || get(base, '.default_branch')
  const sha = get(base + '/branches/' + encodeURIComponent(ref), '.commit.sha')
  if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('Branch verification failed')
  return { login, repository, branch: ref, sha }
}
const tools = [
  ['relay_catalog', 'List Relay UI components, defaults, Figma references and local mapping limits.', 'component', catalog.components],
  ['relay_tokens', 'Get Relay UI color tokens for a theme.', 'theme', catalog.tokens],
]
import {manifestPath} from './host.mjs'
const serverVersion = JSON.parse(readFileSync(new URL(manifestPath,import.meta.url),'utf8')).version
const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
async function respond({ method, params }) {
  switch (method) {
    case 'initialize':
      return { result: {
        protocolVersion: versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: { tools: {}, resources: {}, experimental: capability }, serverInfo: { name: 'relay-ui', version: serverVersion },
      } }
    case 'ping': return { result: {} }
    case 'resources/list': return { result: { resources: [resource] } }
    case 'resources/read': return params?.uri === resource.uri || (fixedKit && ['ui://relay-design/connections-v1.html','ui://relay-design/connections-v2.html','ui://relay-design/connections-v3.html'].includes(params?.uri))
      ? { result: { contents: [{...openResource(),uri:params.uri}] } }
      : { error: { code: -32002, message: 'Resource not found' } }
    case 'resources/templates/list': return { result: { resourceTemplates: [] } }
    case 'tools/list':
      return { result: { tools: [...actions, ...tools.map(([name, description, key, data]) => ({
        name, description: "Offline snapshot only. " + description, annotations: { readOnlyHint: true },
        inputSchema: { type: 'object', properties: { [key]: { type: 'string', enum: Object.keys(data) } }, additionalProperties: false },
      }))] } }
    case 'tools/call': {
      const tool = tools.find(([name]) => name === params?.name)
      const args = params?.arguments ?? {}
      if (actions.some(action => action.name === params?.name)) {
        try {
          if (typeof args !== 'object' || Array.isArray(args)) throw Error('Invalid arguments')
          const count = Object.keys(args).length
          if (params.name === 'relay_list_connections' && !count) {
            return { result: { content: [{ type: 'text', text: connectionSummary(await appCall('relay_accounts', {})) }] } }
          }
          let value
          if (appTools.some(t => t.name === params.name)) {
            const structuredContent = await appCall(params.name, args)
            return { result: { content: [], structuredContent } }
          }
          if (params.name.startsWith('settings.')) {
            return { result: { content: [], structuredContent: settingsResult(params.name, args) } }
          }
          if (registry.some(t=>t.name===params.name)) {
            if (pending()) throw Error('Verify setup before using Relay')
            value = await screenCall(params.name,args,catalog)
          }
          else if (params.name === 'relay_git_probe') value = probeGit(args)
          else if (params.name === 'relay_status' && !count) {
            value = pending() ? null : profile()
          }
          else if (params.name === 'relay_configure') {
            value = save(args)
            syncSettings(value)
          }
          else if (params.name === 'relay_target' && count === 1 && typeof args.destination === 'string') {
            if (pending() || !profile()) throw Error('Setup required. Verify account first.')
            value = target(args.destination.trim(), profile())
          } else throw Error('Invalid arguments')
          return { result: { content: [{ type: 'text', text: JSON.stringify(value) }] } }
        } catch (error) {
          const message = error instanceof SyntaxError ? 'Invalid profile JSON' : error.code ?? error.message
          return { result: { isError: true, content: [{ type: 'text', text: message }] } }
        }
      }
      if (!tool || typeof args !== 'object' || Array.isArray(args) ||
          Object.keys(args).some(k => k !== tool[2] || typeof args[k] !== 'string' || !Object.hasOwn(tool[3], args[k]))) {
        return { error: { code: -32602, message: 'Unknown tool or invalid filter' } }
      }
      const [, , key, data] = tool
      const result = { package: catalog.name, version: catalog.version, snapshot: true,
        data: Object.hasOwn(args, key) ? { [args[key]]: data[args[key]] } : data }
      return { result: { content: [{ type: 'text', text: JSON.stringify(result) }] } }
    }
    default: return { error: { code: -32601, message: 'Method not found' } }
  }
}
for await (const line of createInterface({ input: process.stdin })) {
  let request
  try { request = JSON.parse(line) } catch {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }))
    continue
  }
  if (request?.id === undefined) continue
  console.log(JSON.stringify({ jsonrpc: '2.0', id: request.id, ...await respond(request) }))
}
