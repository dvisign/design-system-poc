import type { CSSProperties } from 'react'
import '../theme.css'

export const base: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  gap: 8, border: 0, borderRadius: 8, font: '600 14px/20px Inter',
}

export const sizes = {
  sm: { padding: '6px 12px' },
  md: { padding: '10px 16px' },
}

export const variants = {
  primary: { color: 'var(--relay-on-solid)', background: 'var(--relay-action)' },
  neutral: { color: 'var(--relay-on-solid)', background: 'var(--relay-neutral)' },
  success: { color: 'var(--relay-on-solid)', background: 'var(--relay-success)' },
  danger: { color: 'var(--relay-on-solid)', background: 'var(--relay-danger)' },
  secondary: { color: 'var(--relay-on-action-soft)', background: 'var(--relay-action-soft)' },
}
