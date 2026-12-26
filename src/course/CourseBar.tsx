import { useEffect, useState } from 'react'
import { useSession } from '../state/session'
import { courseBase } from './entry'
import { grade, type Assignment } from './lesson'
import { Icon } from '../components/Icon'

export function CourseBar({ task }: { task: Assignment }) {
  const { lesson, next, position, total } = task
  const [help, setHelp] = useState<'hint' | 'solution' | null>(null)
  useEffect(() => {
    document.title = lesson.title + ' · SQL в Warpbook · Аналитика 101'
  }, [lesson.title])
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

  const feedback =
    result?.text ??
    (tab?.error
      ? 'Исправьте ошибку запроса.'
      : filtered
        ? 'Для проверки откройте первую страницу без фильтров и сортировки.'
        : tab?.executedSql && !current
          ? 'Запустите изменённый запрос для проверки.'
          : '')

  return (
    <section className="course-bar" aria-label="Задание курса">
      <div className="course-links">
        <div className="course-step">
          <a href={courseBase + 'sql.html?task=' + lesson.id}>
            <Icon name="back" />
            Все задания
          </a>
          <span>
            Задание {position} из {total}
          </span>
        </div>
        <h1>
          <strong>{lesson.title}</strong>
        </h1>
        <p className="course-prompt">{lesson.prompt}</p>
        <a
          className="course-next"
          href={
            next
              ? '?course=analytics-101&task=' + next
              : courseBase + 'cases.html'
          }
        >
          {next ? 'Следующее' : 'К кейсам'} <Icon name="arrow" />
        </a>
      </div>
      <div className="course-actions">
        <div
          className="course-tools"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setHelp(null)
          }}
        >
          <button
            aria-controls="course-help"
            aria-expanded={help === 'hint'}
            onClick={() => setHelp(help === 'hint' ? null : 'hint')}
          >
            <Icon name="hint" size={18} />
            Подсказка
          </button>
          <button
            aria-controls="course-help"
            aria-expanded={help === 'solution'}
            onClick={() => setHelp(help === 'solution' ? null : 'solution')}
          >
            <Icon name="code" size={18} />
            Решение
          </button>
          <a className="course-jump" href="#tables">
            Таблицы ↓
          </a>
        </div>
        <div id="course-help" hidden={!help}>
          {help === 'solution' ? <pre>{lesson.solution}</pre> : lesson.hint}
        </div>
        <div
          role="status"
          className={ok ? 'solved' : result || tab?.error ? 'retry' : ''}
        >
          {ok && <Icon name="check" size={18} />}
          {feedback}
        </div>
      </div>
    </section>
  )
}
