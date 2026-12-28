import { readFileSync } from 'node:fs'
import { generateKeyPairSync, privateDecrypt } from 'node:crypto'
import { verifyMappings } from './mappings.mjs'
import { withHost } from './host.mjs'
import { settingsResult, syncSettings, pending } from './settings.mjs'
import { save, schema, profile } from './profile.mjs'

const uri = 'ui://relay-design/connections-v3.html'
export const resource = { uri, name: 'Relay Design Kit', mimeType: 'text/html;profile=mcp-app' }
export function openResource() {
  return { ...resource, text: readFileSync(new URL('./connections.html', import.meta.url), 'utf8'),
    _meta: { ui: { csp: { connectDomains: [], resourceDomains: [] }, prefersBorder: false } } }
}
const empty = { type: 'object', properties: {}, additionalProperties: false }
const app = { ui: { visibility: ['app'] } }
// Each host surface discovers its own launcher. Both render the same form.
const entry = (type, visibility) => ({
  ui: { resourceUri: uri, visibility },
  'openai/ui': { entrypoints: [{ type }] },
})
const choice = { type: 'string', minLength: 1, maxLength: 120 }
const optionalText = maxLength => ({ type: 'string', maxLength })
// Only ciphertext crosses the app bridge. The key lives for this MCP process.
let keys
function publicKey() {
  keys ??= generateKeyPairSync('rsa', { modulusLength: 2048 })
  return keys.publicKey.export({format:'jwk'})
}
function openToken(box) {
  if (!box) return process.env.FIGMA_ACCESS_TOKEN
  try {
    return privateDecrypt({key: keys.privateKey, oaepHash:'sha256'}, Buffer.from(box, 'base64')).toString('utf8')
  } catch { throw Error('연결을 새로고침하고 토큰을 다시 입력하세요.') }
}
const action = (name, title, properties = {}, readOnlyHint = true) => ({
  name, title, description: title, _meta: app, annotations: { readOnlyHint },
  inputSchema: { ...empty, properties, required: Object.keys(properties) },
})
export const appTools = [
  { ...action('relay_connections', 'Relay Design Kit · 설정하기'), _meta: entry('global', ['app']) },
  // Keep the saved profile and account operations inside the app.
  { ...action('relay_setup', '설정하기'), description: 'Open the Relay Figma and GitHub connection form in Relay.',
    _meta: entry('thread', ['model', 'app']) },
  action('relay_preferences', '저장된 연결 설정 읽기'),
  action('relay_accounts', '사용 가능한 연결 조회'),
  action('relay_identity', 'Figma 계정과 팀 확인', { figma: choice }),
  action('relay_repositories', 'GitHub 저장소 목록', { login: choice, offset: choice, query: { type:'string', maxLength:120 } }),
  action('relay_folders', 'Figma 프로젝트와 원본 파일 목록', { figma: choice, user: choice, team: choice,
    folder: optionalText(40), box: optionalText(360) }),
  action('relay_connect', '원본 접근 확인 및 설정 저장', {
    figma: choice, user: choice, team: choice, library: { type: 'string', maxLength: 2048 },
    folder: optionalText(40), folderName: optionalText(512), fileName: optionalText(512),
    git: choice, login: choice, repository: { type: 'string', maxLength: 256 }, branch: { type: 'string', maxLength: 200 },
  }, false),
  action('relay_mapping_status', '저장된 디자인시스템의 Code Connect 확인'),
]
const need = (ok, reason) => { if (!ok) throw Error(reason) }
// Native settings actions display plain text. Account lookup runs only on request.
export function connectionSummary({ figma, login }) {
  const names = figma.map(item => item.name + (item.write ? '' : ' (읽기 전용)'))
  return ['Figma · ' + (names.join(', ') || '연결 없음'), 'GitHub · ' + (login || '로그인 필요')].join('\n')
}
function sources(data) {
  const figma = []
  const github = []
  for (const { name, tools } of data) {
    const prefix = ''
    if ((prefix || /figma/i.test(name)) && ['whoami','create_session','get_metadata'].every(k => tools[prefix + k])) {
      figma.push({ id: name, name: name, write: Boolean(tools[prefix + 'use_figma']) })
    }
    if (name === 'github' && ['get_user_login','get_repo','fetch_file'].every(k => tools['github.' + k])) github.push('github')
  }
  return { figma, github }
}
async function identity(invoke, server) {
  const request = (tool, args) => invoke(server, tool, args)
  const result = await request('whoami')
  const user = result.whoami ?? result
  const teams = (user.plans ?? []).filter(t => /^team::\d+$/.test(t.key)).map(t => ({ id: t.key, name: t.name }))
  need(user.user_id && teams.length, 'Figma 계정에 접근 가능한 팀이 없습니다.')
  return { request, account: { id: String(user.user_id), name: user.email || user.handle, teams } }
}
async function repositories(invoke, login, offset, query = '') {
  const git = (name, params = {}) => invoke('github', 'github.' + name, params)
  need(/^\d{1,8}$/.test(offset), '목록 위치를 확인하세요.')
  const current = await git('get_user_login')
  need(current.login === login, 'GitHub 계정이 변경됐습니다. 새로고침하세요.')
  const size = 50
  const { repositories: rows } = query
    ? await git('search_installed_repositories_v2', { query, limit: size, page: 1 + Math.floor(Number(offset) / size) })
    : await git('list_repositories', { page_size: size, page_offset: Number(offset) })
  need(Array.isArray(rows), 'GitHub 목록을 읽을 수 없습니다.')
  const items = rows.map(row => ({ name: row.repository_full_name, branch: row.default_branch || '' }))
    .filter(row => typeof row.name === 'string' && new RegExp(schema.properties.repository.pattern).test(row.name))
  return { items, next: rows.length === size ? String(Number(offset) + size) : '' }
}

