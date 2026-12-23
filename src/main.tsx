import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { trackOnce } from './analytics/track'
import { App } from './App'
import './style.css'

trackOnce({ name: 'page_opened' })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
