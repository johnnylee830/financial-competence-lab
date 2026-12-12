import type { Activity, Session } from './types'

type Library = { sessions: Session[]; activities: Activity[] }
const database = new Promise<IDBDatabase>((resolve, reject) => {
  const open = indexedDB.open('finlab-financial-competence-v1', 1)
  open.onupgradeneeded = () => {
    open.result.createObjectStore('sessions', { keyPath: 'id' })
    open.result.createObjectStore('activities', { keyPath: 'code' })
  }
  open.onsuccess = () => resolve(open.result)
  open.onerror = () => reject(open.error)
})
export async function loadLibrary(): Promise<Library> {
  const tx = (await database).transaction(['sessions', 'activities'])
  const sessions = tx.objectStore('sessions').getAll()
  const activities = tx.objectStore('activities').getAll()
  return new Promise((resolve, reject) => {
    tx.oncomplete = () =>
      resolve({
        sessions: sessions.result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        activities: activities.result,
      })
    tx.onabort = () => reject(tx.error)
  })
}
// Insert-only for exchanges. A stale tab must never revert a newer answer or review.
export async function persist(sessions: Session[], previous?: Session, activity?: Activity): Promise<void> {
  const tx = (await database).transaction(['sessions', 'activities'], 'readwrite')
  const db = tx.objectStore('sessions')
  if (activity) tx.objectStore('activities').add(activity)
  for (const session of sessions) {
    if (!previous) db.add(session)
    else {
      const check = db.get(session.id)
      check.onsuccess = () => {
        const stored: Session | undefined = check.result
        if (
          !stored ||
          stored.events.at(-1)?.eventId !== previous.events.at(-1)?.eventId ||
          JSON.stringify(stored.review) !== JSON.stringify(previous.review)
        )
          tx.abort()
        else db.put(session)
      }
    }
  }
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? new Error('另一分頁已更新此活動'))
  })
}
