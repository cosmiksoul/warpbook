import { courseBase } from './entry'

const themeKey = 'a101-theme'

// The course and the SQL lab share an origin. Only course links opt into
// the textbook's appearance and preference, including during DuckDB startup.
export function installCourseTheme() {
  const root = document.documentElement
  root.dataset.course = 'analytics-101'
  const sync = () => {
    try {
      root.dataset.theme =
        localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light'
    } catch {
      root.dataset.theme ??= 'light'
    }
  }
  sync()
  window.addEventListener('pageshow', sync)
  window.addEventListener('storage', (event) => {
    if (event.key === themeKey || event.key === null) sync()
  })

  const fonts = document.createElement('link')
  fonts.rel = 'stylesheet'
  fonts.href = courseBase + 'design/font.css'
  document.head.append(fonts)
  document.title = 'SQL в Warpbook · Аналитика 101'
}

export function toggleCourseTheme() {
  const { dataset } = document.documentElement
  dataset.theme = dataset.theme === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem(themeKey, dataset.theme)
  } catch {
    // Private mode can deny storage. The current tab still changes theme.
  }
}
