// url=https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay-UI?node-id=45-287
// source=src/Radio/index.tsx
// component=Radio
import figma from 'figma'

const control = figma.selectedInstance
const label = JSON.stringify(control.getString('label'))
const checked = control.getEnum('checked', { false: false, true: true })
const disabled = control.getEnum('disabled', { false: false, true: true })

export default {
  example: figma.code`<Radio label={${label}}${checked ? ' defaultChecked' : ''}${disabled ? ' disabled' : ''} />`,
  imports: ['import { Radio } from "@dvisign/relay-ui"'],
  id: 'relay-radio',
  metadata: { nestable: true },
}
