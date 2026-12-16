// url=https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay-UI?node-id=45-185
// source=src/Select/index.tsx
// component=Select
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
// Only the visible option is known. Replace the sample with application data.
const options = JSON.stringify(populated ? [{ label: value, value }] : [])

export default {
  example: figma.code`<Select label={${label}}${content}${error} options={${options}}${disabled ? ' disabled' : ''} />`,
  imports: ['import { Select } from "@dvisign/relay-ui"'],
  id: 'relay-select',
  metadata: { nestable: true },
}
