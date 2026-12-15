import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { DataTable } from '.'
import type { Column } from './types'

const rows = ['Atlas Mobile', 'Field Notes', 'Orbit Studio', 'Relay Cloud', 'Signal', 'Vega'].map((id, i) => ({
  id, owner: ['Avery Lee', 'Jules Kim', 'Eli Park', 'Sam Chen', 'Alex Park', 'River Kim'][i],
  status: ['Active', 'Review', 'Draft'][i % 3], updated: [15, 9, 12, 4, 3, 1][i],
}))
type Project = typeof rows[number]
const columns: Column<Project>[] = [
  { key: 'project', header: 'Project', render: r => <strong>{r.id}</strong>, compare: (a, b) => a.id.localeCompare(b.id) },
  { key: 'owner', header: 'Owner', render: r => r.owner },
  { key: 'status', header: 'Status', render: r => {
    const tone = r.status === 'Active' ? 'success' : r.status === 'Review' ? 'warning' : 'neutral'
    return <span style={{ color: 'var(--relay-' + tone + ')' }}>● {r.status}</span>
  } },
  { key: 'updated', header: 'Updated', render: r => 'Dec ' + r.updated, compare: (a, b) => a.updated - b.updated },
]
const meta = {
  title: 'Components/DataTable', component: DataTable<Project>,
  args: { rows, columns, label: 'Projects' },
  argTypes: { columns: { control: false }, selection: { control: false } },
} satisfies Meta<typeof DataTable<Project>>
export default meta
export const Basic: StoryObj<typeof meta> = {}
export const Interactive: StoryObj<typeof meta> = {
  args: { pageSize: 4 },
  render: function Example(args) {
    const [ids, onChange] = useState(['Field Notes'])
    return <DataTable {...args} selection={{ ids, onChange }} />
  },
}
