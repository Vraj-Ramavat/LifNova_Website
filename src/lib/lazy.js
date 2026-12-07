import { lazy } from 'react'

/**
 * lazy() that survives a new deployment: if the old chunk is gone,
 * reload once so the browser picks up the fresh build.
 */
export function lazyWithReload(factory) {
  return lazy(() =>
    factory().catch((err) => {
      const key = 'lifnova_chunk_reload'
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1')
        window.location.reload()
        return new Promise(() => {}) // wait for the reload
      }
      throw err
    })
  )
}

// Vite fires this when a dynamic import's preload fails
window.addEventListener('vite:preloadError', (e) => {
  const key = 'lifnova_chunk_reload'
  if (!sessionStorage.getItem(key)) {
    e.preventDefault()
    sessionStorage.setItem(key, '1')
    window.location.reload()
  }
})
// a successful load clears the guard so future deploys can reload again
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('lifnova_chunk_reload'), 4000))
