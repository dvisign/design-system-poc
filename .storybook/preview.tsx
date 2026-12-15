import type { Preview } from '@storybook/react-vite'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '../src/theme.css'

export default {
  tags: ['autodocs'],
  globalTypes: {
    theme: { toolbar: { icon: 'paintbrush', items: ['light', 'dark'], dynamicTitle: true } },
  },
  initialGlobals: { theme: 'light' },
  decorators: [(Story, { globals }) => (
    <div data-theme={globals.theme} style={{
      padding: 32, background: 'var(--relay-surface)', color: 'var(--relay-text)',
      font: '14px/20px Inter, sans-serif', colorScheme: globals.theme,
    }}><Story /></div>
  )],
} satisfies Preview
