import { useContext } from 'react'
import { formatCell, type QueryResult } from '../core/arrowToRows'
import type { WidgetBlock } from '../core/report'
import { useSession } from '../state/session'
import { BookContext, parameter } from './book'

export function Experiment({
  block,
  dirty,
}: {
  block: WidgetBlock
  dirty: boolean
}) {
  const control = useContext(BookContext)?.controls[block.id]
  if (!control) return null
  const param = parameter(block.sql, control.param)
  if (!param) return null
  const { max, options, label } = control
  const change = (value: number) => {
    if (dirty || param.value === value || !Number.isSafeInteger(value)) return
    useSession
      .getState()
      .updateWidgetSql(block.id, param.change(value), block.datasetNames)
  }
  const buttons = options.map(([value, name]) => (
    <button
      key={value}
      disabled={dirty}
      className={value === param.value ? 'on' : ''}
      aria-pressed={value === param.value}
      onClick={() => change(value)}
    >
      {name}
    </button>
  ))
  return (
    <div
      className={max ? 'lab-mix' : 'lab-experiment'}
      role="group"
      aria-label={label}
    >
      {max ? (
        <>
          <label htmlFor={control.param}>
            {label} <strong>{param.value}</strong>
          </label>
          <input
            id={control.param}
            type="range"
            min="0"
            max={max}
            step="1"
            value={param.value}
            disabled={dirty}
            onChange={(e) => change(e.target.valueAsNumber)}
          />
          <div>{buttons}</div>
        </>
      ) : (
        buttons
      )}
      {dirty ? (
        <small>Сначала выполните свой запрос</small>
      ) : (
        !max && <small>{label}</small>
      )}
    </div>
  )
}

// Small teaching examples fit as a native table. Long or custom results
// keep the general virtualised grid and pager.
export function Comparison({
  data,
  title,
}: {
  data: QueryResult
  title: string
}) {
  return (
    <div className="lab-table">
      <table aria-label={title}>
        <thead>
          <tr>
            {data.columns.map((c) => (
              <th key={c.name} scope="col">
                {c.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, i) => (
            <tr key={i}>
              {data.columns.map((c) => (
                <td key={c.name}>
                  {row[c.name] == null ? (
                    <span title="NULL">—</span>
                  ) : (
                    formatCell(row[c.name], c.type)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
