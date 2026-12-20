import { useEffect, useState } from 'react'
import { MapPin, Plus, Trash2, Upload } from 'lucide-react'
import { onAuthStateChanged } from 'firebase/auth'
import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { loadPersistent } from '../utils/persistence'
import { auth, db } from '../services/firebase'
import { userTreesCollection } from '../services/treeStats'
import './Tree.css'

const TREE_KEY = 'green-world-tree-list'
const today = () => new Date().toISOString().slice(0, 10)
const loadTrees = () => {
  const value = loadPersistent(TREE_KEY, [])
  return Array.isArray(value) ? value : []
}
const safeLegacyId = (id, index) => `legacy_${index}_${String(id || index).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80)}`

export default function Tree() {
  const [user, setUser] = useState(() => auth?.currentUser || null)
  const [trees, setTrees] = useState([])
  const [loading, setLoading] = useState(() => Boolean(db && user))
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState(today)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!auth) return undefined
    return onAuthStateChanged(auth, setUser)
  }, [])

  useEffect(() => {
    if (!db || !user) return undefined

    let migrationStarted = false
    const treeCollection = userTreesCollection(user.uid)
    const stop = onSnapshot(treeCollection, (snapshot) => {
      setTrees(snapshot.docs.map((treeDoc) => ({ id: treeDoc.id, ...treeDoc.data() })))
      setLoading(false)

      const migrationKey = `${TREE_KEY}-migrated-${user.uid}`
      if (migrationStarted || localStorage.getItem(migrationKey)) return
      migrationStarted = true
      const oldTrees = loadTrees().filter((tree) => typeof tree?.name === 'string' && tree.name.trim())
      void Promise.all(oldTrees.map((tree, index) => setDoc(doc(treeCollection, safeLegacyId(tree.id, index)), {
        name: tree.name.trim().slice(0, 80),
        date: typeof tree.date === 'string' ? tree.date : '',
        createdAt: serverTimestamp(),
      }, { merge: true })))
        .then(() => localStorage.setItem(migrationKey, 'true'))
        .catch(() => setNotice('Эски бактар булутка көчүрүлгөн жок. Интернетти текшериңиз.'))
    }, () => {
      setLoading(false)
      setNotice('Бактарды жүктөө мүмкүн болгон жок. Кайра аракет кылыңыз.')
    })
    return stop
  }, [user])

  const add = async (event) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || !db || !user || busy) return
    setBusy(true)
    try {
      await setDoc(doc(userTreesCollection(user.uid)), {
        name: trimmedName.slice(0, 80),
        date,
        createdAt: serverTimestamp(),
      })
      setName('')
      setDate(today())
      setNotice('')
    } catch {
      setNotice('Бак сакталган жок. Интернетти текшериңиз.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id) => {
    if (!db || !user || busy) return
    setBusy(true)
    try {
      await deleteDoc(doc(userTreesCollection(user.uid), id))
      setNotice('')
    } catch {
      setNotice('Бакты өчүрүү мүмкүн болгон жок.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="page-section tree-page"><div className="container">
    <div className="page-heading"><span className="kicker">My Tree</span><h1>Өсүп жаткан бактарың</h1></div>
    {notice && <p className="tree-notice" role="alert">{notice}</p>}
    <form className="garden-form" onSubmit={add}>
      <input aria-label="Бактын аты" value={name} onChange={(event) => setName(event.target.value)} placeholder="Бактын аты" maxLength={80} required disabled={!user || busy} />
      <input aria-label="Отургузулган күнү" type="date" value={date} onChange={(event) => setDate(event.target.value)} disabled={!user || busy} />
      <button className="button primary" type="submit" disabled={!user || busy}><Plus size={18}/> Бак кошуу</button>
    </form>
    {loading
      ? <div className="empty-state" role="status">Бактар жүктөлүүдө…</div>
      : trees.length
        ? <div className="garden-grid">{trees.map((tree) => <article className="garden-card" key={tree.id}>
          <div className="tree-card-head"><div className="garden-card-icon" aria-hidden="true">🌳</div><button type="button" onClick={() => remove(tree.id)} aria-label={`${tree.name} бакты өчүрүү`} disabled={busy}><Trash2 size={17}/></button></div>
          <h3>{tree.name}</h3>
          <p><MapPin size={15}/> {tree.date ? new Date(`${tree.date}T12:00:00`).toLocaleDateString() : 'Күнү көрсөтүлгөн жок'}</p>
        </article>)}</div>
        : <div className="empty-state"><Upload/><h3>Бактар тизмеси бош</h3><p>Биринчи бакты кошуу үчүн атын жазыңыз.</p></div>}
  </div></main>
}
