import type { ComponentPropsWithoutRef } from 'react'

export type CheckboxProps = Pick<ComponentPropsWithoutRef<'input'>,
  'id' | 'name' | 'disabled' | 'required' | 'onChange' | 'onBlur' | 'onFocus' | 'value' | 'checked' | 'defaultChecked'
> & {
  label: string
}
