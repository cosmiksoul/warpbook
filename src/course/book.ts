import { createContext } from 'react'
import {
  deserializeReport,
  neededDatasets,
  type ReportDoc,
} from '../core/report'
import type { DuckDBClient } from '../db/duckdbClient'
import { loadOneFile } from '../features/loadFiles'
import { useSession } from '../state/session'
import { courseBase } from './entry'

interface Source {
  name: string
  description: string
  fields: Record<string, string>
  csv: string
  count: number
}

interface Control {
  param: string
  label: string
  max?: number
  options: [number, string][]
}

export interface Book {
  version: 1
  id: string
  title: string
  topic: string
  minutes: number
  checklist?: string[]
  steps: [string, string][]
  files: Source[]
  controls: Record<string, Control>
  work: ReportDoc
  review: ReportDoc
}

export const BookContext = createContext<Book | null>(null)
export const library = courseBase + 'investigations/'
export const overview = courseBase + 'practice.html#investigations'

// Only detect an attempt. Judging the conclusion is the reader's job.
export function hasAnswer(original: string, current: string) {
  const words = (value: string) =>
    value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const template = new Set(words(original))
  return words(current).some((word) => !template.has(word))
}

// Only change the one named, integer-valued teaching parameter. A custom
// query that no longer has that literal stays entirely under the user's control.
export function parameter(sql: string, name: string) {
  if (!/^[a-z_]+$/.test(name)) return null
  const token = new RegExp(
    '(\\bSELECT\\s+)(\\d+)(?=\\s+AS\\s+' + name + '\\b)',
    'gi',
  )
  const matches = [...sql.matchAll(token)]
  if (matches.length !== 1) return null
  return {
    value: Number(matches[0][2]),
    change: (value: number) =>
      sql.replace(token, (_, prefix) => prefix + value),
  }
}

export function readBook(raw: Book, key: string) {
  const invalid = new Error('Проверьте версию материалов исследования.')
  if (
    raw?.id !== key ||
    raw.version !== 1 ||
    !Array.isArray(raw.files) ||
    !Array.isArray(raw.steps) ||
    (raw.checklist !== undefined &&
      (!Array.isArray(raw.checklist) ||
        raw.checklist.some((item) => typeof item !== 'string'))) ||
    !raw.title ||
    !raw.controls
  )
    throw invalid
  const names = new Set(raw.files.map((f) => f.name))
  if (
    !names.size ||
    names.size !== raw.files.length ||
    raw.files.some(
      (f) => !/^[a-z][a-z0-9_]*$/.test(f.name) || typeof f.csv !== 'string',
    )
  )
    throw invalid
  for (const doc of [raw.work, raw.review]) {
    const report = deserializeReport(JSON.stringify(doc))
    if (
      neededDatasets(report).some((name) => !names.has(name)) ||
      raw.steps.some(([id]) => !report.blocks.some((block) => block.id === id))
    )
      throw invalid
    for (const [id, control] of Object.entries(raw.controls)) {
      const block = report.blocks.find((block) => block.id === id)
      if (
        !block ||
        block.type !== 'widget' ||
        !parameter(block.sql, control.param) ||
        !control.options.every(([value]) => Number.isSafeInteger(value))
      )
        throw invalid
    }
  }
  return raw
}

export async function openBook(
  client: DuckDBClient,
  { key, review }: { key: string; review: boolean },
) {
  if (!key) throw new Error('Неизвестное исследование.')
  const response = await fetch(library + key + '.json', {
    redirect: 'error',
    mode: 'same-origin',
  })
  if (!response.ok)
    throw new Error('Исследование не найдено. Выберите его в разделе практики.')
  const book = readBook(await response.json(), key)
  const state = useSession.getState()
  for (const file of book.files) {
    const csv = new File([file.csv], file.name + '.csv', { type: 'text/csv' })
    state.addDataset(await loadOneFile(client, csv, []))
  }
  state.seedTabs(
    book.files.map(({ name }) => ({
      title: name,
      sql: 'SELECT * FROM "' + name + '";',
    })),
  )
  if (!state.report.blocks.length)
    state.loadReport(review ? book.review : book.work)
  state.setMode('report')
  document.title = (review ? 'Разбор · ' : '') + book.title + ' · Warpbook'
  return book
}
