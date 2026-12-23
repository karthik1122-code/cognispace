import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/funnel-display'
import '@fontsource-variable/funnel-sans'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
