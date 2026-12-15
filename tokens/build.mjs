import { readFileSync, writeFileSync } from 'node:fs'

// Figma가 읽는 sRGB 값을 기준으로 CSS를 만들고, 표기용 hex와의 불일치를 막는다.
const css = ['light', 'dark'].map(theme => {
  const path = new URL(`./${theme}.tokens.json`, import.meta.url)
  const { color } = JSON.parse(readFileSync(path, 'utf8'))
  const declarations = Object.entries(color).map(([name, { $value }]) => {
    const hex = '#' + $value.components.map(c => Math.round(c * 255).toString(16).padStart(2, '0')).join('')
    if ($value.colorSpace !== 'srgb' || $value.alpha !== 1 || $value.hex.toLowerCase() !== hex) {
      throw Error(`Invalid color in ${theme}/${name}`)
    }
    return `  --relay-${name}: ${hex};`
  })
  const root = theme === 'light' ? ':root, ' : ''
  return `${root}[data-theme="${theme}"] {\n${declarations.join('\n')}\n}`
})
writeFileSync(new URL('../src/theme.css', import.meta.url),
  '/* Generated from tokens/*.tokens.json by npm run tokens */\n' + css.join('\n\n') + '\n')
