// url=https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay-UI?node-id=45-238
// source=src/Checkbox/index.tsx
// component=Checkbox
import figma from 'figma'

const control = figma.selectedInstance
const label = JSON.stringify(control.getString('label'))
const checked = control.getEnum('checked', { false: false, true: true })
const disabled = control.getEnum('disabled', { false: false, true: true })

export default {
  example: figma.code`<Checkbox label={${label}}${checked ? ' defaultChecked' : ''}${disabled ? ' disabled' : ''} />`,
  imports: ['import { Checkbox } from "@dvisign/relay-ui"'],
  id: 'relay-checkbox',
  metadata: { nestable: true },
}
