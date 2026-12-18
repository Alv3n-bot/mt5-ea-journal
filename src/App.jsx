import { useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { RunsProvider } from './lib/RunsContext'
import Login from './Login'
import Layout from './Layout'
import Dashboard from './pages/Dashboard'
import Years from './pages/Years'
import YearDetail from './pages/YearDetail'
import Trades from './pages/Trades'
import Streaks from './pages/Streaks'
import Compare from './pages/Compare'
import Import from './pages/Import'

export default function App() {
  const [authed, setAuthed] = useState(sessionStorage.getItem('tba-auth') === '1')

  if (!authed) {
    return (
      <Login
        onLogin={() => {
          sessionStorage.setItem('tba-auth', '1')
          setAuthed(true)
        }}
      />
    )
  }

  const logout = () => {
    sessionStorage.removeItem('tba-auth')
    setAuthed(false)
  }

  return (
    <RunsProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout onLogout={logout} />}>
            <Route index element={<Dashboard />} />
            <Route path="years" element={<Years />} />
            <Route path="years/:year" element={<YearDetail />} />
            <Route path="trades" element={<Trades />} />
            <Route path="streaks" element={<Streaks />} />
            <Route path="compare" element={<Compare />} />
            <Route path="import" element={<Import />} />
          </Route>
        </Routes>
      </HashRouter>
    </RunsProvider>
  )
}