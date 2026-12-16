import type { Meta, StoryObj } from '@storybook/react-vite'
import { Radio } from '.'

const meta = {
  title: 'Components/Radio', component: Radio,
  args: { label: 'Standard delivery' },
  decorators: [Story => <div style={{ maxWidth: 320 }}><Story /></div>],
} satisfies Meta<typeof Radio>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
export const Checked: Story = { args: { defaultChecked: true } }
export const DisabledChecked: Story = { args: { defaultChecked: true, disabled: true } }
export const Group: Story = {
  render: () => <fieldset><legend>Delivery</legend>
    <Radio name="delivery" value="standard" label="Standard" defaultChecked />
    <Radio name="delivery" value="express" label="Express" />
  </fieldset>,
}
