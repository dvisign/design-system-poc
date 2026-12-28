import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWrite, profile, schema } from './profile.mjs'

// Partial UI edits are preferences, not proof that an account can access a file.
const path = join(homedir(), '.relay-ui', 'preferences.json')
const field = (title, description, maxLength = 120) => ({ type: 'string', title, description, maxLength })
const properties = {
  figmaConnection: field('Figma 연결 이름', '앱에서 인증한 연결 이름을 입력하세요. 예: figma-personal'),
  libraryUrl: field('디자인시스템 원본 링크', 'Figma 디자인 파일 링크를 붙여넣으세요. 공유 매개변수는 저장하지 않습니다.', 2048),
  githubConnection: field('GitHub 연결', '앱 연결 이름 또는 GitHub CLI를 사용하려면 gh를 입력하세요.'),
  githubLogin: field('GitHub 계정', '사용할 로그인 이름입니다. 비워 두면 첫 작업에서 확인합니다.', 100),
  repository: field('디자인시스템 저장소', 'owner/repo 또는 GitHub 저장소 링크', 256),
  branch: field('브랜치', '비워 두면 저장소 기본 브랜치를 확인합니다.', 200),
}
const group = (title, ...keys) => ({ kind: 'group', title, items: keys.map(property => ({ kind: 'property', property })) })
function nativeLayout(current) {
  const saved = profile()
  const changed = JSON.stringify(current) !== JSON.stringify(fromProfile(saved))
  const state = changed ? '변경사항 확인 필요' : saved ? '설정 저장됨' : '미연결'
  const summary = saved && !changed
    ? [saved.figmaConnection, saved.planKey, saved.githubLogin, saved.repository, saved.branch].join(' · ')
    : 'Figma 팀과 GitHub 저장소를 선택하고 접근 권한을 확인하세요.'
  return [
    { kind: 'group', title: '디자인시스템 · ' + state, items: [
      { kind: 'tool', tool: 'relay_setup', description: summary },
      { kind: 'tool', tool: 'relay_list_connections', description: 'Figma 연결 목록과 현재 GitHub 로그인 계정을 조회합니다.' },
    ] },
    group('Figma', 'figmaConnection', 'libraryUrl'),
    group('GitHub', 'githubConnection', 'githubLogin', 'repository', 'branch'),
  ]
}
const object = { type: 'object' }
export const capability = { 'openai/settings': { readTool: 'settings.read', updateTool: 'settings.update' } }
export const settingsTools = [
  { name: 'settings.read', title: '연결 설정 조회', annotations: { readOnlyHint: true },
    inputSchema: { ...object, properties: {}, additionalProperties: false },
    outputSchema: { ...object, properties: { schema: object, values: object, layout: { type: 'array', items: object } }, required: ['schema','values'] } },
  { name: 'settings.update', title: '연결 설정 저장',
    inputSchema: { ...object, properties: { set: { ...object, properties, minProperties: 1, additionalProperties: false } },
      required: ['set'], additionalProperties: false },
    outputSchema: { ...object, properties: { values: object }, required: ['values'] } },
]
function clean(key, raw) {
  if (!Object.hasOwn(properties, key) || typeof raw !== 'string' || raw.length > properties[key].maxLength) throw Error('Invalid setting')
  let value = raw.trim()
  if (!value) return ''
  if (/^(figd_|github_pat_|gh[pousr]_)/i.test(value)) throw Error('Do not enter credentials')
  if (key === 'libraryUrl') {
    const url = new URL(value)
    const id = url.pathname.match(/^\/design\/([a-zA-Z0-9]{10,64})(?:\/|$)/)?.[1]
    if (url.protocol !== 'https:' || !['www.figma.com','figma.com'].includes(url.host) ||
        url.username || url.password || !id || url.pathname.includes('/branch/')) throw Error('Invalid Figma library URL')
    return 'https://www.figma.com/design/' + id
  }
  if (key === 'repository') value = value.replace(/^https:\/\/github\.com\//i, '').replace(/\/$/, '').replace(/\.git$/, '')
  if (!new RegExp(schema.properties[key].pattern).test(value) || /\/\.{1,2}$/.test(value) || value.endsWith('/')) throw Error('Invalid ' + key)
  return value
}
function fromProfile(p) {
  return Object.fromEntries(Object.keys(properties).map(key => [key, key === 'libraryUrl' && p
    ? 'https://www.figma.com/design/' + p.libraryKey : p?.[key] ?? '']))
}
function values() {
  const current = fromProfile(profile())
  try {
    const saved = JSON.parse(readFileSync(path, 'utf8'))
    for (const key of Object.keys(properties)) current[key] = clean(key, saved[key])
  } catch (e) { if (e.code !== 'ENOENT') throw e }
  return current
}
export function pending() {
  return JSON.stringify(values()) !== JSON.stringify(fromProfile(profile()))
}
export function syncSettings(p) { atomicWrite(path, fromProfile(p)) }
export function settingsResult(name, args) {
  const current = values()
  if (name === 'settings.read' && !Object.keys(args).length) {
    return { schema: { ...object, properties }, values: current, layout: nativeLayout(current) }
  }
  const changes = args.set
  if (name !== 'settings.update' || Object.keys(args).length !== 1 || !changes ||
      typeof changes !== 'object' || Array.isArray(changes) || !Object.keys(changes).length) throw Error('Invalid settings update')
  for (const [key, value] of Object.entries(changes)) current[key] = clean(key, value)
  atomicWrite(path, current)
  return { values: current }
}
