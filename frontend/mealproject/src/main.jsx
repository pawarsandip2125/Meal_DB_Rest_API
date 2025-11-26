import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import func from './func.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <func></func>
  </StrictMode>,
)
