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
export const courseStorage = (key: string) =>
  courseId === null ? key : 'a101.warpbook.' + key
