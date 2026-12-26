import { afterEach, describe, expect, it, vi } from 'vitest'
import { installCourseTheme, toggleCourseTheme } from './theme'

function setup() {
  const root = { dataset: {} as Record<string, string> }
  const events = new EventTarget()
  const preferences = new Map<string, string>()
  vi.stubGlobal('document', {
    documentElement: root,
    head: { append: vi.fn() },
    createElement: () => ({}),
  })
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => preferences.get(key) ?? null,
    setItem: (key: string, value: string) => preferences.set(key, value),
  })
  vi.stubGlobal('window', events)
  return { root, events, preferences }
}

afterEach(() => vi.unstubAllGlobals())

describe('оформление практикума', () => {
  it('подхватывает тему учебника, учитывает другие вкладки и возврат назад', () => {
    const { root, events, preferences } = setup()
    preferences.set('a101-theme', 'dark')
    installCourseTheme()
    expect(root.dataset).toEqual({ course: 'analytics-101', theme: 'dark' })
    toggleCourseTheme()
    expect(preferences.get('a101-theme')).toBe('light')
    expect(root.dataset.theme).toBe('light')

    preferences.set('a101-theme', 'dark')
    events.dispatchEvent(
      Object.assign(new Event('storage'), { key: 'a101-theme' }),
    )
    expect(root.dataset.theme).toBe('dark')
    preferences.clear()
    events.dispatchEvent(new Event('pageshow'))
    expect(root.dataset.theme).toBe('light')
  })

  it('оставляет переключатель рабочим без доступа к хранилищу', () => {
    const { root } = setup()
    vi.stubGlobal('localStorage', undefined)
    installCourseTheme()
    expect(root.dataset.theme).toBe('light')
    toggleCourseTheme()
    expect(root.dataset.theme).toBe('dark')
  })
})
