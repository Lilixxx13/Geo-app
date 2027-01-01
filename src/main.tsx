import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/familjen-grotesk/latin-600.css'
import '@fontsource/familjen-grotesk/latin-ext-600.css'
import '@fontsource/familjen-grotesk/latin-700.css'
import '@fontsource/familjen-grotesk/latin-ext-700.css'
import '@fontsource/instrument-sans/latin-400.css'
import '@fontsource/instrument-sans/latin-ext-400.css'
import '@fontsource/instrument-sans/latin-500.css'
import '@fontsource/instrument-sans/latin-ext-500.css'
import '@fontsource/instrument-sans/latin-600.css'
import '@fontsource/instrument-sans/latin-ext-600.css'
import './styl.css'
import { App } from './App.tsx'
import { pilnujWersji } from './wersja.ts'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
pilnujWersji()
