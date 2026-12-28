// Inspect parserless templates as text. Never execute code from the selected repo.
export async function verifyMappings({read, search, map, fileKey, repo, catalog}) {
  const candidates=Object.keys(catalog?.components??{})
  const verifiedComponents=[]
  const fail = reason => ({verified:false,verifiedComponents,unverifiedComponents:candidates, message:'Code Connect · ' + reason})
  let config
  try { config = JSON.parse(await read('figma.config.json')).codeConnect } catch {}
  if (!Array.isArray(config?.include)) return fail('figma.config.json 설정을 확인할 수 없습니다.')
  // Search only discovers paths. Re-read every candidate at the requested branch.
  const paths = new Set(config.include.filter(p => typeof p === 'string' && !p.includes('*')))
  const relay = repo.toLowerCase() === 'dvisign/design-system-poc'
  if (relay && config.include.includes('code-connect/**/*.figma.ts')) {
    for (const name of ['Button','Input','Textarea','Select','Checkbox','Radio']) paths.add('code-connect/'+name+'.figma.ts')
  } else {
    try {
      const { results } = await search(fileKey)
      for (const {path} of results) {
        if (config.include.some(p => typeof p === 'string' && p.endsWith('**/*.figma.ts') && path.startsWith(p.split('*')[0]))) paths.add(path)
      }
    } catch {}
  }
  const files = [...paths].filter(p => /^[\w/-]+\.figma\.ts$/.test(p)).slice(0,30)
  if (!files.length) return fail('선택한 저장소에서 매핑 경로를 찾지 못했습니다.')
  const checks = await Promise.all(files.map(async path => {
    try {
      const text = await read(path)
      const url = new URL(text.match(/^\/\/ url=(\S+)/m)?.[1])
      const name = text.match(/^\/\/ component=(\S+)/m)?.[1]
      const source = text.match(/^\/\/ source=(\S+)/m)?.[1]
      const node = url.searchParams.get('node-id')
      if (!['figma.com','www.figma.com'].includes(url.hostname) || url.pathname.split('/')[2] !== fileKey) return 'different'
      if (!name || !source || !/^\d+[:-]\d+$/.test(node)) return 'invalid'
      const label = config.label || 'React'
      const result = await map(node.replace('-', ':'), label)
      return Object.values(result).some(item => item?.componentName === name && item.source === source &&
        item.label === label && item.hasTemplate === true) ? 'matched' : 'unpublished'
    } catch { return 'unknown' }
  }))
  for(const [i,status] of checks.entries()){
    if(status==='matched')verifiedComponents.push(files[i].split('/').pop().replace('.figma.ts',''))
  }
  const unverifiedComponents=candidates.filter(name=>!verifiedComponents.includes(name))
  const count = checks.filter(v => v === 'matched').length
  if (!count && checks.includes('different')) return fail('매핑의 Figma 파일과 선택한 원본이 다릅니다.')
  if (!count) return fail('게시 매핑을 확인하지 못했습니다. 원본, 브랜치와 조회 권한을 확인하세요.')
  return {verifiedComponents,unverifiedComponents,verified:count === files.length, message:'Code Connect · 확인한 매핑 ' + count + '/' + files.length + '개 일치'}
}
