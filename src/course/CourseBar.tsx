import { useEffect } from 'react'
import { useSession } from '../state/session'
import { courseBase } from './entry'
import { grade, type Assignment } from './lesson'
import './course.css'

export function CourseBar({ task }: { task: Assignment }) {
  const { lesson, next } = task
  const tab = useSession((s) => s.tabs.find((t) => t.id === s.activeTabId))
  const view = tab?.view
  const filtered =
    view &&
    (view.filters.length || view.sorts.length || view.search || view.page !== 1)
  const current = tab?.sql.trim() === tab?.executedSql?.trim()
  const result =
    tab?.mode === 'paged' &&
    tab.window &&
    tab.meta &&
    !tab.error &&
    current &&
    !filtered
      ? grade(lesson, tab.window, tab.meta.rows)
      : null
  const ok = result?.ok
  useEffect(() => {
    if (ok) {
      try {
        localStorage.setItem('a101-sql-ok-' + lesson.id, '1')
      } catch {
        /* результат виден без сохранения */
      }
    }
  }, [ok, lesson.id])

  return (
    <section className="course-bar" aria-label="Задание курса">
      <div className="course-links">
        <a href={courseBase + 'sql.html?task=' + lesson.id}>← Аналитика 101</a>
        <strong>{lesson.title}</strong>
        {next ? (
          <a
            className="course-next"
            href={'?course=analytics-101&task=' + next}
          >
            Следующее →
          </a>
        ) : (
          <a className="course-next" href={courseBase + 'cases.html'}>
            К кейсам →
          </a>
        )}
      </div>
      <p>{lesson.prompt}</p>
      <div className="course-actions">
        <details>
          <summary>Подсказка</summary>
          <p>{lesson.hint}</p>
        </details>
        <details>
          <summary>Решение</summary>
          <pre>{lesson.solution}</pre>
        </details>
        <span role="status" className={ok ? 'solved' : result ? 'retry' : ''}>
          {result?.text ??
            (tab?.error
              ? 'Исправьте ошибку запроса.'
              : filtered
                ? 'Сбросьте фильтры и сортировку таблицы для проверки.'
                : 'Запустите запрос целиком для проверки.')}
        </span>
      </div>
    </section>
  )
}
