import type { CSSProperties } from 'react'

export const root: CSSProperties = {
  overflowX: 'auto', borderRadius: 10, border: '1px solid var(--relay-border)',
  background: 'var(--relay-surface)', color: 'var(--relay-text)', font: '14px/20px Inter, sans-serif',
}
export const cell: CSSProperties = {
  height: 44, padding: '0 16px', borderBottom: '1px solid var(--relay-border)',
  textAlign: 'left', whiteSpace: 'nowrap',
}
export const control: CSSProperties = {
  font: 'inherit', background: 'transparent', color: 'inherit', border: 0, padding: 6,
}
export const footer: CSSProperties = {
  display: 'flex', gap: 12, padding: '6px 16px', alignItems: 'center',
  background: 'var(--relay-subtle)', justifyContent: 'flex-end',
}
