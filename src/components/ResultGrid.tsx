import { memo, useRef } from 'react'
import { isNumericType } from '../core/chartSpec'
import { courseId } from '../course/entry'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { QueryResult } from '../core/arrowToRows'
import { formatCell } from '../core/arrowToRows'
import type { SortSpec } from '../core/resultQuery'

const ROW_H = 28
const COL_W = 160
const NUM_W = 56

export const ResultGrid = memo(function ResultGrid({
  result,
  sorts,
  rowOffset = 0,
  onToggleSort,
  onOpenFilter,
  filteredCols,
}: {
  result: QueryResult
  sorts: SortSpec[]
  rowOffset?: number
  onToggleSort?: (col: string, additive: boolean) => void
  onOpenFilter?: (col: string, rect: DOMRect) => void
  filteredCols?: string[]
}) {
  const parentRef = useRef<HTMLDivElement>(null)
  const { columns, rows } = result
  const filtered = new Set(filteredCols ?? [])
  // TanStack Virtual returns non-memoized fns; the hook is stable here. (known, accepted)
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_H,
    overscan: 12,
    useFlushSync: false, // React 19: silence flushSync-in-lifecycle warning
  })
  const gridW = courseId === null
    ? NUM_W + columns.length * COL_W
    : `max(100%, 40px + ${columns.length} * clamp(118px, 16vw, 160px))`
  const sortIndex = (name: string) => sorts.findIndex((s) => s.col === name)

  return (
    <div className="grid-scroll" ref={parentRef}>
      <div className="grid-head" style={{ width: gridW }}>
        <div className="grid-cell grid-th grid-num" style={{ width: NUM_W }}>№</div>
        {columns.map((c) => {
          const si = sortIndex(c.name)
          const dir = si >= 0 ? sorts[si].dir : null
          return (
            <div
              className="grid-cell grid-th"
              data-numeric={courseId !== null && isNumericType(c.type) ? '' : undefined}
              key={c.name}
              style={{ width: COL_W }}
              title={`${c.name}: ${c.type}`}
            >
              <span
                className={onToggleSort ? 'th-label' : 'th-label static'}
                onClick={onToggleSort ? (e) => onToggleSort(c.name, e.shiftKey) : undefined}
              >
                {c.name}
                {dir && <span className="th-sort">{dir === 'asc' ? '▲' : '▼'}{sorts.length > 1 ? si + 1 : ''}</span>}
              </span>
              {onOpenFilter && (
                <button
                  className={filtered.has(c.name) ? 'th-filter on' : 'th-filter'}
                  title="фильтр по колонке"
                  onClick={(e) => onOpenFilter(c.name, (e.currentTarget as HTMLElement).getBoundingClientRect())}
                >⏷</button>
              )}
            </div>
          )
        })}
      </div>
      <div
        className="grid-body"
        style={{ height: rowVirtualizer.getTotalSize(), width: gridW }}
      >
        {rowVirtualizer.getVirtualItems().map((vi) => {
          const row = rows[vi.index]
          return (
            <div
              className="grid-row"
              key={vi.key}
              style={{ transform: `translateY(${vi.start}px)`, width: gridW }}
            >
              <div className="grid-cell grid-num" style={{ width: NUM_W }}>{rowOffset + vi.index + 1}</div>
              {columns.map((c) => {
                const v = row[c.name]
                return (
                  <div
                    className="grid-cell"
                    key={c.name}
                    style={{
                      width: COL_W,
                      textAlign: (courseId !== null && isNumericType(c.type)) ||
                        typeof v === 'number' || typeof v === 'bigint' ? 'right' : 'left',
                    }}
                  >
                    {formatCell(v, c.type)}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
})
