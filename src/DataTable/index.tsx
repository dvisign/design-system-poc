import { useState } from 'react'
import type { DataTableProps } from './types'
import { cell, control, footer, root } from './styles'

export function DataTable<T extends { id: string }>({
  label, rows, columns, pageSize, selection,
}: DataTableProps<T>) {
  const [sort, setSort] = useState({ key: '', descending: false })
  const [page, setPage] = useState(0)
  const compare = columns.find(c => c.key === sort.key)?.compare
  const ordered = compare
    ? [...rows].sort((a, b) => sort.descending ? compare(b, a) : compare(a, b))
    : rows
  const size = pageSize && Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : Math.max(1, rows.length)
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1))
  const start = current * size
  const visible = ordered.slice(start, start + size)
  const selected = new Set(selection?.ids)
  const count = visible.filter(row => selected.has(row.id)).length

  // 전체 선택은 현재 페이지에만 적용하고 다른 페이지의 선택은 보존한다.
  function toggle(target: readonly T[], checked: boolean) {
    const next = new Set(selected)
    for (const { id } of target) {
      if (checked) next.add(id)
      else next.delete(id)
    }
    selection?.onChange([...next])
  }

  return (
    <div style={root}>
      <table aria-label={label} style={{ width: '100%', borderCollapse: 'collapse', color: 'inherit' }}>
        <thead style={{ background: 'var(--relay-header)' }}>
          <tr>
            {selection && <th style={cell}>
              <input type="checkbox" aria-label="현재 페이지 전체 선택" disabled={!visible.length}
                checked={count > 0 && count === visible.length}
                ref={node => { if (node) node.indeterminate = count > 0 && count < visible.length }}
                onChange={e => toggle(visible, e.target.checked)} />
            </th>}
            {columns.map(c => (
              <th scope="col" style={cell} key={c.key}
                aria-sort={sort.key === c.key ? (sort.descending ? 'descending' : 'ascending') : undefined}>
                {c.compare ? <button type="button" style={{ ...control, paddingLeft: 0 }} onClick={() => {
                  setSort({ key: c.key, descending: sort.key === c.key && !sort.descending })
                  setPage(0)
                }}>{c.header} {sort.key !== c.key ? '↕' : sort.descending ? '↓' : '↑'}</button> : c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map(row => (
            <tr key={row.id} style={{ background: selected.has(row.id) ? 'var(--relay-action-soft)' : undefined }}>
              {selection && <td style={cell}>
                <input type="checkbox" aria-label={`${row.id} 선택`} checked={selected.has(row.id)}
                  onChange={e => toggle([row], e.target.checked)} />
              </td>}
              {columns.map(c => <td key={c.key} style={cell}>{c.render(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {(selection || pageSize) && <div style={footer}>
        {selection && <span style={{ marginRight: 'auto' }}>{selected.size} selected</span>}
        {pageSize && <>
          <span>{rows.length ? start + 1 : 0}–{start + visible.length} of {rows.length}</span>
          <button type="button" style={control} aria-label="이전 페이지" disabled={!current}
            onClick={() => setPage(current - 1)}>‹</button>
          <button type="button" style={control} aria-label="다음 페이지" disabled={start + size >= rows.length}
            onClick={() => setPage(current + 1)}>›</button>
        </>}
      </div>}
    </div>
  )
}