// Figma MCP does not expose team folder enumeration. Only send the local
// read token to Figma, and match its owner to the selected MCP account first.
export async function folders({ user, team, folder }, token = process.env.FIGMA_ACCESS_TOKEN, request = fetch) {
  need(token, '프로젝트 목록용 Figma 인증이 없습니다. 토큰을 입력하세요.')
  need(/^team::\d+$/.test(team) && /^\d*$/.test(folder), '팀 또는 폴더 ID를 확인하세요.')
  const get = async path => {
    const res = await request('https://api.figma.com/' + path, {
      headers: { 'X-Figma-Token': token }, redirect: 'error', signal: AbortSignal.timeout(10000),
    }).catch(() => { throw Error('Figma 목록 서버에 연결할 수 없습니다.') })
    need(res.status !== 429, 'Figma 요청 한도에 도달했습니다. 잠시 후 시도하세요.')
    need(res.ok, 'Figma 목록 권한을 확인하세요 (current_user:read, folders:read).')
    return res.json()
  }
  need(String((await get('v1/me')).id) === user, '목록용 토큰과 선택한 Figma 계정이 다릅니다.')
  const base = folder ? 'v2/folders/' + folder : 'v2/teams/' + team.slice(6)
  const [children, content] = await Promise.all([get(base + '/folders'), folder ? get(base + '/files') : { files: [] }])
  need(Array.isArray(children.folders) && Array.isArray(content.files), 'Figma 목록 형식을 확인하세요.')
  return {
    folders: children.folders.filter(f => /^\d+$/.test(f.id)).map(f => ({ id: String(f.id), name: f.name })),
    files: content.files.filter(f => /^[a-zA-Z0-9]{10,64}$/.test(f.key)).map(f => ({ key: f.key, name: f.name })),
  }
}
export async function appCall(name, args, host = withHost, browse = folders) {
  const spec = appTools.find(t => t.name === name)?.inputSchema
  need(spec && args && !Array.isArray(args) && Object.keys(args).length === spec.required.length &&
    spec.required.every(k => typeof args[k] === 'string' && args[k].length <= spec.properties[k].maxLength), '입력 항목을 확인하세요.')
  if (name === 'relay_setup' || name === 'relay_connections') return {}
  if (name === 'relay_preferences') {
    const saved = profile()
    return { ...settingsResult('settings.read', {}).values, team: saved?.planKey ?? '',
      libraryFolder: saved && !pending() ? saved.libraryFolder : undefined }
  }
  return host(async (data, invoke) => {
    const available = sources(data)
    if (name === 'relay_accounts') {
      if (available.github.length) {
        try { available.login = (await invoke('github', 'github.get_user_login')).login }
        catch { available.github = [] }
      }
      if (available.login) {
        try { available.repos = await repositories(invoke, available.login, '0') }
        catch { available.repoError = '저장소 목록을 불러오지 못했습니다. 직접 입력하거나 새로고침하세요.' }
      }
      return available
    }
    if (name === 'relay_repositories') return repositories(invoke, args.login, args.offset, args.query.trim())
    if (name === 'relay_mapping_status') {
      const p = profile()
      need(p && !pending(), '원본을 먼저 연결하세요.')
      const server = p.figmaConnection
      need(available.figma.some(s => s.id === server) && available.github.includes(p.githubConnection), '저장된 연결을 확인하세요.')
      const {account, request} = await identity(invoke, server)
      const git = (tool, params) => invoke('github', 'github.' + tool, params)
      need(account.id === p.figmaUserId && account.teams.some(t => t.id === p.planKey) &&
        (await git('get_user_login', {})).login === p.githubLogin, '계정이 변경됐습니다. 연결을 확인하세요.')
      const {sessionId} = await request('create_session', {fileKey:p.libraryKey, description:'Read published Code Connect mappings.'})
      need(sessionId, 'Figma 세션을 확인하세요.')
      return verifyMappings({
        read: async path => (await git('fetch_file', {repository_full_name:p.repository, path, ref:p.branch})).content,
        search: query => git('search', {repository_name:p.repository, query, topn:30}),
        map: (nodeId, codeConnectLabel) => request('get_code_connect_map', {fileKey:p.libraryKey, sessionId, nodeId, codeConnectLabel}),
        fileKey:p.libraryKey, repo:p.repository,
      })
    }
    need(available.figma.some(s => s.id === args.figma), 'Figma MCP 연결을 확인하세요.')
    const { account, request } = await identity(invoke, args.figma)
    if (name === 'relay_identity') return { ...account, publicKey: publicKey(), hasToken: Boolean(process.env.FIGMA_ACCESS_TOKEN) }
    need(account.id === args.user && account.teams.some(t => t.id === args.team), '계정이 변경됐습니다. 연결을 새로고침하세요.')
    if (name === 'relay_folders') return browse(args, openToken(args.box))
    need(available.github.includes(args.git), 'GitHub CLI 연결을 확인하세요.')
    const url = new URL(args.library)
    const fileKey = url.pathname.match(/^\/design\/([a-zA-Z0-9]{10,64})(?:\/|$)/)?.[1]
    need(fileKey && url.protocol === 'https:' && ['figma.com','www.figma.com'].includes(url.host) &&
      !url.username && !url.password && !url.pathname.includes('/branch/'), 'Figma 디자인 원본 링크가 필요합니다.')
    const repo = args.repository.trim().replace(/^https:\/\/github\.com\//i, '').replace(/\/$/, '').replace(/\.git$/, '')
    const matches = (key, v) => new RegExp(schema.properties[key].pattern).test(v)
    need(matches('repository', repo) && !/\/\.{1,2}$/.test(repo), '저장소는 owner/repo 형식으로 입력하세요.')
    const git = (tool, params) => invoke('github', 'github.' + tool, params)
    const repository_full_name = repo
    const login = await git('get_user_login', {})
    need(login.login === args.login, 'GitHub 계정이 변경됐습니다. 연결을 새로고침하세요.')
    const [info, session] = await Promise.all([
      git('get_repo', { repository_full_name }),
      request('create_session', { fileKey, description: 'Verify design library read access for Relay settings.' }),
    ])
    const branch = args.branch.trim() || info.default_branch
    need(matches('branch', branch) && !branch.endsWith('/'), '브랜치 이름을 확인하세요.')
    need(session.sessionId, 'Figma 세션을 열 수 없습니다.')
    const [metadata, pkg] = await Promise.all([
      request('get_metadata', { fileKey, sessionId: session.sessionId }),
      git('fetch_file', { repository_full_name, path: 'package.json', ref: branch }),
    ])
    need(/<canvas\b|<page\b|<document\b|page id|top-level pages/i.test(JSON.stringify(metadata)), 'Figma 파일 내용을 확인할 수 없습니다.')
    const manifest = JSON.parse(pkg.content)
    need(typeof manifest?.name === 'string' && login.login, '루트 package.json의 패키지 이름을 확인하세요.')
    const saved = save({ figmaConnection: args.figma,
      ...(args.folder ? {libraryFolder:{id:args.folder,name:args.folderName,file:args.fileName}} : {}),
      figmaUserId: account.id, planKey: args.team, libraryKey: fileKey, githubConnection: args.git,
      githubLogin: login.login, repository: repo, branch })
    syncSettings(saved)
    return { login: login.login, branch, repository: repo, package: manifest.name, version: manifest.version ?? '', team: args.team }
  })
}
