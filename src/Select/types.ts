import type { ComponentPropsWithoutRef } from 'react'

export type SelectProps = Pick<ComponentPropsWithoutRef<'select'>,
  'id' | 'name' | 'disabled' | 'required' | 'onChange' | 'onBlur' | 'onFocus' | 'value' | 'defaultValue' | 'autoComplete'
> & {
  label: string
  error?: string
  placeholder?: string
  options: readonly { value: string; label: string; disabled?: boolean }[]
}
