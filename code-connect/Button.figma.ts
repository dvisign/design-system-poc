// url=https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay-UI?node-id=19-128
// source=src/Button/index.tsx
// component=Button
import figma from 'figma'

const button = figma.selectedInstance
const variant = button.getEnum('variant', {
  primary: 'primary', secondary: 'secondary', neutral: 'neutral',
  success: 'success', danger: 'danger',
})
const size = button.getEnum('size', { md: 'md', sm: 'sm' })
const disabled = button.getEnum('disabled', { true: true, false: false })
const label = JSON.stringify(button.getString('label'))

// 숨긴 슬롯에는 마지막으로 선택한 아이콘이 남으므로 표시 여부를 먼저 확인한다.
function icon(side: 'leadingIcon' | 'trailingIcon') {
  if (!button.getBoolean(side === 'leadingIcon' ? 'showLeadingIcon' : 'showTrailingIcon')) return ''
  const instance = button.getInstanceSwap(side)
  if (instance?.type !== 'INSTANCE') return ''
  const names: Record<string, string> = {
    'Icon / Plus': 'plus', 'Icon / ArrowRight': 'arrowRight',
    'Icon / Check': 'check', 'Icon / Close': 'close',
    '2:64': 'plus', '2:68': 'arrowRight', '2:72': 'check', '3:76': 'close',
  }
  const name = names[instance.symbolId] ?? names[instance.name]
  return name ? ` ${side}="${name}"` : ''
}

export default {
  example: figma.code`<Button label={${label}} variant="${variant}" size="${size}"${disabled ? ' disabled' : ''}${icon('leadingIcon')}${icon('trailingIcon')} />`,
  imports: ['import { Button } from "@dvisign/relay-ui"'],
  id: 'relay-button',
  metadata: { nestable: true },
}
