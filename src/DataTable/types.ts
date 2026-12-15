import type { ReactNode } from 'react'

export type Column<T> = {
  key: string
  header: string
  render: (row: T) => ReactNode
  compare?: (a: T, b: T) => number
}

export type DataTableProps<T extends { id: string }> = {
  label: string
  rows: readonly T[]
  columns: readonly Column<T>[]
  pageSize?: number
  selection?: {
    ids: readonly string[]
    onChange: (ids: string[]) => void
  }
}
