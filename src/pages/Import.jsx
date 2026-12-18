import { useRef, useState } from 'react'
import { useRuns } from '../lib/RunsContext'
import { btn, btn2, Card, field, PageTitle } from '../components/ui'

export default function Import() {
  const { runs, addFiles, removeRun, updateRun, exportBackup, importBackup, setCurrentId, currentId } = useRuns()
  const fileRef = useRef(null)
  const backupRef = useRef(null)
  const [msgs, setMsgs] = useState([])
  const [busy, setBusy] = useState(false)

  async function onFiles(e) {
    if (!e.target.files.length) return
    setBusy(true)
    setMsgs(await addFiles(e.target.files))
    setBusy(false)
    e.target.value = ''
  }

  async function onBackup(e) {
    const f = e.target.files[0]
    if (!f) return
    try {
      await importBackup(f)
    } catch (err) {
      setMsgs([err.message])
    }
    e.target.value = ''
  }

  return (
    <div className="space-y-4">
      <PageTitle>Runs & import</PageTitle>

      <Card title="Add a report">
        <p className="mb-3 text-sm text-slate-400">
          Upload the MT5 Strategy Tester report saved as .xlsx. You can pick several files at once. Uploaded runs are remembered in this browser only.
        </p>
        <input ref={fileRef} type="file" accept=".xlsx" multiple onChange={onFiles} className="hidden" />
        <button className={btn} disabled={busy} onClick={() => fileRef.current.click()}>
          {busy ? 'Reading…' : 'Choose report files'}
        </button>
        {msgs.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm text-amber-400">
            {msgs.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-slate-500">
          Reports placed in the project folder src/reports/ are found automatically (new files appear after a page refresh, and after a redeploy once the site is online).
        </p>
      </Card>

      <Card title={`Your runs (${runs.length})`}>
        <div className="space-y-3">
          {runs.map((r) => (
            <div key={r.id} className={`rounded-lg border p-3 ${r.id === currentId ? 'border-emerald-600' : 'border-slate-800'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <input className={`${field} w-64 font-medium`} value={r.name} onChange={(e) => updateRun(r.id, { name: e.target.value })} />
                <span className="text-xs text-slate-500">
                  {r.fileName} · {r.source === 'folder' ? 'from src/reports' : 'uploaded'}
                </span>
                <span className="ml-auto flex gap-2">
                  {r.stats && (
                    <button className={btn2} onClick={() => setCurrentId(r.id)} disabled={r.id === currentId}>
                      {r.id === currentId ? 'Showing' : 'Show this run'}
                    </button>
                  )}
                  {r.source === 'upload' && (
                    <button className={btn2} onClick={() => confirm(`Remove "${r.name}"?`) && removeRun(r.id)}>
                      Remove
                    </button>
                  )}
                </span>
              </div>
              {r.stats ? (
                <p className="mt-2 text-xs text-slate-400">
                  {r.stats.meta.expert} · {r.stats.meta.symbol} · {r.stats.meta.period} · {r.stats.overall.trades} trades
                </p>
              ) : (
                <p className="mt-2 text-sm text-rose-400">Could not read this file: {r.error}</p>
              )}
              <textarea
                className={`${field} mt-2 w-full`}
                rows={2}
                placeholder="Note about this run (what you changed, what you want to remember)"
                value={r.note}
                onChange={(e) => updateRun(r.id, { note: e.target.value })}
              />
            </div>
          ))}
          {!runs.length && <p className="text-sm text-slate-500">No runs yet</p>}
        </div>
      </Card>

      <Card title="Backup">
        <p className="mb-3 text-sm text-slate-400">
          Clearing your browser data deletes uploaded runs, run names, run notes and trade notes. Download a backup now and then. The backup holds uploaded files and run names and notes. Reports in src/reports are not part of it because they live in the project.
        </p>
        <div className="flex gap-2">
          <button className={btn2} onClick={exportBackup}>
            Export backup
          </button>
          <input ref={backupRef} type="file" accept=".json" onChange={onBackup} className="hidden" />
          <button className={btn2} onClick={() => backupRef.current.click()}>
            Import backup
          </button>
        </div>
      </Card>
    </div>
  )
}