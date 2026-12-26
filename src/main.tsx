import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { installMobileViewport } from './mobileViewport'
import { courseId } from './course/entry'
import { installCourseTheme } from './course/theme'
import './index.css'
import './course/course.css'

if (courseId !== null) installCourseTheme()

installMobileViewport()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
