import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { homedir } from 'node:os'

// Reuse the user's host-managed OAuth sessions. No model turn, arbitrary command or credential export.
export async function withHost(run) {
  const child = spawn(process.platform === 'win32' ? 'codex.exe' : 'codex', ['app-server'], {
    cwd: homedir(), stdio: ['pipe','pipe','ignore'], windowsHide: true,
  })
  let seq = 0
  const pending = new Map()
  const fail = () => { for (const { reject } of pending.values()) reject(Error('Codex CLI 연결을 확인하세요.')) }
  child.on('error', fail)
  child.stdin.on('error', fail)
  child.on('exit', fail)
  const send = body => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...body }) + '\n')
  createInterface({ input: child.stdout }).on('line', line => {
    let msg
    try { msg = JSON.parse(line) } catch { return }
    if (msg.method) {
      if (msg.id != null) send({ id: msg.id, error: { code: -32601, message: 'Interactive approval unavailable' } })
      return
    }
    const task = pending.get(msg.id)
    if (task) {
      pending.delete(msg.id)
      if (msg.error) task.reject(Error(task.method + ' 호출 실패 (' + msg.error.code + ')'))
      else task.resolve(msg.result)
    }
  })
  const call = (method, params) => new Promise((resolve, reject) => {
    const id = ++seq
    pending.set(id, { method, resolve, reject })
    send({ id, method, params })
  })
  const timer = setTimeout(() => { fail(); child.kill() }, 48000)
  try {
    await call('initialize', { clientInfo: { name: 'relay_settings', version: '0.7.0' }, capabilities: { experimentalApi: true } })
    send({ method: 'initialized' })
    const { thread } = await call('thread/start', { ephemeral: true, cwd: homedir(), sandbox: 'read-only', approvalPolicy: 'never' })
    const threadId = thread.id
    const { data } = await call('mcpServerStatus/list', { threadId })
    const invoke = async (server, tool, args = {}) => {
      const value = await call('mcpServer/tool/call', { threadId, server, tool, arguments: args })
      if (value.isError) throw Error(tool + ' 접근 권한 또는 로그인을 확인하세요.')
      let result = value.structuredContent ?? value.content?.[0]?.text
      if (typeof result === 'string') try { result = JSON.parse(result) } catch {}
      return result
    }
    const readResource = (server, uri) => call('mcpServer/resource/read', { threadId, server, uri })
    return await run(data, invoke, readResource)
  } finally {
    clearTimeout(timer)
    child.stdin.end()
    child.kill()
  }
}

export const fixedKit=true
export const manifestPath='./.codex-plugin/plugin.json'
export const profileName='relay-codex.json'
export const gitServer='codex_apps'
export function figmaTool(invoke,connection){
  if(connection==='codex_apps.figma')return (tool,args)=>invoke('codex_apps','figma.'+tool,args)
  if(!/^figma(?:-personal)?$/.test(connection))throw Error('Unsupported Figma connection')
  return (tool,args)=>invoke(connection,tool,args)
}
