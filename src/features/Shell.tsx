import { courseBase } from '../course/entry'
import { toggleCourseTheme } from '../course/theme'
import { CourseBar } from '../course/CourseBar'
import type { Assignment } from '../course/lesson'
import { useCallback, useRef, useState } from 'react'
import { useSession } from '../state/session'
import type { DuckDBClient } from '../db/duckdbClient'
import { buildResetStatements } from '../core/resetPlan'
import { loadOneFile } from './loadFiles'
import { Explore } from './Explore'
import { Report } from './Report'
import { Rail } from './Rail'
import { Toast } from '../components/Toast'
import { Icon } from '../components/Icon'
import { WelcomeScreen } from '../components/WelcomeScreen'
import { AboutModal } from '../components/AboutModal'
import { SamplesModal } from '../components/SamplesModal'

export function Shell({ client, task }: { client: DuckDBClient; task?: Assignment }) {
  const [aboutOpen, setAboutOpen] = useState(false)
  const [samplesOpen, setSamplesOpen] = useState(false)
  const closeAbout = useCallback(() => setAboutOpen(false), [])
  const closeSamples = useCallback(() => setSamplesOpen(false), [])
  // Из хелпа в сэмплы: закрываем «?», открываем витрину — модалки не стекуются.
  const openSamples = useCallback(() => { setAboutOpen(false); setSamplesOpen(true) }, [])
  const mode = useSession((s) => s.mode)
  const setMode = useSession((s) => s.setMode)
  const datasets = useSession((s) => s.datasets)
  const welcomeDismissed = useSession((s) => s.welcomeDismissed)
  const addDataset = useSession((s) => s.addDataset)
  const reset = useSession((s) => s.reset)

  const inflightFiles = useRef(new Set<string>())

  async function handleFiles(files: File[]) {
    for (const file of files) {
      const key = `${file.name}:${file.size}`
      if (inflightFiles.current.has(key)) continue // двойной дроп той же пачки
      inflightFiles.current.add(key)
      try {
        // taken — из ЖИВОГО стора на каждый файл: параллельная пачка не
        // проверяет коллизии против устаревшего списка.
        const taken = useSession.getState().datasets.map((d) => d.table)
        const ds = await loadOneFile(client, file, taken)
        addDataset(ds)
      } catch (e) {
        // Per-file failure: surface, keep loading the rest.
        alert(`Не удалось загрузить ${file.name}: ${String(e)}`)
      } finally {
        inflightFiles.current.delete(key)
      }
    }
  }

  async function handleReset() {
    const st = useSession.getState()
    const stmts = buildResetStatements(
      st.datasets,
      st.tabs.map((t) => t.id),
      st.report.blocks.filter((b) => b.type === 'widget').map((b) => b.id),
    )
    for (const sql of stmts) {
      try {
        await client.exec(sql)
      } catch {
        // ignore — object may already be gone
      }
    }
    reset()
  }

  return (
    <div className="shell">
      <header className="topbar">
        {task ? (
          <div className="course-brand">
            <a className="logo" href={courseBase}>
              <img src={courseBase + 'design/logo.svg'} width="30" height="28" alt="" />
              Аналитика 101
            </a>
            <span>Практика · SQL в Warpbook</span>
          </div>
        ) : <span className="logo"><Icon name="logo" size={18} /> warpbook</span>}
        <nav className="mode-toggle">
          <button className={mode === 'explore' ? 'on' : ''} aria-pressed={mode === 'explore'} onClick={() => setMode('explore')}>
            {task ? 'Запросы' : 'исследование'}
          </button>
          <button className={mode === 'report' ? 'on' : ''} aria-pressed={mode === 'report'} onClick={() => setMode('report')}>
            {task ? 'Отчёт' : 'отчёт'}
          </button>
        </nav>
        <div className="topbar-right">
          <button className="about-btn" title="о warpbook" aria-label="о warpbook" onClick={() => setAboutOpen(true)}>?</button>
          {task ? (
            <>
              <button className="course-theme" aria-label="Переключить тему" title="Переключить тему" onClick={toggleCourseTheme}>
                <Icon name="moon" size={19} /><Icon name="sun" size={19} />
              </button>
              <button className="reset-btn" title="Начать заново" aria-label="Начать заново" onClick={() => {
                if (confirm('Заново загрузить исходные таблицы и текст запроса? Текущие вкладки закроются.')) location.reload()
              }}><Icon name="reset" /><span>Начать заново</span></button>
            </>
          ) : (
            <>
              <span className="engine-tag">duckdb-wasm 1.5.4</span>
              <span className="pill-local">● local</span>
              <button className="reset-btn" onClick={handleReset}>Reset</button>
            </>
          )}
        </div>
      </header>

      {task && mode === 'explore' && <CourseBar task={task} />}
      <div className="body">
        <Rail client={client} onFiles={handleFiles} />
        <main className="workspace" id={task ? 'workspace' : undefined}>
          {mode === 'explore' ? (
            datasets.length === 0 && !welcomeDismissed ? (
              <WelcomeScreen client={client} />
            ) : (
              <Explore client={client} />
            )
          ) : (
            <Report client={client} />
          )}
        </main>
      </div>
      <footer className="statusline">
        {task ? (
          <>
            <span className="course-local">Данные обрабатываются в браузере</span>
            <span className="sl-right">Warpbook · DuckDB-WASM 1.5.4</span>
          </>
        ) : (
          <>
            <span>engine <b className="sl-ok">ready</b></span>
            <span className="sl-right">MIT · v1</span>
          </>
        )}
      </footer>
      <Toast />
      {aboutOpen && <AboutModal onClose={closeAbout} onOpenSamples={openSamples} />}
      {samplesOpen && <SamplesModal client={client} onClose={closeSamples} />}
    </div>
  )
}
