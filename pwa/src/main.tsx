import { createRoot } from 'react-dom/client'
import { App } from './app'
import './style.css'
import './tokens.css'
import './interface-v3.css'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./service-worker.js').catch(() => {
      // The online journal remains usable if offline installation is unavailable.
    })
  })
}
