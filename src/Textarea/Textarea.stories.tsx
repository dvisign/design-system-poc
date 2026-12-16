import type { Meta, StoryObj } from '@storybook/react-vite'
import { Textarea } from '.'

const meta = {
  title: 'Components/Textarea', component: Textarea,
  args: { label: 'Description', placeholder: 'Add a description' },
  decorators: [Story => <div style={{ maxWidth: 320 }}><Story /></div>],
} satisfies Meta<typeof Textarea>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
export const Filled: Story = { args: { defaultValue: 'Review incoming shipments.' } }
export const Error: Story = { args: { error: 'Add a description.' } }
