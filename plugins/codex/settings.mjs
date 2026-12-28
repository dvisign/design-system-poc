import { profile } from './profile.mjs'

export const capability={'openai/settings':{readTool:'settings.read',updateTool:'settings.update'}}
const empty={type:'object',properties:{},additionalProperties:false}
const object={type:'object'}
export const settingsTools=[
  {name:'settings.read',title:'연결 상태',annotations:{readOnlyHint:true},inputSchema:empty,
    outputSchema:{type:'object',properties:{schema:object,values:object,layout:{type:'array',items:object}},required:['schema','values']}},
  {name:'settings.update',title:'Relay 고정 설정',inputSchema:{type:'object',properties:{set:empty},required:['set'],additionalProperties:false},
    outputSchema:{type:'object',properties:{values:object},required:['values']}},
]
export function settingsResult(name,args){
  if(name==='settings.read'&&!Object.keys(args).length)return {schema:empty,values:{},layout:[
    {kind:'group',title:profile()?'Relay UI · 연결 기록 있음':'Relay UI · 연결 확인 필요',items:[
      {kind:'tool',tool:'relay_setup',description:'Figma와 GitHub 접근 및 매핑 상태 확인'},
      {kind:'tool',tool:'relay_list_connections',description:'계정과 원본 접근 권한 확인'},
    ]}]}
  if(name==='settings.update'&&args.set&&!Object.keys(args.set).length)return {values:{}}
  throw Error('고정된 디자인시스템입니다.')
}
export const pending=()=>false
export const syncSettings=()=>{}
