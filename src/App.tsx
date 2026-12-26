import { useEffect, useState } from 'react'
import { getBrowserDuckDB } from './db/browserDuckDB'
import { createClient, type DuckDBClient } from './db/duckdbClient'
import { courseBase, courseId, investigation } from './course/entry'
import { openBook, type Book } from './course/book'
import { Notebook } from './course/Notebook'
import { openAssignment, type Assignment } from './course/lesson'
import { Shell } from './features/Shell'
import { BootScreen } from './components/BootScreen'
import type { BootProgress } from './core/bootProgress'

type InitState = 'loading' | 'ready' | 'error'

export function App() {
  const [initState, setInitState] = useState<InitState>('loading')
  const [error, setError] = useState<string | null>(null)
  const [client, setClient] = useState<DuckDBClient | null>(null)
  const [book, setBook] = useState<Book>()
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
        if (investigation) {
          const doc = await openBook(client, investigation)
          if (cancelled) return
          setBook(doc)
        } else if (courseId !== null) {
          const task = await openAssignment(client, courseId)
          if (cancelled) return
          setTask(task)
        }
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
        <a href={courseBase + (investigation ? 'practice.html#investigations' : 'sql.html')}>К списку заданий</a> · <a href="./">Открыть Warpbook</a></section>
  if (book) return <Notebook client={client!} book={book} />
  return <Shell client={client!} task={task} />
}
