import { withHost, gitServer, figmaTool } from './host.mjs'
import { profile, target, fixedKit } from './profile.mjs'
import { detail } from './evidence.mjs'
import { verifyMappings } from './mappings.mjs'

const formNames = ['Button','Input','Textarea','Select','Checkbox','Radio']
const string = {type:'string',minLength:1,maxLength:240}
const theme = {type:'string',enum:['light','dark']}
const component = {type:'string',enum:formNames}
const props = {type:'object',properties:Object.fromEntries(
  ['label','variant','size','placeholder','value','defaultValue','error','checked','disabled'].map(k=>
    [k,['checked','disabled'].includes(k)?{type:'boolean'}:string])),additionalProperties:false}
const object = (properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
const control = object({component,props},['component','props'])
const spec = {title:string,theme,controls:{type:'array',minItems:1,maxItems:20,items:control}}
const tool = (name,description,fields={},required=[])=>({
  name:'relay_'+name,description,inputSchema:object(fields,required),
  annotations:{readOnlyHint:name!=='build_screen',destructiveHint:false},
})
export function screenTools(catalog){
  const queryComponent={type:'string',enum:Object.keys(catalog.components)}
  const expectedSha={type:'string',pattern:'^[a-f0-9]{40}$'}
  return [
  ...fixedKit?[]:[tool('prepare_screen','Prepare a read or write request for Claude Code’s authenticated Figma MCP. Does not execute or verify it.',{destination:string,...spec,verify:{type:'boolean'}},['destination','title','controls'])],
  tool('get_design_system','Call once per relevant component including tables, icons and already connected instances. First call relay_resolve_tokens and pass its SHA as expectedSha. Returns independent Git, Figma and mapping evidence.',{component:queryComponent,theme},['component']),
  tool('find_components','Always call first after status for design requests, including tables and icons. Search bundled names and props.',{query:string}),
  tool('resolve_props','Translate supported visual React props to Figma properties.',{component,props,theme},['component','props']),
  tool('resolve_tokens','Read theme colors from the authenticated Git branch.',{theme}),
  tool('check_sync','Check published Code Connect paths against the Git commit.',{}),
  tool('build_screen','Append one editable Relay form to an explicit project ID or Figma file URL. Requires verified Relay login.',{destination:string,...spec},['destination','title','controls']),
  tool('validate_screen','Read back a generated frame URL and compare instances and props with the requested form.',{destination:string,...spec},['destination','title','controls']),
  ].map(t=>{
    if(!['relay_find_components','relay_resolve_props'].includes(t.name))t.inputSchema.properties.expectedSha=expectedSha
    return t
  })
}

function check(schema,v) {
  if(schema.type==='object' && v && typeof v==='object' && !Array.isArray(v)){
    for(const key of schema.required??[]) if(!Object.hasOwn(v,key)) throw Error('Missing '+key)
    for(const [key,value] of Object.entries(v)){
      if(!Object.hasOwn(schema.properties,key)) throw Error('Unsupported field')
      check(schema.properties[key],value)
    }
    return
  }
  if(schema.type==='array' && Array.isArray(v) && v.length>=schema.minItems && v.length<=schema.maxItems)
    return v.forEach(item=>check(schema.items,item))
  if((schema.pattern&&!new RegExp(schema.pattern).test(v))||typeof v!==schema.type || (schema.enum && !schema.enum.includes(v)) ||
     (typeof v==='string' && (!v.trim() || v.length>240))) throw Error('Invalid Relay argument')
}

export function resolve({component:name,props:p},theme='light'){
  const {label,disabled=false}=p
  const allowed = name==='Button'?['variant','size']:['Radio','Checkbox'].includes(name)?['checked']:['value','defaultValue','placeholder','error']
  if(!label || Object.keys(p).some(k=>!['label','disabled',...allowed].includes(k))) throw Error('Check visual props for '+name+' including label')
  if(name==='Button'){
    const {variant='primary',size='md'}=p
    if(!['primary','secondary','neutral','success','danger'].includes(variant)||!['sm','md'].includes(size))throw Error('Invalid Button variant')
    return {variant,size,disabled:String(disabled),label,showLeadingIcon:false,showTrailingIcon:false}
  }
  if(allowed.includes('checked'))return {theme,checked:String(p.checked??false),disabled:String(disabled),label}
  const value=p.value??p.defaultValue
  if((p.value && p.defaultValue)||(p.error && (disabled||value))||(p.placeholder && (disabled||value)))throw Error('Conflicting field states')
  const state=disabled?'disabled':p.error?'error':value?'filled':'default'
  return {theme,state,label,...(value||disabled?{value:value??''}:{placeholder:p.placeholder??''}),...(p.error?{error:p.error}:{})}
}

// This function is serialized into Figma. Only data is passed in, never executable model output.
async function render(input){
  const {title,items,colors,verify,nodeId}=input
  // Claude-managed OAuth cannot be passed to another server. Resolve the
  // published component set in the destination before creating any layers.
  const sets={}
  for(const item of items){
    if(item.key)continue
    if(!sets[item.name])sets[item.name]=await figma.importComponentSetByKeyAsync(item.setKey)
    const master=sets[item.name].children.find(n=>n.type==='COMPONENT'&&n.variantProperties&&
      Object.entries(n.variantProperties).every(([k,v])=>item.props[k]===v))
    if(!master)throw Error('Missing variant '+item.name)
    item.key=master.key
  }
  const solid=hex=>({type:'SOLID',color:figma.util.rgb(hex)})
  const propsOf=instance=>Object.fromEntries(Object.entries(instance.componentProperties).map(([k,p])=>[k.split('#')[0],p.value]))
  if(verify){
    const root=await figma.getNodeByIdAsync(nodeId)
    if(!root||root.type!=='FRAME')throw Error('Expected a frame')
    const mismatches=[]
    if(root.name!==title||root.children[0]?.characters!==title||root.children.length!==items.length+1)mismatches.push('structure')
    if(root.fills[0]?.type!=='SOLID'||Object.entries(figma.util.rgb(colors.surface)).some(([k,v])=>Math.abs(root.fills[0].color[k]-v)>0.002))mismatches.push('surface')
    for(const [i,item] of items.entries()){
      const n=root.children[i+1]
      if(n?.type!=='INSTANCE'){mismatches.push(i+':missing');continue}
      const main=await n.getMainComponentAsync()
      if(!main?.remote||main.key!==item.key)mismatches.push(i+':origin')
      const actual=propsOf(n)
      for(const [k,v] of Object.entries(item.props))if(actual[k]!==v)mismatches.push(i+':'+k)
      if(n.x<0||n.x+n.width>root.width+1||n.y+n.height>root.height+1||n.y<root.children[i].y+root.children[i].height)mismatches.push(i+':layout')
    }
    return {nodeId,verified:!mismatches.length,mismatches,controls:items.length}
  }
  if(nodeId){
    let page=await figma.getNodeByIdAsync(nodeId)
    if(!page)throw Error('Destination not found')
    while(page&&page.type!=='PAGE')page=page.parent
    if(!page)throw Error('Missing page')
    await figma.setCurrentPageAsync(page)
  }
  const page=figma.currentPage
  const nextX=page.children.reduce((x,n)=>Math.max(x,n.x+n.width+100),0)
  const masters=[]
  for(const item of items)masters.push(await figma.importComponentByKeyAsync(item.key))
  const font={family:'Inter',style:'Bold'}
  await figma.loadFontAsync(font)
  const root=figma.createFrame()
  try{
    root.name=title
    root.x=nextX
    root.y=0
    root.layoutMode='VERTICAL'
    root.primaryAxisSizingMode='AUTO'
    root.counterAxisSizingMode='AUTO'
    root.paddingTop=root.paddingBottom=root.paddingLeft=root.paddingRight=28
    root.itemSpacing=20
    root.cornerRadius=16
    root.fills=[solid(colors.surface)]
    root.strokes=[solid(colors.border)]
    const heading=figma.createText()
    root.appendChild(heading)
    heading.fontName=font
    heading.fontSize=22
    heading.characters=title
    heading.fills=[solid(colors.text)]
    for(const [i,item] of items.entries()){
      const n=masters[i].createInstance()
      root.appendChild(n)
      const updates={}
      for(const [k,p] of Object.entries(n.componentProperties)){
        const key=k.split('#')[0]
        if(p.type!=='VARIANT'&&Object.hasOwnProperty.call(item.props,key))updates[k]=item.props[key]
      }
      n.setProperties(updates)
      if(item.name==='Button')n.layoutAlign='STRETCH'
    }
    return {nodeId:root.id,children:root.children.map(n=>n.id)}
  }catch(e){root.remove();throw e}
}

async function source(ids){
  const result={}
  for(const [name,id] of Object.entries(ids)){
    const set=await figma.getNodeByIdAsync(id)
    if(set?.type!=='COMPONENT_SET')throw Error('Missing component set')
    result[name]=set.children.map(n=>({key:n.key,variants:n.variantProperties}))
  }
  return result
}

// Published Relay set keys, scoped to the fixed library below. A change to
// the master set requires a fresh release, never a fallback to drawn shapes.
const published={
  Button:'19cb7deb069783c625fe406c6387fcdf3bcff6e5',
  Input:'878ae85883e094aad60a7c12c1994f6b97990aae',
  Textarea:'26e63e7e618d6c6caaca52d4aa1f1af25c875307',
  Select:'899bb9e87711b0b2df0baf7fc942ce8c622e93c8',
  Checkbox:'a5d3e95490b6ccb7b0206c3e55118b9c17f2ac7c',
  Radio:'15288d08f3b3c7894c58e6e78c9dc85b6d621eab',
}
async function prepare({cfg,read,sha,theme,controls,dest,title,verify,catalog}){
  if(!dest.fileKey)throw Error('Create the project file in Claude Figma MCP first, then supply its URL')
  if(verify&&!dest.nodeId)throw Error('Provide the created frame URL')
  const mappings=await Promise.all([...new Set(controls.map(c=>c.name))].map(async name=>{
    const {source,figma}=catalog.components[name]
    const lines=(await read('code-connect/'+name+'.figma.ts')).split(/\r?\n/)
    if(!['url='+figma,'component='+name,'source='+source].every(line=>lines.includes('// '+line)))
      throw Error('Git mapping changed for '+name)
    return {name,source,nodeId:new URL(figma).searchParams.get('node-id').replace('-',':'),setKey:published[name]}
  }))
  const {color}=JSON.parse(await read('tokens/'+theme+'.tokens.json'))
  const colors=Object.fromEntries(['surface','border','text'].map(k=>[k,color[k].$value.hex]))
  if(!Object.values(colors).every(v=>/^#[0-9a-f]{6}$/i.test(v)))throw Error('Invalid theme colors')
  const items=controls.map(c=>({...c,setKey:published[c.name]}))
  const data={title,items,colors,nodeId:dest.nodeId,verify}
  return {executed:false,sha,libraryKey:cfg.libraryKey,mappings,request:{
    fileKey:dest.fileKey,description:verify?'Check Relay form':'Append Relay form',
    code:'return await ('+render.toString()+')('+JSON.stringify(data)+')'}}
}
export async function screenCall(tool,args,catalog){
  check(screenTools(catalog).find(t=>t.name===tool).inputSchema,args)
  const {component,theme='light',title,destination}=args
  if(tool==='relay_find_components')return {snapshot:catalog.version,components:Object.entries(catalog.components)
    .filter(([n,c])=>[n,...Object.keys(c.props)].some(s=>s.toLowerCase().includes(args.query?.toLowerCase()??'')))
    .map(([name,c])=>({name,props:Object.keys(c.props),supported:formNames.includes(name),
      capabilities:{sourceRef:!!c.source,figmaRef:!!c.figma,resolveProps:formNames.includes(name),buildForm:formNames.includes(name)}}))}
  if(tool==='relay_resolve_props')return resolve(args,theme)
  const cfg=profile()
  if(!cfg)throw Error('Verify Relay connections first')
  const {libraryKey,repository,branch,figmaConnection,planKey}=cfg
  if(repository!=='dvisign/design-system-poc'||branch!=='main'||planKey!=='team::1304184307214263653'||
     new URL(catalog.components.Button.figma).pathname.split('/')[2]!==libraryKey)
    throw Error('Only the Relay UI source is supported')
  const dest=destination?target(destination.trim(),cfg):null
  const verify=tool==='relay_validate_screen'||args.verify===true
  if(verify&&!dest.nodeId)throw Error('Provide a frame URL')
  const controls=args.controls?.map(c=>({name:c.component,props:resolve(c,theme)}))
  return withHost(async(_,invoke)=>{
    const git=(tool,args)=>invoke(gitServer,'github.'+tool,args)
    if((await git('get_user_login')).login!==cfg.githubLogin)throw Error('GitHub account mismatch')
    const revision=async()=>{
      const commit=await git('fetch_commit',{repo_full_name:repository,commit_sha:branch})
      return commit.commit?.sha??commit.sha
    }
    const sha=await revision().catch(e=>{if(!component)throw e;return null})
    if(sha&&args.expectedSha&&args.expectedSha!==sha)throw Error('Git revision changed. Repeat discovery before continuing.')
    if(!(component&&sha===null)&&!/^[a-f0-9]{40}$/.test(sha))throw Error('Cannot pin Git revision')
    const read=async path=>{
      if(!sha)throw Error('Cannot pin Git revision')
      return (await git('fetch_file',{repository_full_name:repository,ref:sha,path})).content
    }
    const guardRevision=async()=>{if(await revision()!==sha)throw Error('Git revision changed. Repeat discovery before writing.')}
    if(tool==='relay_prepare_screen'){
      const request=await prepare({cfg,read,sha,theme,controls,dest,title,verify,catalog})
      await guardRevision()
      return request
    }
    if(component)return detail({name:component,entry:catalog.components[component],theme,sha,read,libraryKey,connect:async()=>{
      if(!fixedKit&&figmaConnection==='claude-figma')return {external:true,reason:'Read using authenticated Claude Figma MCP'}
      const request=figmaTool(invoke,figmaConnection)
      let info
      try{info=await request('whoami')}catch{return {reason:'Check Figma authentication'}}
      const account=info.whoami??info
      if(String(account.user_id)!==cfg.figmaUserId||!account.plans?.some(p=>p.key===planKey))throw Error('Figma account mismatch')
      const session=await request('create_session',{fileKey:libraryKey,description:'Inspect Relay component and mapping.'}).catch(()=>null)
      if(!session?.sessionId)return {reason:'Figma session unavailable'}
      const base={fileKey:libraryKey,sessionId:session.sessionId}
      return {
        inspect:(fn,id)=>request('use_figma',{...base,code:'return await ('+fn.toString()+')('+JSON.stringify(id)+')',skillNames:'figma-use',description:'Read Relay component structure'}),
        map:(nodeId,codeConnectLabel)=>request('get_code_connect_map',{...base,nodeId,codeConnectLabel}),
      }
    }})
    if(tool==='relay_resolve_tokens'){
      const {color}=JSON.parse(await read('tokens/'+theme+'.tokens.json'))
      return {sha,theme,colors:Object.fromEntries(Object.entries(color).map(([k,v])=>[k,v.$value.hex]))}
    }
    const f=figmaTool(invoke,figmaConnection)
    const info=await f('whoami')
    const user=info.whoami??info
    if(String(user.user_id)!==cfg.figmaUserId||!user.plans?.some(p=>p.key===planKey))throw Error('Figma account mismatch')
    const {sessionId}=await f('create_session',{fileKey:libraryKey,description:'Read Relay UI and verify the requested screen.'})
    if(!sessionId)throw Error('Missing Figma session')
    const map=(nodeId,codeConnectLabel)=>f('get_code_connect_map',{fileKey:libraryKey,nodeId,codeConnectLabel,sessionId})
    if(tool==='relay_check_sync')return {sha,...await verifyMappings({read,map,fileKey:libraryKey,repo:repository,catalog})}
    const colors=Object.fromEntries(Object.entries(JSON.parse(await read('tokens/'+theme+'.tokens.json')).color)
      .map(([k,v])=>[k,v.$value.hex]))
    const use=(fileKey,fn,data,write=false)=>f('use_figma',{fileKey,sessionId,
      description:write?'Append editable Relay form':'Inspect Relay components and screen properties',
      skillNames:write?'figma-use,figma-generate-design':'figma-use',
      code:'return await ('+fn.toString()+')('+JSON.stringify(data)+')'})
    const selected=[...new Set(controls.map(c=>c.name))]
    const entries=await Promise.all(selected.map(async name=>{
      const url=new URL(catalog.components[name].figma)
      const id=url.searchParams.get('node-id').replace('-',':')
      const [template,mapping]=await Promise.all([read('code-connect/'+name+'.figma.ts'),map(id,'React')])
      const path=catalog.components[name].source
      const mapped=Object.values(mapping).some(m=>m.componentName===name&&m.hasTemplate&&m.label==='React'&&m.source===path)
      const lines=template.split(/\r?\n/)
      if(!mapped||!['url='+url.href,'source='+path,'component='+name].every(line=>lines.includes('// '+line)))
        throw Error('Check Code Connect for '+name)
      return [name,id]
    }))
    const sets=await use(libraryKey,source,Object.fromEntries(entries))
    const items=controls.map(c=>{
      const variant=sets[c.name].find(v=>Object.entries(v.variants).every(([k,val])=>c.props[k]===val))
      if(!variant?.key)throw Error('Missing Relay variant '+c.name)
      return {...c,key:variant.key}
    })
    if(!verify)await guardRevision()
    let {fileKey,nodeId}=dest
    if(!fileKey){
      const created=await f('create_new_file',{...dest,fileName:title,editorType:'design'})
      fileKey=created.fileKey??created.file_key??created.key??JSON.stringify(created).match(/figma\.com\/design\/([a-zA-Z0-9]+)/)?.[1]
      if(!fileKey)throw Error('Inspect the newly created file before retrying')
    }
    if(!/^[a-zA-Z0-9]+$/.test(fileKey)||fileKey===libraryKey)throw Error('Protected file')
    const data={items,title,colors}
    const url=()=> 'https://www.figma.com/design/'+fileKey+'/Relay'+(nodeId?'?node-id='+nodeId.replace(':','-'):'')
    if(!verify){
      try{
        const created=await use(fileKey,render,{...data,nodeId},true)
        if(!created?.nodeId)throw Error('Missing node')
        nodeId=created.nodeId
      }catch{throw Error('Check destination before retrying '+url())}
    }
    try{
      const result=await use(fileKey,render,{...data,nodeId,verify:true})
      if(typeof result?.verified!=='boolean')throw Error('Invalid readback')
      return {url:url(),sha,...result}
    }catch{throw Error('Readback failed. Validate without creating another frame '+url())}
  })
}
