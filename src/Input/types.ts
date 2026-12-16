import type { ComponentPropsWithoutRef } from 'react'

export type InputProps = Pick<ComponentPropsWithoutRef<'input'>,
  'id' | 'name' | 'disabled' | 'required' | 'onChange' | 'onBlur' | 'onFocus' | 'value' | 'defaultValue' | 'autoComplete' | 'placeholder' | 'readOnly' | 'maxLength' | 'minLength' | 'min' | 'max' | 'step' | 'pattern' | 'inputMode'
> & {
  label: string
  error?: string
  type?: 'text' | 'email' | 'password' | 'search' | 'number' | 'tel' | 'url'
}
