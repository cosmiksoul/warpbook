import { investigation } from './entry'

// A stack of query results in the same blue and orange as the textbook.
export function CourseResult() {
  const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'

  return (
    <div className="course-result">
      <svg viewBox="0 0 172 110" width="154" height="99" aria-hidden="true">
        <defs>
          <linearGradient id="sheet" x2="1" y2="1">
            <stop stopColor="#fff" />
            <stop offset="1" stopColor="#dce6ff" />
          </linearGradient>
          <linearGradient id="spine" x2="1" y2="0">
            <stop stopColor="#7893ff" />
            <stop offset="0.5" stopColor="#365af5" />
            <stop offset="1" stopColor="#2943ca" />
          </linearGradient>
          <path
            id="layer"
            d="M22 35 93 4q4-2 8 0l48 23q5 3 0 6L78 65q-4 2-8 0L22 41q-6-3 0-6Z"
          />
        </defs>
        <use href="#layer" y="39" fill="#728ef6" opacity=".14" />
        <use href="#layer" y="32" fill="#304cd4" />
        <use href="#layer" y="27" fill="url(#spine)" />
        <use href="#layer" y="19" fill="#3957ed" />
        <use href="#layer" y="14" fill="#90aaff" />
        <use href="#layer" y="5" fill="#6382f7" />
        <use href="#layer" fill="url(#sheet)" stroke="#8ba4ff" />
        <g transform="matrix(.89 -.4 .9 .45 19 37)">
          <path fill="#3c5aeb" d="M4 0H84q4 0 4 4v10H0V4Q0 0 4 0Z" />
          <path
            d="M0 29h88M0 45h88M24 14v46M59 14v46"
            fill="none"
            stroke="#90aaff"
          />
          <path
            d="M7 7h11m13 0h19m16 0h12"
            stroke="white"
            opacity=".85"
            strokeWidth="2.5"
          />
          <path d="M-12 30h95v15h-95z" fill="#e3451e" />
          <path d="M-16 26h99v15h-99z" fill="#ff774c" />
          <path d="M-9 33.5H6m12 0h21m14 0h17" stroke="#fff" strokeWidth="3" />
        </g>
      </svg>
      <div>
        <strong>Здесь появится результат запроса</strong>
        <p>
          Нажмите «Запустить»
          <span className="course-shortcut">
            {' '}
            или <kbd>{modifier}</kbd> + <kbd>Enter</kbd>
          </span>
          {investigation ? '. Результат можно добавить в блокнот.' : '. Ответ проверим автоматически.'}
        </p>
      </div>
    </div>
  )
}
