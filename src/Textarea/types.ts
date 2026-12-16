import type { ComponentPropsWithoutRef } from 'react'

export type TextareaProps = Pick<ComponentPropsWithoutRef<'textarea'>,
  'id' | 'name' | 'disabled' | 'required' | 'onChange' | 'onBlur' | 'onFocus' | 'value' | 'defaultValue' | 'autoComplete' | 'placeholder' | 'readOnly' | 'maxLength' | 'minLength' | 'rows'
> & {
  label: string
  error?: string
}
