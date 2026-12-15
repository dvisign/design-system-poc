import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '.'

const icon = { control: 'select', options: [undefined, 'plus', 'arrowRight', 'check', 'close'] } as const
const meta = {
  title: 'Components/Button', component: Button,
  args: { label: 'Create' },
  argTypes: { leadingIcon: icon, trailingIcon: icon },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

// 생략 시의 동작은 Storybook이 덮어쓰지 않는다.
export const TextOnly: Story = {}
export const Leading: Story = { args: { leadingIcon: 'plus' } }
export const Trailing: Story = { args: { variant: 'neutral', trailingIcon: 'arrowRight' } }
export const Both: Story = { args: { leadingIcon: 'plus', trailingIcon: 'arrowRight' } }
export const Success: Story = { args: { variant: 'success', leadingIcon: 'check' } }
export const Danger: Story = { args: { variant: 'danger', leadingIcon: 'close' } }
export const Small: Story = { args: { size: 'sm' } }
export const Disabled: Story = { args: { disabled: true } }
export const Secondary: Story = { args: { variant: 'secondary' } }
