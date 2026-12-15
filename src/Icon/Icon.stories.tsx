import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon } from '.'

const meta = { title: 'Components/Icon', component: Icon, args: { name: 'plus' } } satisfies Meta<typeof Icon>
export default meta
export const Playground: StoryObj<typeof meta> = {}
export const All = () => (
  <div style={{ display: 'flex', gap: 32 }}>
    {(['plus', 'arrowRight', 'check', 'close'] as const).map((name, i) => (
      <div key={name} style={{ color: 'var(--relay-' + ['action','neutral','success','danger'][i] + ')' }}>
        <Icon name={name} size={32} /><div>{name}</div>
      </div>
    ))}
  </div>
)
