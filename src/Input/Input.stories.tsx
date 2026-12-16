import type { Meta, StoryObj } from '@storybook/react-vite'
import { Input } from '.'

const meta = {
  title: 'Components/Input', component: Input,
  args: { label: 'Project name', placeholder: 'Enter a project name' },
  decorators: [Story => <div style={{ maxWidth: 320 }}><Story /></div>],
} satisfies Meta<typeof Input>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
export const Filled: Story = { args: { defaultValue: 'Harbor East' } }
export const Error: Story = { args: { error: 'Enter a project name.' } }
