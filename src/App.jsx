import { lazyWithReload } from './lib/lazy'
import { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Landing from './landing/Landing'
import SignIn from './app/SignIn'
import { useStore } from './lib/store'

const AppShell = lazyWithReload(() => import('./app/AppShell'))

function Protected({ children }) {
  const { user } = useStore()
  if (user === undefined) return <div className="boot">LIFNOVA</div>
  if (!user) return <Navigate to="/signin" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signin" element={<SignIn />} />
      <Route
        path="/app/*"
        element={
          <Protected>
            <Suspense fallback={<div className="boot">LIFNOVA</div>}>
              <AppShell />
            </Suspense>
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
