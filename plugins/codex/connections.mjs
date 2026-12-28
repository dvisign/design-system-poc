import { readFileSync } from 'node:fs'
import { withHost } from './host.mjs'
import { save, profile } from './profile.mjs'
import { verifyMappings } from './mappings.mjs'

export const kit = {
  libraryKey:'rrICI0vvl7U9BK1t04R9yY', planKey:'team::1304184307214263653',
  repository:'dvisign/design-system-poc', branch:'main', githubConnection:'github',
}
export const resource = { uri:'ui://relay-design/status.html', name:'Relay Design Kit', mimeType:'text/html;profile=mcp-app' }
export function openResource() {
  return { ...resource, text:readFileSync(new URL('./connections.html',import.meta.url),'utf8'),
    _meta:{ui:{csp:{connectDomains:[],resourceDomains:[]},prefersBorder:false}} }
}
const action = (name,title,type) => ({
  name,title,description:title,annotations:{readOnlyHint:name!=='relay_verify'},
  inputSchema:{type:'object',properties:{},additionalProperties:false},
  _meta:{ui:{visibility:type==='thread'?['model','app']:['app'],...(type?{resourceUri:resource.uri}:{})},
    ...(type?{'openai/ui':{entrypoints:[{type}]}}:{})},
})
export const appTools = [
  action('relay_connections','Relay Design Kit · 연결 상태','global'),
  action('relay_setup','Relay 연결 확인','thread'),
  action('relay_verify','Relay 원본 접근 확인 및 로컬 연결 갱신'),
  action('relay_mapping_status','Code Connect 게시 상태 확인'),
]
export function connectionSummary(r) { return [r.figma.message,r.github.message].join('\n') }

async function inspect(data,invoke) {
  const {libraryKey:fileKey,planKey,repository,branch}=kit
  const git=(name,args={})=>invoke('codex_apps','github.'+name,args)
  const read=async path=>(await git('fetch_file',{repository_full_name:repository,ref:branch,path})).content
  async function github() {
    let login
    try {
      login=(await git('get_user_login')).login
      if(login && JSON.parse(await read('package.json')).name==='@dvisign/relay-ui')
        return {ok:true,login,message:login+' · '+repository+' / '+branch}
    } catch {}
    return {ok:false,message:login?login+' · 저장소 읽기 권한 또는 패키지를 확인하세요.':'Codex에서 GitHub에 로그인하세요.'}
  }
  async function figma() {
    const saved=profile()
    const previous=saved?.figmaConnection==='codex_apps.figma'?'codex_apps':saved?.figmaConnection
    const names=data.filter(s=>s.tools?.[s.name==='codex_apps'?'figma.whoami':'whoami'] && /figma|^codex_apps$/i.test(s.name)).map(s=>s.name)
    // Do not send the private file key to an account outside the source team.
    let teamFound=false
    for(const name of new Set([previous,'figma-personal',...names])){
      if(!names.includes(name))continue
      const request=(tool,args={})=>invoke(name,(name==='codex_apps'?'figma.':'')+tool,args)
      try{
        const info=await request('whoami')
        const user=info.whoami??info
        if(!user.user_id || !user.plans?.some(p=>p.key===planKey))continue
        teamFound=true
        const {sessionId}=await request('create_session',{fileKey,description:'Check Relay UI library access.'})
        if(!sessionId)continue
        const meta=await request('get_metadata',{fileKey,sessionId})
        if(!/<canvas\b|<page\b|<document\b|page id|top-level pages/i.test(JSON.stringify(meta)))continue
        return {ok:true,connection:name==='codex_apps'?'codex_apps.figma':name,user:String(user.user_id),
          message:(user.email||user.handle||name)+' · Relay UI',
          map:(nodeId,codeConnectLabel)=>request('get_code_connect_map',{nodeId,codeConnectLabel,fileKey,sessionId})}
      }catch{}
    }
    return {ok:false,message:teamFound?'Relay UI 원본 접근 권한을 확인하세요.':'Relay UI 팀에 접근 가능한 Figma 계정으로 연결하세요.'}
  }
  const [f,g]=await Promise.all([figma(),github()])
  const {map,...summary}=f
  return {figma:summary,github:g,map,read}
}

export async function appCall(name,args,host=withHost) {
  if(!args||Array.isArray(args)||Object.keys(args).length)throw Error('Invalid arguments')
  if(name==='relay_setup'||name==='relay_connections')return {}
  return host(async(data,invoke)=>{
    const {figma,github,map,read}=await inspect(data,invoke)
    const ready=figma.ok && github.ok
    if(name==='relay_accounts')return {figma,github}
    if(name==='relay_verify'){
      if(ready)save({...kit,figmaUserId:figma.user,figmaConnection:figma.connection,githubLogin:github.login})
      return {figma,github,ready}
    }
    if(name==='relay_mapping_status' && ready){
      const saved=profile()
      if(!saved||saved.figmaUserId!==figma.user||saved.githubLogin!==github.login)throw Error('연결을 다시 확인하세요.')
      return verifyMappings({read,map,fileKey:kit.libraryKey,repo:kit.repository})
    }
    throw Error('연결을 다시 확인하세요.')
  })
}
