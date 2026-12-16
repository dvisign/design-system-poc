import type { Meta, StoryObj } from '@storybook/react-vite'
import { Select } from '.'

const meta = {
  title: 'Components/Select', component: Select,
  args: { label: 'Priority', placeholder: 'Select priority',
    options: [{ label: 'High', value: 'high' }, { label: 'Normal', value: 'normal' }] },
  decorators: [Story => <div style={{ maxWidth: 320 }}><Story /></div>],
} satisfies Meta<typeof Select>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
export const Filled: Story = { args: { defaultValue: 'high' } }
export const Error: Story = { args: { error: 'Select priority.' } }
