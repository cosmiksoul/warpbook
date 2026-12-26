import { investigation } from '../course/entry'
import * as Plot from '@observablehq/plot'
import type { ChartSpec } from '../core/chartSpec'

/** Build the bar/line figure used by both the live Chart and the HTML export. */
export function plotFigure(
  spec: ChartSpec,
  rows: Record<string, unknown>[],
  style: { background: string; color: string; series?: string },
): HTMLElement | SVGSVGElement {
  // Экспорт на белом: cyan #22d3ee даёт контраст ~1.55:1 — серии перекрашиваются
  // в глубокий teal; живое приложение (тёмный фон) остаётся на дефолте.
  const seriesColor = style.series ?? '#22d3ee'
  // X — дата-строки (strftime): парсим в Date, чтобы Plot дал временную ось
  // (аккуратные тики по месяцам), а не ординал с тиком на каждую из N дат.
  const data = spec.xDates
    ? rows.map((r) => ({
        ...r,
        [spec.x]: r[spec.x] == null ? null : new Date(String(r[spec.x])),
      }))
    : spec.xNumericStrings
      ? rows.map((r) => ({
          ...r,
          [spec.x]: r[spec.x] == null ? null : Number(r[spec.x]),
        }))
      : rows
  if (
    investigation &&
    spec.x === 'Сравнение' &&
    ['За час, %', 'Вклад, ₽'].includes(spec.y)
  ) {
    const unit = spec.y.endsWith('%') ? '%' : ' ₽'
    const vals = data.map((row) => ({
      category: String(row[spec.x]),
      rate: Number(row[spec.y]),
    }))
    const fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
    const barInk =
      style.color === 'var(--text-dim)' ? 'var(--accent)' : '#3150e7'
    const line =
      style.color === 'var(--text-dim)' ? 'var(--success)' : '#00796c'
    const max = Math.max(unit === '%' ? 100 : 40, ...vals.map((v) => v.rate))
    return Plot.plot({
      width: 640,
      height: 252,
      marginTop: 25,
      marginRight: 12,
      marginBottom: 30,
      marginLeft: 48,
      style: {
        background: style.background,
        color: style.color,
        fontSize: '14px',
        fontFamily: 'inherit',
      },
      x: {
        domain: vals.map((d: (typeof vals)[number]) => d.category),
        label: null,
        tickSize: 0,
        tickPadding: 10,
      },
      y: {
        domain: [0, max],
        label: null,
        grid: true,
        ticks: 5,
        tickFormat: (d) => d + unit,
      },
      color: { type: 'identity' },
      marks: [
        Plot.barY(vals, {
          x: 'category',
          y: 'rate',
          insetLeft: 9,
          insetRight: 9,
          rx: 4,
          fill: (d: (typeof vals)[number]) =>
            d.category === 'Сценарий' ? line : barInk,
          fillOpacity: (d: (typeof vals)[number]) =>
            d.category === 'Сценарий' ? 1 : 0.72,
        }),
        Plot.ruleY([0]),
        Plot.text(vals, {
          x: 'category',
          y: 'rate',
          text: (d: (typeof vals)[number]) => fmt.format(d.rate) + unit,
          dy: -12,
          fontSize: 17,
          fontWeight: 600,
          fill: style.color,
        }),
      ],
    })
  }

  const mark =
    spec.kind === 'bar'
      ? Plot.barY(data, {
          x: spec.x,
          y: spec.y,
          // Гистограммы (числовые лейблы) — в порядке бакетов; категории — value-ranking.
          ...(spec.xNumericStrings ? {} : { sort: { x: '-y' } }),
          fill: seriesColor,
        })
      : Plot.lineY(data, {
          x: spec.x,
          y: spec.y,
          stroke: seriesColor,
          strokeWidth: 2,
        })
  return Plot.plot({
    marks: [mark, Plot.ruleY([0])],
    x: { label: spec.x },
    y: { label: spec.y, grid: true },
    height: 280,
    marginLeft: 56,
    style: { background: style.background, color: style.color },
  })
}
