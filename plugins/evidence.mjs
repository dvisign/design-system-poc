// Inspect the actual node, including single masters. Never assume a grid from its name.
export async function inspectComponent(id){
  const n=await figma.getNodeByIdAsync(id)
  if(!n)return {missing:true}
  const result={id:n.id,type:n.type,name:n.name}
  if(!['COMPONENT','COMPONENT_SET'].includes(n.type))return result
  result.key=n.key
  result.properties=n.componentPropertyDefinitions
  if(n.type==='COMPONENT_SET'){
    result.variants=n.children.map(v=>({key:v.key,variants:v.variantProperties}))
    return result
  }
  let budget=160
  const slots=[]
  function walk(node,depth){
    const row={type:node.type,name:node.name}
    if(node.type==='SLOT')slots.push(node.name)
    if(node.type==='TEXT')row.text=node.characters.slice(0,90)
    if('children' in node){
      row.childCount=node.children.length
      row.children=[]
      for(const child of node.children){
        if(depth>=6||budget--<=0){result.truncated=true;break}
        row.children.push(walk(child,depth+1))
      }
    }
    return row
  }
  result.structure=walk(n,0)
  result.slots=slots
  return result
}

const missing=reason=>({status:'missing',reason})
const unavailable=reason=>({status:'unavailable',reason})
const mismatch=reason=>({status:'mismatch',reason})
async function attempt(fn,reason){
  try{
    const value=await fn()
    if(value==null)return unavailable(reason)
    return {status:'verified',value}
  }catch{return unavailable(reason)}
}

export async function detail({name,entry,theme,sha,read,libraryKey,connect}){
  const nodeId=entry.figma?new URL(entry.figma).searchParams.get('node-id')?.replace('-',':'):null
  const source=entry.source?await attempt(()=>read(entry.source),'Git source unavailable'):missing('No source reference')
  const tokens=await attempt(async()=>{
    const {color}=JSON.parse(await read('tokens/'+theme+'.tokens.json'))
    return Object.fromEntries(Object.entries(color).map(([k,v])=>[k,v.$value.hex]))
  },'Git tokens unavailable')
  const templatePath='code-connect/'+name+'.figma.ts'
  const template=await attempt(()=>read(templatePath),'Cannot read '+templatePath)
  const code='return await ('+inspectComponent.toString()+')('+JSON.stringify(nodeId)+')'
  const out={component:name,sha,theme,libraryKey,nodeId,sourcePath:entry.source,source:source.value,
    colors:tokens.value,variableBindings:'unverified',evidence:{source:{status:source.status,reason:source.reason},
    tokens:{status:tokens.status,reason:tokens.reason}},observedAt:new Date().toISOString()}
  if(!sha)out.writeBlocked=true
  const e=out.evidence
  if(!nodeId){
    e.figma=missing('No Figma reference in catalog')
    e.mapping=unavailable('No Figma node to compare')
    return out
  }
  const api=await connect()
  if(api?.inspect){
    e.figma=await attempt(()=>api.inspect(inspectComponent,nodeId),'Figma node read failed')
    if(e.figma.value?.missing)e.figma=missing('Node not found')
    if(e.figma.value?.variants)out.variants=e.figma.value.variants
  }else{
    e.figma=unavailable(api.reason)
    if(!api.external)out.writeBlocked=true
    if(api.external)out.figmaRequest={fileKey:libraryKey,code,description:'Read component structure',nodeId,codeConnectLabel:'React'}
  }
  const published=api.map?await attempt(()=>api.map(nodeId,'React'),'Cannot read published mapping'):unavailable(api.reason)
  const matches=Object.values(published.value??{})
  const lines=template.value?.split(/\r?\n/)??[]
  const expected=['url='+entry.figma,'component='+name,'source='+entry.source]
  if(template.status==='verified'&&!expected.every(line=>lines.includes('// '+line)))e.mapping=mismatch('Git template references changed')
  else if(published.status!=='verified')e.mapping=unavailable(published.reason)
  else if(!matches.length)e.mapping=missing('No published React mapping returned')
  else if(matches.some(m=>m?.componentName===name&&m.source===entry.source&&m.hasTemplate===false))
    e.mapping=missing('Source link found without a Code Connect template')
  else if(!matches.some(m=>m?.componentName===name&&m.source===entry.source&&m.label==='React'&&m.hasTemplate===true))
    e.mapping=mismatch('React component, source, label or template differs')
  else e.mapping=template.status==='verified'?{status:'verified'}:unavailable(template.reason)
  e.mapping.templatePath=templatePath
  e.mapping.templateStatus=template.status
  return out
}
