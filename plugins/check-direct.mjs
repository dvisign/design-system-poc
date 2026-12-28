// Exercise the actual archive with an isolated profile. No real Figma writes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Script} from 'node:vm'
const base=mkdtempSync(join(tmpdir(),'relay-direct-'))
const version=JSON.parse(readFileSync(new URL('./claude/.claude-plugin/plugin.json',import.meta.url))).version
const archive=resolve('plugins/out/relay-claude-'+version+'.zip')
execFileSync('tar',['-xf',archive,'-C',base])
const entries=execFileSync('tar',['-tf',archive],{encoding:'utf8'}).trim().split(/\r?\n/)
for(const file of entries)assert.doesNotMatch(readFileSync(join(base,file),'utf8'),/codex|app-server/i,file)
const {remote}=await import(pathToFileURL(join(base,'host.mjs')))
const env={...process.env,USERPROFILE:base,HOME:base}
delete env.RELAY_FIGMA_MCP_OAUTH_TOKEN
// An injected transport checks JSON/SSE framing only, never provider authentication.
process.env.RELAY_FIGMA_MCP_OAUTH_TOKEN='synthetic'
const events=[]
const f=remote(async(url,options)=>{
  assert.equal(url,'https://mcp.figma.com/mcp')
  const {id,method}=JSON.parse(options.body)
  events.push(method)
  if(method==='initialize')return Response.json({id,result:{protocolVersion:'2025-06-18'}},{headers:{'mcp-session-id':'example'}})
  assert.equal(options.headers['Mcp-Session-Id'],'example')
  if(!id)return new Response(null,{status:202})
  return new Response('data: '+JSON.stringify({id,result:{content:[{type:'text',text:'{"ok":true}'}]}})+'\r\n\r\n',{headers:{'Content-Type':'text/event-stream'}})
})
assert.deepEqual(await f('whoami'),{ok:true})
assert.deepEqual(events,['initialize','notifications/initialized','tools/call'])
console.log('Standalone archive and simulated HTTP/SSE OK')
if(process.argv.includes('--github')){
  const gh=execFileSync('where.exe',['gh.exe'],{encoding:'utf8'}).split(/\r?\n/)[0]
  env.PATH=dirname(gh)
  delete env.Path
  const args={destination:'https://www.figma.com/design/4BiQXCpQ0qxbdnyD4RXFEp/test?node-id=0-1',title:'Join workspace',controls:[
    {component:'Input',props:{label:'Name',placeholder:'Display name'}},
    {component:'Checkbox',props:{label:'Receive updates',checked:true}},
    {component:'Button',props:{label:'Join workspace'}}]}
  const call=(name,params={})=>{
    const input=JSON.stringify({id:1,jsonrpc:'2.0',method:'tools/call',params:{name,arguments:params}})+'\n'
    const r=JSON.parse(execFileSync(process.execPath,[join(base,'server.mjs')],{env,cwd:base,input,encoding:'utf8'})).result
    if(r.isError)throw Error(r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  const repository='dvisign/design-system-poc',branch='main'
  const {login,sha}=call('relay_git_probe',{repository,branch})
  assert.equal(call('relay_status'),null)
  call('relay_configure',{repository,branch,githubLogin:login,githubConnection:'gh',figmaConnection:'claude-figma',
    figmaUserId:'123',planKey:'team::1304184307214263653',libraryKey:'rrICI0vvl7U9BK1t04R9yY'})
  assert.throws(()=>call('relay_prepare_screen',{...args,destination:'https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay'}),/protected/)
  assert.throws(()=>call('relay_prepare_screen',{...args,expectedSha:'0'.repeat(40)}),/revision changed/)
  const dark=call('relay_resolve_tokens',{theme:'dark',expectedSha:sha})
  assert.equal(dark.sha,sha)
  for(const component of ['DataTable','Icon']){
    const r=call('relay_get_design_system',{component,theme:'dark',expectedSha:sha})
    assert.equal(r.evidence.source.status,'verified')
    assert.deepEqual(r.colors,dark.colors)
    assert.equal(r.evidence.figma.status,component==='Icon'?'missing':'unavailable')
    if(component==='DataTable')assert.equal(r.figmaRequest.nodeId,'1:12')
  }
  for(const verify of [false,true]){
    const r=call('relay_prepare_screen',{...args,verify})
    assert.equal(r.sha,sha)
    assert.equal(r.executed,false)
    assert.equal(r.mappings.length,3)
    assert.equal(r.request.fileKey,'4BiQXCpQ0qxbdnyD4RXFEp')
    new Script('(async()=>{'+r.request.code+'})')
    console.log(verify?'Validation prepared':'Creation prepared',r.sha,r.mappings.map(m=>m.name))
  }
}
