import type { Meta, StoryObj } from '@storybook/react-vite'
import { Checkbox } from '.'

const meta = {
  title: 'Components/Checkbox', component: Checkbox,
  args: { label: 'Notify me' },
  decorators: [Story => <div style={{ maxWidth: 320 }}><Story /></div>],
} satisfies Meta<typeof Checkbox>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
export const Checked: Story = { args: { defaultChecked: true } }
export const DisabledChecked: Story = { args: { defaultChecked: true, disabled: true } }
