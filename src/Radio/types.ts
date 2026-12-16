import type { ComponentPropsWithoutRef } from 'react'

export type RadioProps = Pick<ComponentPropsWithoutRef<'input'>,
  'id' | 'name' | 'disabled' | 'required' | 'onChange' | 'onBlur' | 'onFocus' | 'value' | 'checked' | 'defaultChecked'
> & {
  label: string
}
