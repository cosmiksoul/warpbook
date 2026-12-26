import { formatCell, type QueryResult } from '../core/arrowToRows'
import type { DuckDBClient } from '../db/duckdbClient'
import { buildMaterializeDDL } from '../core/castBuilder'
import { mapDuckDBType, suggestTypes } from '../core/schemaTypes'
import { rawTableName, quoteIdent, quoteLiteral } from '../core/sql'
import type { Dataset } from '../state/session'
import { useSession } from '../state/session'
import { courseBase } from './entry'

export interface Lesson {
  id: string
  title: string
  prompt: string
  starter: string
  hint: string
  solution: string
  pack: string
  ordered: boolean
  expected: (number | string | null)[][]
}
export interface Workbook {
  version: number
  tasks: Lesson[]
  packs: Record<string, Record<string, { csv: string; types: string[] }>>
}
export interface Assignment {
  lesson: Lesson
  position: number
  total: number
  next?: string
}

export function assignment(book: Workbook, id: string): Assignment {
  const idx = book.tasks.findIndex((t) => t.id === id)
  const lesson = book.tasks[idx]
  if (
    book.version !== 1 ||
    !lesson ||
    !/^[a-z0-9-]+$/.test(id) ||
    !Object.hasOwn(book.packs, lesson.pack) ||
    !lesson.expected.length
  ) {
    throw new Error('В текущей версии курса такого задания нет.')
  }
  return {
    lesson,
    position: idx + 1,
    total: book.tasks.length,
    next: book.tasks[idx + 1]?.id,
  }
}

export async function openAssignment(
  client: DuckDBClient,
  id: string,
): Promise<Assignment> {
  const response = await fetch(courseBase + 'warpbook.json', {
    redirect: 'error',
  })
  if (!response.ok) throw new Error('Не удалось получить материалы курса.')
  const book: Workbook = await response.json()
  const task = assignment(book, id)
  const loaded: Dataset[] = []
  for (const [name, data] of Object.entries(book.packs[task.lesson.pack])) {
    if (!/^[a-z][a-z0-9_]*$/.test(name))
      throw new Error('Некорректное имя таблицы.')
    const fileName = name + '.csv'
    const bytes = new TextEncoder().encode(data.csv)
    const size = bytes.byteLength
    const raw = rawTableName(name)
    // Явный маркер сохраняет различие пустой строки и NULL в задании про промокоды.
    // CSV входит в базовый движок и не загружает расширение с внешнего сервера.
    await client.registerFile(fileName, bytes)
    try {
      await client.exec(`CREATE OR REPLACE TABLE ${quoteIdent(raw)} AS
        SELECT * FROM read_csv(${quoteLiteral(fileName)}, header=true, all_varchar=true,
          delim=',', nullstr='__A101_NULL__')`)
    } finally {
      await client.dropFile(fileName)
    }
    const columns = await client.describeTable(raw)
    if (data.types.length !== columns.length)
      throw new Error('В таблице изменились столбцы.')
    const suggested = columns.map((col, i) => ({
      name: col.name,
      type: mapDuckDBType(data.types[i]),
    }))
    const schemaConfig = suggestTypes(suggested)
    await client.exec(buildMaterializeDDL(name, raw, schemaConfig))
    loaded.push({
      table: name,
      fileName,
      bytes: size,
      rawTable: raw,
      kind: 'csv',
      columns: await client.describeTable(name),
      schemaConfig,
      suggested,
    })
  }
  const store = useSession.getState()
  loaded.forEach(store.addDataset)
  store.seedTabs([{ title: task.lesson.title, sql: task.lesson.starter }])
  return task
}

// Сопоставляем строки, а не текст запроса. Для неупорядоченных задач сохраняем повторы.
export function grade(lesson: Lesson, result: QueryResult, count: number) {
  const { expected } = lesson
  if (result.columns.length !== expected[0].length) {
    return {
      ok: false,
      text: `Столбцов в ответе — ${result.columns.length}. Нужно ${expected[0].length}.`,
    }
  }
  if (count !== expected.length) {
    return {
      ok: false,
      text: `Получено строк — ${count}. Ожидалось ${expected.length}.`,
    }
  }
  if (result.numRows !== count)
    return {
      ok: false,
      text: 'Увеличьте размер страницы, чтобы видеть весь ответ.',
    }
  const actual = result.rows.map((row) =>
    JSON.stringify(
      result.columns.map(({ name, type }) => {
        const value = row[name]
        if (value === null) return null
        if (value instanceof Date) return formatCell(value, type)
        if (typeof value === 'string') return value
        if (
          typeof value === 'bigint' ||
          typeof value === 'object' ||
          typeof value === 'number'
        ) {
          const n = Number(String(value))
          return Number.isFinite(n) ? n : { invalid: true }
        }
        return value
      }),
    ),
  )
  const target = expected.map((row) => JSON.stringify(row))
  const equal = () => actual.every((row, i) => row === target[i])
  if (equal()) return { ok: true, text: 'Верно. Все строки совпали.' }
  actual.sort()
  target.sort()
  if (!equal())
    return {
      ok: false,
      text: 'Размер таблицы верный. Проверьте значения и порядок столбцов.',
    }
  return lesson.ordered
    ? {
        ok: false,
        text: 'Все значения верны. Проверьте порядок строк в ORDER BY.',
      }
    : { ok: true, text: 'Верно. Все строки совпали.' }
}
