// Ссылка передаёт только код занятия. Ни SQL, ни URL источника из адресной строки не читаем.
export function courseEntry(search: string): string | null {
  const params = new URLSearchParams(search)
  return params.get('course') === 'analytics-101'
    ? (params.get('task') ?? '')
    : null
}

export const courseId =
  typeof location === 'undefined' ? null : courseEntry(location.search)
export const courseBase = '/analytics-101/'
export function investigationEntry(search: string) {
  const params = new URLSearchParams(search)
  if (
    params.get('course') !== 'analytics-101' ||
    !params.has('case') ||
    params.has('task')
  )
    return null
  const key = params.get('case') ?? ''
  return {
    key: /^[a-z][a-z0-9-]{0,23}$/.test(key) ? key : '',
    review: params.get('review') === '1',
  }
}

export const investigation =
  typeof location === 'undefined' ? null : investigationEntry(location.search)
export const courseStorage = (key: string) => {
  if (courseId === null) return key
  const prefix = investigation
    ? 'book.' +
      investigation.key +
      (investigation.review ? '.review.' : '.work.')
    : ''
  return 'a101.warpbook.' + prefix + key
}
