import { useEffect, useRef, useState } from 'react'
import { Check, Leaf, Trash2, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { loadPersistent, onPersistentChange, savePersistent } from '../utils/persistence'
import './Health.css'

const HEALTH_KEY = 'green-world-health-history'
const GARDEN_KEY = 'green-world-garden'
const loadArray = (key) => {
  const value = loadPersistent(key, [])
  return Array.isArray(value) ? value : []
}

const COPY = {
  ky: {
    title: 'Өсүмдүк абалы', choose: 'Өсүмдүктү тандаңыз', generic: 'Өсүмдүк', changes: 'Жалбырактын өзгөрүшү',
    placeholder: 'Мисалы: жалбырак учтары саргайып жатат', photo: 'Сүрөт кошуу', upload: 'Сүрөт жүктөө',
    save: 'Абалды сактоо', history: 'Өсүү тарыхы', empty: 'Жазуулар жок', emptyText: 'Биринчи абалды жана сүрөттү кошуңуз.',
    remove: 'Жазууну өчүрүү', imageError: 'Сүрөт 2 МБдан кичине болушу керек.', saved: 'Жазуу сакталды.', saveError: 'Сактагыч толду. Башка сүрөт тандаңыз.',
  },
  ru: {
    title: 'Состояние растения', choose: 'Выберите растение', generic: 'Растение', changes: 'Изменения листьев',
    placeholder: 'Например: кончики листьев желтеют', photo: 'Добавить фото', upload: 'Загрузить фото',
    save: 'Сохранить состояние', history: 'История роста', empty: 'Записей нет', emptyText: 'Добавьте первую заметку или фото.',
    remove: 'Удалить запись', imageError: 'Размер фото должен быть меньше 2 МБ.', saved: 'Запись сохранена.', saveError: 'Хранилище заполнено. Выберите фото меньшего размера.',
  },
  en: {
    title: 'Plant health', choose: 'Choose a plant', generic: 'Plant', changes: 'Leaf changes',
    placeholder: 'Example: leaf tips are turning yellow', photo: 'Add photo', upload: 'Upload photo',
    save: 'Save status', history: 'Growth history', empty: 'No records yet', emptyText: 'Add your first note or photo.',
    remove: 'Delete record', imageError: 'Photo must be smaller than 2 MB.', saved: 'Record saved.', saveError: 'Storage is full. Choose a smaller photo.',
  },
}

export default function Health() {
  const { i18n } = useTranslation()
  const lang = ['ky', 'ru', 'en'].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'ky'
  const copy = COPY[lang]
  const fileRef = useRef(null)
  const [plants, setPlants] = useState(() => loadArray(GARDEN_KEY))
  const [records, setRecords] = useState(() => loadArray(HEALTH_KEY))
  const [plantId, setPlantId] = useState('generic')
  const [status, setStatus] = useState('')
  const [image, setImage] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => onPersistentChange(GARDEN_KEY, (value) => {
    if (Array.isArray(value)) setPlants(value)
  }), [])

  useEffect(() => onPersistentChange(HEALTH_KEY, (value) => {
    if (Array.isArray(value)) setRecords(value)
  }), [])

  const pickPhoto = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      setNotice(copy.imageError)
      return
    }
    const reader = new FileReader()
    reader.onload = () => setImage(String(reader.result || ''))
    reader.readAsDataURL(file)
  }

  const saveRecord = (event) => {
    event.preventDefault()
    if (!status.trim() && !image) return
    const selectedPlant = plants.find((plant) => String(plant.id || plant.name) === plantId)
    const record = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`,
      plantName: selectedPlant?.name || copy.generic,
      note: status.trim(),
      image,
      date: new Date().toISOString(),
    }
    const next = [record, ...records].slice(0, 50)
    if (!savePersistent(HEALTH_KEY, next)) {
      setNotice(copy.saveError)
      return
    }
    setRecords(next)
    setStatus('')
    setImage('')
    setNotice(copy.saved)
  }

  const removeRecord = (id) => {
    const next = records.filter((record) => record.id !== id)
    if (savePersistent(HEALTH_KEY, next)) setRecords(next)
  }

  return <main className="page-section health-page">
    <div className="container">
      <div className="page-heading"><span className="kicker">Plant Health</span><h1>{copy.title}</h1></div>
      {notice && <p className="health-notice" role="status">{notice}</p>}
      <div className="health-layout">
        <form className="health-form" onSubmit={saveRecord}>
          <label>{copy.choose}
            <select value={plantId} onChange={(event) => setPlantId(event.target.value)}>
              <option value="generic">{copy.generic}</option>
              {plants.map((plant) => <option key={plant.id || plant.name} value={String(plant.id || plant.name)}>{plant.name}</option>)}
            </select>
          </label>
          <label>{copy.changes}
            <textarea value={status} onChange={(event) => setStatus(event.target.value)} placeholder={copy.placeholder} />
          </label>
          <div className="health-photo-block">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(event) => { pickPhoto(event.target.files?.[0]); event.target.value = '' }} />
            {image && <img className="health-photo-preview" src={image} alt={copy.photo} />}
            <button className="upload-box" type="button" onClick={() => fileRef.current?.click()}>
              <Upload/><span>{image ? copy.photo : copy.upload}</span>
            </button>
          </div>
          <button className="button primary health-save" type="submit" disabled={!status.trim() && !image}><Check size={17}/>{copy.save}</button>
        </form>
        <aside className="health-history">
          <span className="kicker">{copy.history}</span>
          {records.length === 0 ? <div className="empty-state"><Leaf/><h3>{copy.empty}</h3><p>{copy.emptyText}</p></div> :
            <div className="health-record-list">{records.map((record) => <article className="health-record" key={record.id}>
              <div className="health-record-head"><strong>{record.plantName}</strong><time>{new Date(record.date).toLocaleDateString(lang)}</time><button type="button" onClick={() => removeRecord(record.id)} aria-label={copy.remove}><Trash2 size={16}/></button></div>
              {record.note && <p>{record.note}</p>}
              {record.image && <img src={record.image} alt={record.plantName} />}
            </article>)}</div>}
        </aside>
      </div>
    </div>
  </main>
}
