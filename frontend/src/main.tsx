import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/google-sans-flex/latin-300.css'
import '@fontsource/google-sans-flex/latin-400.css'
import '@fontsource/google-sans-flex/latin-500.css'
import '@fontsource/google-sans-flex/latin-600.css'
import '@fontsource/google-sans-flex/latin-700.css'
import '@fontsource/google-sans-flex/latin-800.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
