import { describe, expect, it } from 'vitest'
import { investigationEntry } from './entry'
import { hasAnswer, parameter, readBook, type Book } from './book'

it('distinguishes an attempted answer from reformatting or clearing the prompts', () => {
  const template = '**Мой ответ**\n\nПо районам …\n\nДо запуска я …'
  for (const draft of [
    template,
    '',
    '  … ',
    'мой ответ',
    'По районам... До запуска я...',
  ])
    expect(hasAnswer(template, draft)).toBe(false)
  expect(hasAnswer(template, 'По районам 30 и 60')).toBe(true)
  expect(hasAnswer(template, 'Проверю задержку загрузки')).toBe(true)
})

const book: Book = {
  id: 'help',
  version: 1,
  title: 'Help',
  topic: 'A',
  minutes: 15,
  files: [
    {
      name: 'data',
      csv: 'x\n1',
      count: 1,
      description: 'Test',
      fields: { x: 'X' },
    },
  ],
  controls: {
    model: { param: 'price', label: 'Price', options: [[0, 'Free']] },
  },
  steps: [['model', 'Model']],
  work: {
    version: 1,
    blocks: [
      {
        type: 'widget',
        id: 'model',
        title: 'Model',
        sql: 'SELECT 10 AS price FROM data',
        vizType: 'table',
        datasetNames: ['data'],
        caption: '',
      },
    ],
  },
  review: { version: 1, blocks: [] },
}
book.review = structuredClone(book.work)

describe('investigation routing', () => {
  it('only enables notebooks when explicitly launched from the course', () => {
    expect(investigationEntry('?case=support')).toBeNull()
    expect(
      investigationEntry('?course=analytics-101&task=march&case=support'),
    ).toBeNull()
    expect(
      investigationEntry('?course=analytics-101&case=support&review=1'),
    ).toEqual({ key: 'support', review: true })
  })
  it('does not use a query or a path as a case identifier', () => {
    for (const id of [
      '../test',
      '%2Ffoo',
      'https://example.org',
      'support.json',
      'SELECT%201',
    ]) {
      expect(investigationEntry('?course=analytics-101&case=' + id)?.key).toBe(
        '',
      )
    }
  })
})

describe('investigation materials', () => {
  it('validates both reports before loading the data', () => {
    expect(readBook(book, 'help')).toEqual(book)
    expect(() => readBook(book, 'other')).toThrow()
    expect(() =>
      readBook({ ...book, review: { version: 1, blocks: [] } }, 'help'),
    ).toThrow()
    expect(() =>
      readBook(
        { ...book, files: [{ ...book.files[0], name: 'wrong' }] },
        'help',
      ),
    ).toThrow()
    expect(() =>
      readBook({ ...book, files: book.files.concat(book.files) }, 'help'),
    ).toThrow()
  })
  it('only replaces an unambiguous integer parameter', () => {
    const sql = 'WITH config AS (SELECT 10 AS price) SELECT 10 FROM data'
    expect(parameter(sql, 'price')?.change(23)).toBe(
      sql.replace('10 AS', '23 AS'),
    )
    expect(parameter(sql + ' UNION SELECT 25 AS price', 'price')).toBeNull()
    expect(parameter(sql, 'pr')).toBeNull()
    expect(parameter(sql, 'price.*')).toBeNull()
    expect(parameter(sql.replace('10 AS', '10.5 AS'), 'price')).toBeNull()
  })
})
