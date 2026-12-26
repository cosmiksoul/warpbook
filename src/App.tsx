import { useEffect, useState } from 'react'
import { getBrowserDuckDB } from './db/browserDuckDB'
import { createClient, type DuckDBClient } from './db/duckdbClient'
import { courseBase, courseId } from './course/entry'
import { openAssignment, type Assignment } from './course/lesson'
import { Shell } from './features/Shell'
import { BootScreen } from './components/BootScreen'
import type { BootProgress } from './core/bootProgress'

type InitState = 'loading' | 'ready' | 'error'

export function App() {
  const [initState, setInitState] = useState<InitState>('loading')
  const [error, setError] = useState<string | null>(null)
  const [client, setClient] = useState<DuckDBClient | null>(null)
  const [task, setTask] = useState<Assignment>()
  const [progress, setProgress] = useState<BootProgress | null>(null)

  useEffect(() => {
    let cancelled = false
    getBrowserDuckDB((loaded, total) => {
      if (!cancelled) setProgress({ loaded, total })
    })
      .then(async (db) => {
        if (cancelled) return
        const client = createClient(db)
        const task = courseId !== null ? await openAssignment(client, courseId) : undefined
        if (cancelled) return
        setTask(task)
        setClient(client)
        setInitState('ready')
      })
      .catch((e) => {
        if (cancelled) return
        setError(String(e))
        setInitState('error')
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (initState === 'loading') return <BootScreen progress={progress} />
  if (initState === 'error')
    return courseId === null ? <p className="status error boot">Ошибка инициализации: {error}</p>
      : <section className="course-bar course-error"><h1>Задание не открылось</h1><p>{error?.replace(/^Error: /, '')}</p>
        <a href={courseBase + 'sql.html'}>К списку заданий</a> · <a href="./">Открыть Warpbook</a></section>
  return <Shell client={client!} task={task} />
}
