// url=https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay-UI?node-id=45-114
// source=src/Textarea/index.tsx
// component=Textarea
import figma from 'figma'

const control = figma.selectedInstance
const label = JSON.stringify(control.getString('label'))
const state = control.getEnum('state', {
  default: 'default',
  focus: 'focus',
  error: 'error',
  disabled: 'disabled',
  filled: 'filled',
})
// Only emit text from visible slots. Focus and theme belong to the rendering context.
const populated = state === 'focus' || state === 'disabled' || state === 'filled'
const value = populated ? control.getString('value') : ''
const content = populated
  ? ' defaultValue={' + JSON.stringify(value) + '}'
  : ' placeholder={' + JSON.stringify(control.getString('placeholder')) + '}'
const error = state === 'error' ? ' error={' + JSON.stringify(control.getString('error')) + '}' : ''
const disabled = state === 'disabled'

export default {
  example: figma.code`<Textarea label={${label}}${content}${error}${disabled ? ' disabled' : ''} />`,
  imports: ['import { Textarea } from "@dvisign/relay-ui"'],
  id: 'relay-textarea',
  metadata: { nestable: true },
}
