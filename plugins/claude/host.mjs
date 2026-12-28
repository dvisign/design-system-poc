import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)
// gh performs the authentication and never returns its credential to Relay.
async function get(endpoint) {
  try {
    const {stdout} = await run('gh',['api','--hostname','github.com','--method','GET',endpoint],{
      windowsHide:true,timeout:20000,maxBuffer:5_000_000,env:{...process.env,GH_PROMPT_DISABLED:'1'}
    })
    return JSON.parse(stdout)
  } catch { throw Error('GitHub read failed. Check gh auth status and repository access.') }
}
const encode = encodeURIComponent
export async function github(tool,args={}) {
  if(tool==='get_user_login')return {login:(await get('user')).login}
  if(['list_repositories','search_installed_repositories_v2'].includes(tool)){
    const page=Number(args.page??(1+args.page_offset/50))
    if(!Number.isSafeInteger(page)||page<1)throw Error('Invalid page')
    const rows=args.query?(await get('search/repositories?per_page=50&page='+page+'&q='+encode(args.query+' user:'+(await get('user')).login))).items:
      await get('user/repos?per_page=50&page='+page)
    return {repositories:rows.map(r=>({repository_full_name:r.full_name,default_branch:r.default_branch}))}
  }
  const repo=args.repository_full_name??args.repo_full_name
  if(!/^[\w-]+\/[\w.-]+$/.test(repo)||/\/\.{1,2}$/.test(repo))throw Error('Invalid repository')
  const base='repos/'+repo
  if(tool==='get_repo')return {default_branch:(await get(base)).default_branch}
  if(tool==='fetch_commit')return {sha:(await get(base+'/commits/'+encode(args.commit_sha))).sha}
  if(tool==='fetch_file'){
    if(!/^[\w./-]+$/.test(args.path)||args.path.split('/').some(s=>!s||s==='.'||s==='..'))throw Error('Invalid Git path')
    const file=await get(base+'/contents/'+args.path+'?ref='+encode(args.ref))
    if(file.encoding!=='base64'||file.type!=='file')throw Error('Expected GitHub file')
    return {content:Buffer.from(file.content,'base64').toString('utf8')}
  }
  throw Error('Unsupported GitHub read')
}

// Only an OAuth credential issued for this client may be provisioned here.
// Never inspect another application's OAuth store or use a Code Connect PAT.
export function remote(request=fetch) {
  let session, seq=0, ready, version='2025-06-18'
  async function send(method,params,notify=false) {
    const token=process.env.RELAY_FIGMA_MCP_OAUTH_TOKEN
    if(!token||token.startsWith('figd_'))throw Error('Relay OAuth unavailable. Use Claude Figma MCP with relay_prepare_screen.')
    const id=notify?undefined:++seq
    const response=await request('https://mcp.figma.com/mcp',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(45000),
      headers:{Authorization:'Bearer '+token,Accept:'application/json, text/event-stream','Content-Type':'application/json',
        ...(method==='initialize'?{}:{'MCP-Protocol-Version':version}),...(session?{'Mcp-Session-Id':session}:{})},
      body:JSON.stringify({jsonrpc:'2.0',method,params,id})
    })
    if(!response.ok)throw Error('Figma MCP HTTP '+response.status)
    if(method==='initialize')session=response.headers.get('mcp-session-id')
    if(notify){await response.body?.cancel();return}
    const result=m=>{
      if(m.id!==id||m.error||m.result?.isError)throw Error('Figma MCP failed: '+(params.name??method))
      return m.result
    }
    if(!response.headers.get('content-type')?.includes('text/event-stream'))return result(await response.json())
    let buffer=''
    for await(const chunk of response.body.pipeThrough(new TextDecoderStream())){
      buffer+=chunk
      const events=buffer.split(/\r?\n\r?\n/)
      buffer=events.pop()
      for(const event of events){
        const text=event.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5)).join('\n')
        if(!text)continue
        const msg=JSON.parse(text)
        if(msg.id===id)return result(msg)
      }
    }
    throw Error('Figma MCP closed before response')
  }
  async function init(){
    const r=await send('initialize',{protocolVersion:version,capabilities:{},clientInfo:{name:'Relay Design Kit',version:'0.11.0'}})
    if(!['2025-03-26','2025-06-18','2025-11-25'].includes(r.protocolVersion))throw Error('Unsupported MCP protocol')
    version=r.protocolVersion
    await send('notifications/initialized',{},true)
  }
  return async(name,args={})=>{
    await (ready??=init())
    const r=await send('tools/call',{name,arguments:args})
    const value=r.structuredContent??r.content?.[0]?.text
    if(typeof value==='string')try{return JSON.parse(value)}catch{}
    return value
  }
}
export async function withHost(run){
  const f=remote()
  const services=[{name:'github',tools:{'github.get_user_login':{},'github.get_repo':{},'github.fetch_file':{}}}]
  if(process.env.RELAY_FIGMA_MCP_OAUTH_TOKEN)services.push({name:'figma',tools:{whoami:{},create_session:{},get_metadata:{},use_figma:{}}})
  return run(services,(server,tool,args)=>{
    if(server==='github')return github(tool.replace(/^github\./,''),args)
    if(server!=='figma')throw Error('Expected Relay Figma connection')
    return f(tool,args)
  })
}


export const fixedKit=false
export const manifestPath='./.claude-plugin/plugin.json'
export const profileName='connections.json'
export const gitServer='github'
export function figmaTool(invoke,connection){
  if(connection!=='figma')throw Error('Use relay_prepare_screen for Claude-managed OAuth')
  return (tool,args)=>invoke('figma',tool,args)
}
