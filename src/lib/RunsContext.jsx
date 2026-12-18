import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { parseReport } from './parseReport'
import { computeStats } from './stats'

// Every .xlsx dropped into src/reports/ is found automatically
const folderFiles = import.meta.glob('../reports/*.xlsx', { query: '?url', import: 'default', eager: true })

// ---------- tiny IndexedDB store for uploaded reports (keeps the original file bytes) ----------
const DB = 'backtest-journal'
const STORE = 'reports'
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function dbAll() {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function dbPut(rec) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(rec)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}
async function dbDelete(id) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

// ---------- helpers ----------
const toBase64 = (buf) => {
  const bytes = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
const fromBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer
const readMeta = () => {
  try {
    return JSON.parse(localStorage.getItem('runMeta') || '{}')
  } catch {
    return {}
  }
}
const download = (name, text) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

// Turns raw file bytes into a run object (or an error run if the file can't be read)
function buildRun(id, source, fileName, buffer, meta) {
  try {
    const stats = computeStats(parseReport(buffer, fileName))
    const m = meta[id] || {}
    return { id, source, fileName, name: m.name || fileName.replace(/\.xlsx$/i, ''), note: m.note || '', stats, error: null }
  } catch (e) {
    return { id, source, fileName, name: fileName, note: '', stats: null, error: e.message }
  }
}

const RunsContext = createContext(null)
export const useRuns = () => useContext(RunsContext)

export function RunsProvider({ children }) {
  const [runs, setRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentId, setCurrentIdState] = useState(localStorage.getItem('currentRun') || '')
  const [meta, setMeta] = useState(readMeta)

  // Load folder reports + saved uploads once on start
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const m = readMeta()
      const list = []
      for (const [path, url] of Object.entries(folderFiles).sort(([a], [b]) => a.localeCompare(b))) {
        const fileName = path.split('/').pop()
        try {
          const buf = await (await fetch(url)).arrayBuffer()
          list.push(buildRun('folder:' + fileName, 'folder', fileName, buf, m))
        } catch (e) {
          list.push({ id: 'folder:' + fileName, source: 'folder', fileName, name: fileName, note: '', stats: null, error: e.message })
        }
      }
      try {
        const saved = (await dbAll()).sort((a, b) => a.added - b.added)
        for (const rec of saved) list.push(buildRun(rec.id, 'upload', rec.fileName, rec.buffer, m))
      } catch {
        /* IndexedDB unavailable: uploads just won't be remembered */
      }
      if (!cancelled) {
        setRuns(list)
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const setCurrentId = useCallback((id) => {
    setCurrentIdState(id)
    localStorage.setItem('currentRun', id)
  }, [])

  // Add one or more uploaded report files
  const addFiles = useCallback(
    async (files) => {
      const m = readMeta()
      const added = []
      const problems = []
      for (const file of Array.from(files)) {
        const id = `upload:${file.name}:${file.size}:${file.lastModified}`
        if (runs.some((r) => r.id === id) || added.some((r) => r.id === id)) {
          problems.push(`${file.name} is already added`)
          continue
        }
        const buffer = await file.arrayBuffer()
        const run = buildRun(id, 'upload', file.name, buffer, m)
        if (run.error) {
          problems.push(`${file.name}: ${run.error}`)
          continue
        }
        try {
          await dbPut({ id, fileName: file.name, buffer, added: Date.now() })
        } catch {
          problems.push(`${file.name} was read but could not be saved in this browser`)
        }
        added.push(run)
      }
      if (added.length) {
        setRuns((prev) => [...prev, ...added])
        setCurrentId(added[added.length - 1].id)
      }
      return problems
    },
    [runs, setCurrentId],
  )

  const removeRun = useCallback(
    async (id) => {
      if (!id.startsWith('upload:')) return // folder files are deleted from the folder itself
      await dbDelete(id)
      setRuns((prev) => prev.filter((r) => r.id !== id))
      if (currentId === id) setCurrentId('')
    },
    [currentId, setCurrentId],
  )

  // Rename a run or change its note
  const updateRun = useCallback((id, patch) => {
    const next = { ...readMeta() }
    next[id] = { ...(next[id] || {}), ...patch }
    localStorage.setItem('runMeta', JSON.stringify(next))
    setMeta(next)
    setRuns((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }, [])

  // Backup = every uploaded file + run names and notes, in one JSON file
  const exportBackup = useCallback(async () => {
    const saved = await dbAll()
    const payload = {
      version: 1,
      meta: readMeta(),
      files: saved.map((r) => ({ id: r.id, fileName: r.fileName, added: r.added, data: toBase64(r.buffer) })),
    }
    download(`backtest-journal-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload))
  }, [])

  const importBackup = useCallback(async (file) => {
    const payload = JSON.parse(await file.text())
    if (!payload.files) throw new Error('This is not a backtest journal backup file')
    for (const f of payload.files) await dbPut({ id: f.id, fileName: f.fileName, added: f.added, buffer: fromBase64(f.data) })
    const next = { ...readMeta(), ...(payload.meta || {}) }
    localStorage.setItem('runMeta', JSON.stringify(next))
    window.location.reload()
  }, [])

  const good = useMemo(() => runs.filter((r) => r.stats), [runs])
  const current = good.find((r) => r.id === currentId) || good[0] || null

  const value = { runs, goodRuns: good, current, currentId: current?.id || '', setCurrentId, loading, addFiles, removeRun, updateRun, exportBackup, importBackup, meta }
  return <RunsContext.Provider value={value}>{children}</RunsContext.Provider>
}