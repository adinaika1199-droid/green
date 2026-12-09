import { useState } from 'react'
import { MapPin, Plus, Trash2, Upload } from 'lucide-react'
import { loadPersistent, savePersistent } from '../utils/persistence'
import './Tree.css'

const TREE_KEY = 'green-world-tree-list'
const today = () => new Date().toISOString().slice(0, 10)
const loadTrees = () => {
  const value = loadPersistent(TREE_KEY, [])
  return Array.isArray(value) ? value : []
}

export default function Tree() {
  const [trees, setTrees] = useState(loadTrees)
  const [name, setName] = useState('')
  const [date, setDate] = useState(today)
  const [notice, setNotice] = useState('')

  const add = (event) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return
    const next = [{ id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`, name: trimmedName, date }, ...trees]
    if (!savePersistent(TREE_KEY, next)) {
      setNotice('Маалыматты сактоо мүмкүн болгон жок.')
      return
    }
    setTrees(next)
    setName('')
    setDate(today())
    setNotice('')
  }

  const remove = (id) => {
    const next = trees.filter((tree) => tree.id !== id)
    if (!savePersistent(TREE_KEY, next)) {
      setNotice('Маалыматты сактоо мүмкүн болгон жок.')
      return
    }
    setTrees(next)
  }

  return <main className="page-section tree-page"><div className="container">
    <div className="page-heading"><span className="kicker">My Tree</span><h1>Өсүп жаткан бактарың</h1></div>
    {notice && <p className="tree-notice" role="alert">{notice}</p>}
    <form className="garden-form" onSubmit={add}>
      <input aria-label="Бактын аты" value={name} onChange={(event) => setName(event.target.value)} placeholder="Бактын аты" maxLength={80} required />
      <input aria-label="Отургузулган күнү" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      <button className="button primary" type="submit"><Plus size={18}/> Бак кошуу</button>
    </form>
    {trees.length ? <div className="garden-grid">{trees.map((tree) => <article className="garden-card" key={tree.id}>
      <div className="tree-card-head"><div className="garden-card-icon" aria-hidden="true">🌳</div><button type="button" onClick={() => remove(tree.id)} aria-label={`${tree.name} бакты өчүрүү`}><Trash2 size={17}/></button></div>
      <h3>{tree.name}</h3>
      <p><MapPin size={15}/> {tree.date ? new Date(`${tree.date}T12:00:00`).toLocaleDateString() : 'Күнү көрсөтүлгөн жок'}</p>
    </article>)}</div> : <div className="empty-state"><Upload/><h3>Бактар тизмеси бош</h3><p>Биринчи бакты кошуу үчүн атын жазыңыз.</p></div>}
  </div></main>
}
