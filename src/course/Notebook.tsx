import { useEffect, useState } from 'react'
import { Icon } from '../components/Icon'
import { Toast } from '../components/Toast'
import type { DuckDBClient } from '../db/duckdbClient'
import { Explore } from '../features/Explore'
import { loadOneFile } from '../features/loadFiles'
import { Rail } from '../features/Rail'
import { Report } from '../features/Report'
import { useSession } from '../state/session'
import { BookContext, hasAnswer, library, overview, type Book } from './book'
import { courseBase, investigation } from './entry'
import { toggleCourseTheme } from './theme'
import './notebook.css'

const review = investigation?.review
function completed(key: string) {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function Completion({ book }: { book: Book }) {
  const doneKey = 'a101-wb-done-' + book.id
  const [done, setDone] = useState(() => completed(doneKey))
  const [outside, setOutside] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const answer = useSession((s) =>
    s.report.blocks.find((b) => b.id === 'answer'),
  )
  const template = book.work.blocks.find((b) => b.id === 'answer')
  const written =
    answer?.type === 'text' &&
    template?.type === 'text' &&
    hasAnswer(template.markdown, answer.markdown)
  const reminder =
    answer?.type === 'text'
      ? 'Запишите свой вывод в поле «Мой ответ» и сверьте его с разбором.'
      : 'В отчёте нет поля «Мой ответ». Откройте сохранённый отчёт или подтвердите сверку вне блокнота.'
  // Импорт прогресса и сброс в соседней вкладке меняют только отметку.
  useEffect(() => {
    const refresh = () => setDone(completed(doneKey))
    const changed = (event: StorageEvent) => {
      if (event.key === null || event.key === doneKey) refresh()
    }
    window.addEventListener('storage', changed)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('storage', changed)
      window.removeEventListener('pageshow', refresh)
    }
  }, [doneKey])
  function mark() {
    if (!done && !outside && !written) {
      setAttempted(true)
      const field = document.querySelector<HTMLElement>('#answer .text-block')
      if (field) {
        field.focus({ preventScroll: true })
        field.scrollIntoView({ block: 'center' })
        useSession.getState().setToast(reminder)
      }
      return
    }
    try {
      if (done) localStorage.removeItem(doneKey)
      else localStorage.setItem(doneKey, '1')
      setDone(!done)
      setOutside(false)
      setAttempted(false)
    } catch {
      useSession.getState().setToast('Браузер не смог сохранить отметку.')
    }
  }
  return (
    <div className="lab-end">
      <div className="lab-selfcheck">
        <strong>Самопроверка</strong>
        {!!book.checklist?.length && (
          <ul>
            {book.checklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
        <a
          href={'?course=analytics-101&case=' + book.id + '&review=1'}
          target="_blank"
          rel="noopener"
        >
          Сверить с разбором ↗
        </a>
        <p>
          Проверьте вывод сами. Блокнот сохраняет отметку и не оценивает ответ.
        </p>
        {!done && !written && (
          <label>
            <input
              type="checkbox"
              checked={outside}
              onChange={(event) => setOutside(event.target.checked)}
            />
            Я решил задачу вне блокнота и сверил ответ с разбором
          </label>
        )}
        {!done && attempted && !outside && !written && (
          <p role="alert">{reminder}</p>
        )}
      </div>
      <button className="lab-finish" aria-pressed={done} onClick={mark}>
        {done ? '✓ Пройдено · снять отметку' : 'Я сверил решение · завершить'}
      </button>
      <a href={overview}>К другим исследованиям →</a>
    </div>
  )
}

function Contents({ book }: { book: Book }) {
  const active = useSession((s) => s.activeBlockId)
  const blocks = useSession((s) => s.report.blocks)
  const [expanded, setExpanded] = useState(false)
  function jump(id: string) {
    setExpanded(false)
    useSession.getState().setActiveBlock(id)
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ block: 'start' }),
    )
  }
  return (
    <aside className="lab-index">
      <div className="lab-chapters">
        <a href={overview}>← К исследованиям</a>
        <button
          aria-controls="book-contents"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Свернуть ↑' : 'Шаги и данные ↓'}
        </button>
      </div>
      <div id="book-contents" className={expanded ? 'expanded' : ''}>
        <small>
          {book.topic} · {book.minutes} минут
        </small>
        <a
          className="lab-heading"
          href="#brief"
          onClick={(e) => {
            e.preventDefault()
            jump('brief')
          }}
        >
          {book.title}
        </a>
        <nav aria-label="Шаги">
          {book.steps.map(
            ([id, label], i) =>
              blocks.some((b) => b.id === id) && (
                <a
                  key={id}
                  href={'#' + id}
                  aria-current={active === id ? 'step' : undefined}
                  onClick={(e) => {
                    e.preventDefault()
                    jump(id)
                  }}
                >
                  <span>{i + 1}</span> {label}
                </a>
              ),
          )}
        </nav>
        <div className="source-key">
          <small>Исходные данные</small>
          {book.files.map((file) => (
            <div key={file.name}>
              <a
                className="csv"
                href={
                  'data:text/csv;charset=utf-8,' + encodeURIComponent(file.csv)
                }
                download={file.name + '.csv'}
              >
                <Icon name="table" /> {file.name}.csv{' '}
                <span>{file.count.toLocaleString('ru-RU')} ↓</span>
              </a>
              <p>{file.description}</p>
              <dl>
                {Object.entries(file.fields).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
        <div className="lab-extra">
          <a
            href={courseBase + 'cases.html?case=' + book.id}
            rel="noreferrer"
            target="_blank"
          >
            Короткий кейс ↗
          </a>
          <a href={library + book.id + '.zip'} download>
            Блокноты и CSV ↓
          </a>
        </div>
      </div>
    </aside>
  )
}

export function Notebook({
  book,
  client,
}: {
  book: Book
  client: DuckDBClient
}) {
  const report = useSession((s) => s.mode === 'report')
  const store = useSession.getState()
  async function files(files: File[]) {
    for (const file of files) {
      try {
        const names = useSession.getState().datasets.map((d) => d.table)
        store.addDataset(await loadOneFile(client, file, names))
      } catch (e) {
        store.setToast(String(e))
      }
    }
  }
  return (
    <BookContext.Provider value={book}>
      <div className="shell notebook">
        <header className="topbar">
          <div className="course-brand">
            <a className="logo" href={overview}>
              <img
                src={courseBase + 'design/logo.svg'}
                width="30"
                height="28"
                alt=""
              />
              Аналитика 101
            </a>
            <span>Практика · Warpbook</span>
          </div>
          <nav className="mode-toggle">
            <button
              className={report ? 'on' : ''}
              aria-pressed={report}
              onClick={() => store.setMode('report')}
            >
              {review ? 'Разбор' : 'Блокнот'}
            </button>
            <button
              className={!report ? 'on' : ''}
              aria-pressed={!report}
              onClick={() => store.setMode('explore')}
            >
              Запросы
            </button>
          </nav>
          <div className="topbar-right">
            <button
              className="course-theme"
              aria-label="Переключить тему"
              onClick={toggleCourseTheme}
            >
              <Icon name="moon" size={19} />
              <Icon name="sun" size={19} />
            </button>
            <a
              className="lab-switch"
              href={
                '?course=analytics-101&case=' +
                book.id +
                (review ? '' : '&review=1')
              }
            >
              {review ? 'К своей работе' : 'Сверить с разбором'}{' '}
              <Icon name="arrow" size={17} />
            </a>
          </div>
        </header>
        <div className={'body ' + (report ? 'notebook-report' : '')}>
          {report ? (
            <Contents book={book} />
          ) : (
            <Rail client={client} onFiles={files} />
          )}
          <main className="workspace" id="workspace">
            {report ? (
              <Report
                client={client}
                footer={!review && <Completion book={book} />}
              />
            ) : (
              <Explore client={client} />
            )}
          </main>
        </div>
        <footer className="statusline">
          <span className="course-local">
            {review
              ? 'Разбор хранится отдельно от вашей работы'
              : 'Текст и выполненные запросы блокнота сохраняются в этом браузере'}
          </span>
          <span className="sl-right">Учебные данные</span>
        </footer>
        <Toast />
      </div>
    </BookContext.Provider>
  )
}
