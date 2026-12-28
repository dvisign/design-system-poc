import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { readFileSync, mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

// Store identifiers only. OAuth stays with the selected host connections.
import {fixedKit,profileName} from './host.mjs'
export {fixedKit}
const path = join(homedir(), '.relay-ui', profileName)
const patterns = {
  figmaConnection: /^[\w.:-]{1,120}$/,
  figmaUserId: /^\d{1,32}$/,
  planKey: /^team::\d{1,32}$/,
  libraryKey: /^[a-zA-Z0-9]{10,64}$/,
  githubConnection: /^[\w.:-]{1,120}$/,
  githubLogin: /^[a-zA-Z0-9-]{1,100}$/,
  repository: /^[\w-]+\/[\w.-]+$/,
  branch: /^(?!.*\.\.)(?!.*\/\/)[\w][\w./-]{0,199}$/,
}
const fields = Object.keys(patterns)
// A library location is display metadata only. Never use it to resolve a destination.
const origin = {
  type: 'object', additionalProperties: false, required: ['id', 'name', 'file'],
  properties: { id: {type:'string',pattern:'^[0-9]{1,40}$'}, name: {type:'string',maxLength:512}, file: {type:'string',maxLength:512} },
}
export const schema = {
  type: 'object', additionalProperties: false, required: fields,
  properties: { ...Object.fromEntries(fields.map(k => [k, { type: 'string', pattern: patterns[k].source }])), libraryFolder: origin },
}
function validate(obj) {
  if (!obj || Object.keys(obj).length !== fields.length + Number(Object.hasOwn(obj, 'libraryFolder'))) throw Error('Expected connection fields only')
  if (Object.hasOwn(obj, 'libraryFolder')) {
    const f = obj.libraryFolder
    if (!f || Object.keys(f).length !== 3 || !origin.required.every(k => typeof f[k] === 'string' && f[k].length <= 512)
        || !/^\d{1,40}$/.test(f.id)) throw Error('Invalid library folder')
  }
  for (const key of fields) {
    if (typeof obj[key] !== 'string' || !patterns[key].test(obj[key])) throw Error('Invalid ' + key)
  }
  if (/\/\.{1,2}$/.test(obj.repository) || obj.branch.endsWith('/')) throw Error('Invalid repository or branch')
  return obj
}
export function profile() {
  try { return validate(JSON.parse(readFileSync(path, 'utf8'))) }
  catch (e) { if (e.code === 'ENOENT') return null; throw e }
}
export function save(input) {
  validate(input)
  atomicWrite(path, input)
  return profile()
}

export function atomicWrite(destination, input) {
  mkdirSync(dirname(destination), { recursive: true, mode: 0o700 })
  const temp = destination + '.' + randomUUID()
  writeFileSync(temp, JSON.stringify(input, null, 2), { mode: 0o600, flag: 'wx' })
  renameSync(temp, destination)
}

// Resolve only explicit targets. Do not inherit a previous project or default to drafts.
export function target(input, current) {
  if (!current) throw Error('Run setup first')
  if (/^\d+$/.test(input)) return { projectId: input, planKey: current.planKey }
  const url = new URL(input)
  if (!['www.figma.com','figma.com'].includes(url.hostname) || url.protocol !== 'https:' ||
      url.username || url.password || url.port) throw Error('Expected a Figma URL')
  const project = url.pathname.match(/^\/files\/(?:team\/)?(?:(\d+)\/)?project\/(\d+)(?:\/|$)/)
  if (project) {
    if (url.pathname.startsWith('/files/team/') && 'team::' + project[1] !== current.planKey) throw Error('Different team')
    return { projectId: project[2], planKey: current.planKey }
  }
  const fileKey = url.pathname.match(/^\/design\/([a-zA-Z0-9]+)(?:\/|$)/)?.[1]
  if (!fileKey || fileKey === current.libraryKey || url.pathname.includes('/branch/')) throw Error('Invalid or protected destination')
  const node = url.searchParams.get('node-id')
  if (node !== null && !/^\d+[:-]\d+$/.test(node)) throw Error('Invalid node')
  return { fileKey, nodeId: node?.replace('-', ':') ?? null }
}
