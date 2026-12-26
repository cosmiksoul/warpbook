import { describe, expect, it } from 'vitest'
import { assignment, grade, type Lesson } from './lesson'
import { courseEntry } from './entry'

const task: Lesson = {
  id: 'pairs',
  pack: 'checks',
  title: 'Сверка',
  prompt: '',
  hint: '',
  solution: '',
  starter: '',
  ordered: false,
  expected: [
    [1, 200],
    [2, null],
    [1, 200],
  ],
}
const result = (rows: unknown[][]) => ({
  columns: [
    { name: 'number', type: 'Int32' },
    { name: 'paid', type: 'Decimal' },
  ],
  rows: rows.map(([number, paid]) => ({ number, paid })),
  numRows: rows.length,
})

describe('курс', () => {
  it('без параметра курса работает обычный Warpbook', () => {
    expect(courseEntry('?task=pairs')).toBeNull()
    expect(courseEntry('?course=foreign&task=pairs')).toBeNull()
    expect(courseEntry('?course=analytics-101&task=pairs')).toBe('pairs')
  })
  it('находит занятие только по коду из набора', () => {
    const book = {
      version: 1,
      tasks: [task, { ...task, id: 'other' }],
      packs: { checks: {} },
    }
    expect(assignment(book, 'pairs')).toMatchObject({
      position: 1,
      total: 2,
      next: 'other',
    })
    expect(assignment(book, 'other')).toMatchObject({
      position: 2,
      total: 2,
      next: undefined,
    })
    expect(() => assignment(book, 'absent')).toThrow()
    expect(() => assignment({ ...book, version: 2 }, 'pairs')).toThrow()
  })
  it('различает NULL, ноль, дубли и другой итог', () => {
    expect(
      grade(
        task,
        result([
          [2, null],
          [1, 200n],
          [1, 200],
        ]),
        3,
      ).ok,
    ).toBe(true)
    for (const bad of [0, NaN, '', 'null', 1]) {
      expect(
        grade(
          task,
          result([
            [2, bad],
            [1, 200],
            [1, 200],
          ]),
          3,
        ).ok,
      ).toBe(false)
    }
    expect(
      grade(
        task,
        result([
          [2, null],
          [1, 200],
          [2, null],
        ]),
        3,
      ).ok,
    ).toBe(false)
    expect(
      grade(
        task,
        result([
          [2, null],
          [1, 200],
        ]),
        3,
      ).ok,
    ).toBe(false)
    expect(grade(task, result(task.expected), 4).ok).toBe(false)
  })
  it('учитывает порядок строк и значения дат', () => {
    expect(
      grade(
        { ...task, ordered: true },
        result([
          [2, null],
          [1, 200],
          [1, 200],
        ]),
        3,
      ).ok,
    ).toBe(false)
    const dated = result([[new Date('2026-03-01'), 1]])
    dated.columns[0].type = 'Date32'
    expect(grade({ ...task, expected: [['2026-03-01', 1]] }, dated, 1).ok).toBe(
      true,
    )
  })
})
