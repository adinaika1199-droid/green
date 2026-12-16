import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Heart, Droplets, Sun, Leaf, ArrowLeft, Trash2 } from 'lucide-react'
import { localizedPlantText } from '../data/plants'
import { useApp } from '../context/useApp'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../services/firebase'
import { useEffect, useMemo, useState } from 'react'
import './Favorites.css'

function normalizeFirestorePlant(doc) {
  const d = doc
  const name = typeof d.name === 'object' ? d.name : { ky: d.name || '', ru: d.name || '', en: d.name || '' }
  const category = typeof d.category === 'object' ? d.category : {
    ky: d.category || d.type || 'Үй өсүмдүктөрү',
    ru: d.category || d.type || 'Комнатное',
    en: d.category || d.type || 'Indoor',
  }
  return {
    id: d.id,
    scientificName: d.scientificName || '',
    name, category,
    light: typeof d.light === 'object' ? d.light : { ky: d.light || '', ru: d.light || '', en: d.light || '' },
    water: typeof d.water === 'object' ? d.water : { ky: d.water || '', ru: d.water || '', en: d.water || '' },
    image: d.image || '/plants/aloe.jpg',
    _fromFirestore: true,
  }
}

const copy = {
  ky: {
    title:    'Сүйүктүүлөрүм',
    sub:      'Жүрөк белгиси койгон өсүмдүктөрүм',
    back:     'Артка',
    empty:    'Азырынча сүйүктүү өсүмдүк жок.',
    emptySub: 'Каталогдон өсүмдүктүн жүрөгүн басып белгилеңиз.',
    goPlants: 'Каталогго өтүү',
    clear:    'Баарын тазалоо',
    plants:   'өсүмдүк',
    view:     'Толук маалымат',
    remove:   'Сүйүктүүлөрдөн алып салуу',
  },
  ru: {
    title:    'Избранное',
    sub:      'Растения, которые вы отметили',
    back:     'Назад',
    empty:    'Избранных растений пока нет.',
    emptySub: 'Нажмите на сердечко у растения в каталоге.',
    goPlants: 'Перейти в каталог',
    clear:    'Очистить всё',
    plants:   'растений',
    view:     'Подробнее',
    remove:   'Удалить из избранного',
  },
  en: {
    title:    'My Favourites',
    sub:      'Plants you have hearted',
    back:     'Back',
    empty:    'No favourites yet.',
    emptySub: 'Tap the heart icon on any plant in the catalog.',
    goPlants: 'Browse catalog',
    clear:    'Clear all',
    plants:   'plants',
    view:     'View details',
    remove:   'Remove from favourites',
  },
}

export default function Favorites() {
  const { i18n } = useTranslation()
  const language = ['ky', 'ru', 'en'].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'ky'
  const t = copy[language]
  const { favorites, toggleFavorite } = useApp()
  const navigate = useNavigate()

  const [firestorePlants, setFirestorePlants] = useState([])

  useEffect(() => {
    if (!db) return undefined
    const unsub = onSnapshot(
      collection(db, 'plants'),
      (snapshot) => {
        const docs = snapshot.docs.map((d) => normalizeFirestorePlant({ id: d.id, ...d.data() }))
        setFirestorePlants(docs)
      },
      () => setFirestorePlants([]),
    )
    return unsub
  }, [])

  // Жалаң Firestore'дон — favorites ID'лери дал келгендер
  const favPlants = useMemo(
    () => firestorePlants.filter((p) => favorites.includes(p.id)),
    [firestorePlants, favorites],
  )

  const clearAll = () => {
    favorites.forEach((id) => toggleFavorite(id))
  }

  return (
    <main className="page-section fav-page">
      <div className="container">

        {/* ── Header ── */}
        <header className="fav-header">
          <button type="button" className="fav-back" onClick={() => navigate(-1)}>
            <ArrowLeft size={18} /> {t.back}
          </button>
          <div className="fav-heading">
            <h1>{t.title}</h1>
            <p>{t.sub}</p>
          </div>
          <div className="fav-toolbar">
            <div className="fav-summary">
              <span className="fav-icon" aria-hidden="true"><Heart size={19} fill="currentColor" /></span>
              <span className="fav-count">{favPlants.length} {t.plants}</span>
            </div>
            {favPlants.length > 0 && (
              <button type="button" className="fav-clear" onClick={clearAll}>
                <Trash2 size={16} /> {t.clear}
              </button>
            )}
          </div>
        </header>

        {/* ── Empty state ── */}
        {favPlants.length === 0 && (
          <div className="fav-empty">
            <Heart size={48} className="fav-empty-icon" />
            <h2>{t.empty}</h2>
            <p>{t.emptySub}</p>
            <Link className="fav-go-btn" to="/plants">{t.goPlants}</Link>
          </div>
        )}

        {/* ── Grid ── */}
        {favPlants.length > 0 && (
          <div className="fav-grid">
            {favPlants.map((plant) => {
              const name  = localizedPlantText(plant.name, language)
              const water = localizedPlantText(plant.water, language)
              const light = localizedPlantText(plant.light, language)
              return (
                <article className="fav-card" key={plant.id}>
                  <Link className="fav-card-img" to={`/plants/${plant.id}`}>
                    <img src={plant.image} alt={name} />
                    <span>{localizedPlantText(plant.category, language)}</span>
                  </Link>
                  <button
                    type="button"
                    className="fav-card-remove"
                    onClick={() => toggleFavorite(plant.id)}
                    aria-label={t.remove}
                    title={t.remove}
                  >
                    <Heart size={18} fill="currentColor" />
                  </button>
                  <div className="fav-card-body">
                    <Link to={`/plants/${plant.id}`}>
                      <h2>{name}</h2>
                      {plant.scientificName && <em>{plant.scientificName}</em>}
                    </Link>
                    <div className="fav-card-meta">
                      {water && <span><Droplets size={14} />{water}</span>}
                      {light && <span><Sun size={14} />{light}</span>}
                    </div>
                    <Link className="fav-view-btn" to={`/plants/${plant.id}`}>
                      <Leaf size={14} /> {t.view}
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
