import { useState } from 'react'

const USER = 'TradesByAlvin'
const PASS = 'Aezakmih3'

export default function Login({ onLogin }) {
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')

  function submit(e) {
    e.preventDefault()
    if (user === USER && pass === PASS) onLogin()
    else setError('Wrong username or password')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <h1 className="text-2xl font-bold text-white">Backtest Journal</h1>
        <p className="mt-1 text-sm text-slate-400">Sign in to see your bot results</p>

        <label className="mt-6 block text-sm text-slate-300">Username</label>
        <input
          value={user}
          onChange={(e) => setUser(e.target.value)}
          autoComplete="username"
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-emerald-500"
        />

        <label className="mt-4 block text-sm text-slate-300">Password</label>
        <input
          type="password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-emerald-500"
        />

        {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}

        <button className="mt-6 w-full rounded-lg bg-emerald-500 py-2 font-semibold text-slate-950 hover:bg-emerald-400">
          Sign in
        </button>
      </form>
    </div>
  )
}