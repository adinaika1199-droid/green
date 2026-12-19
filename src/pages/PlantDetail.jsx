import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft, Droplets, Sun, Thermometer, Cloud,
  Sprout, Leaf, Heart, ShieldCheck, Bug, Sparkles, Check, X,
} from 'lucide-react'
import { LOCAL_FALLBACK_PLANTS, localizedPlantText } from '../data/plants'
import { normalizeFirestorePlant } from '../data/normalizeFirestorePlant'
import { onSnapshot, addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db, auth } from '../services/firebase'
import { useApp } from '../context/useApp'
import { loadPersistent, savePersistent } from '../utils/persistence'

const GARDEN_KEY = 'green-world-garden'

function slugifyPlantValue(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .trim()
    .replace(/[^a-z0-9а-яё]+/gi, '-')
    .replace(/^-|-$/g, '')
}

function plantMatchesRoute(plant, routeId) {
  const routeSlug = slugifyPlantValue(routeId)
  const values = [plant.id, plant.slug, plant.name, plant.scientificName]
  const candidates = values.flatMap((value) =>
    typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value) : [],
  )
  return candidates.some((value) => slugifyPlantValue(value) === routeSlug)
}

/* ── copy ──────────────────────────────────────────────────────────────── */
const COPY = {
  ky: {
    back: 'Каталогго кайтуу',
    watering: 'Сугаруу', light: 'Жарык', temperature: 'Температура', humidity: 'Нымдуулук',
    soil: 'Топурак', care: 'Кам көрүү', benefits: 'Пайдалы жактары', diseases: 'Болушу мүмкүн болгон оорулар',
    categories: { indoor: 'Үй өсүмдүгү', garden: 'Бакча өсүмдүгү', flower: 'Гүлдүү өсүмдүк', succulent: 'Суккулент' },
    garden: 'Менин бакчага кошуу', added: 'Бакчага кошулду ✓',
    alreadyIn: 'Бакчада бар',
    loginNeeded: 'Кошуу үчүн профилиңизге кириңиз',
    favorite: 'Сүйүктүүлөргө кошуу', removeFavorite: 'Сүйүктүүлөрдөн алып салуу',
    empty: 'Өсімдүк табылган жок',
    aiHint: (name, topic) => `${name} жөнүндө: ${topic}`,
    topics: {
      soil:     'топурагы жана отургузуу',
      care:     'кам көрүү жана сугаруу',
      benefits: 'пайдалуу касиеттери',
      diseases: 'болушу мүмкүн болгон оорулары жана зыянкечтери',
    },
  },
  ru: {
    back: 'Назад в каталог',
    watering: 'Полив', light: 'Освещение', temperature: 'Температура', humidity: 'Влажность',
    soil: 'Почва', care: 'Уход', benefits: 'Польза', diseases: 'Возможные проблемы',
    categories: { indoor: 'Комнатное растение', garden: 'Садовое растение', flower: 'Цветущее растение', succulent: 'Суккулент' },
    garden: 'Добавить в мой сад', added: 'Добавлено в сад ✓',
    alreadyIn: 'Уже в саду',
    loginNeeded: 'Войдите, чтобы добавить в сад',
    favorite: 'Добавить в избранное', removeFavorite: 'Удалить из избранного',
    empty: 'Растение не найдено',
    aiHint: (name, topic) => `Расскажи подробно про ${name}: ${topic}`,
    topics: {
      soil:     'почва и пересадка',
      care:     'уход и полив',
      benefits: 'польза и применение',
      diseases: 'болезни и вредители',
    },
  },
  en: {
    back: 'Back to catalog',
    watering: 'Watering', light: 'Light', temperature: 'Temperature', humidity: 'Humidity',
    soil: 'Soil', care: 'Care', benefits: 'Benefits', diseases: 'Possible problems',
    categories: { indoor: 'Houseplant', garden: 'Garden plant', flower: 'Flowering plant', succulent: 'Succulent' },
    garden: 'Add to My Garden', added: 'Added to garden ✓',
    alreadyIn: 'Already in garden',
    loginNeeded: 'Sign in to add to garden',
    favorite: 'Add to favorites', removeFavorite: 'Remove from favorites',
    empty: 'Plant not found',
    aiHint: (name, topic) => `Tell me about ${name}: ${topic}`,
    topics: {
      soil:     'soil and repotting',
      care:     'care and watering',
      benefits: 'benefits and uses',
      diseases: 'diseases and pests',
    },
  },
}

/* ── Toast ──────────────────────────────────────────────────────────────── */
function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const id = setTimeout(onClose, 3500)
    return () => clearTimeout(id)
  }, [onClose])

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
        zIndex: 9999, display: 'flex', alignItems: 'center', gap: 10,
        padding: '12px 20px', borderRadius: 14,
        background: type === 'success' ? '#173d2c' : type === 'warn' ? '#7a5c00' : '#5c1a1a',
        color: '#fff', fontWeight: 700, fontSize: 14,
        boxShadow: '0 8px 32px rgba(0,0,0,0.22)',
        animation: 'toastIn .22s ease',
      }}
    >
      {type === 'success' ? <Check size={17} /> : <X size={17} />}
      {message}
      <button
        type="button"
        onClick={onClose}
        style={{ marginLeft: 6, background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
        aria-label="close"
      >
        <X size={15} />
      </button>
    </div>
  )
}

/* ── Main ───────────────────────────────────────────────────────────────── */
export default function PlantDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { i18n, t } = useTranslation()
  const { favorites, toggleFavorite } = useApp()
  const language = ['ky', 'ru', 'en'].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'ky'
  const copy = COPY[language]

  const [firestoreLookup, setFirestoreLookup] = useState({ id: null, resolved: !db, plant: null })
  const [gardenIds, setGardenIds]   = useState(() => (loadPersistent(GARDEN_KEY, []) || []).map((p) => p.id))
  const [addState, setAddState]     = useState('idle') // idle | adding | done
  const [toast, setToast]           = useState(null)   // { message, type }

  /* ── Firestore plant listener ── */
  useEffect(() => {
    if (!db || !id) return undefined
    const unsub = onSnapshot(
      collection(db, 'plants'),
      (snap) => {
        const matchedDoc = snap.docs.find((item) => plantMatchesRoute(
          normalizeFirestorePlant({ id: item.id, ...item.data() }),
          id,
        ))
        setFirestoreLookup({
          id,
          resolved: true,
          plant: matchedDoc
            ? normalizeFirestorePlant({ id: matchedDoc.id, ...matchedDoc.data() })
            : null,
        })
      },
      () => setFirestoreLookup({ id, resolved: true, plant: null }),
    )
    return unsub
  }, [id])

  const firestorePlant  = firestoreLookup.id === id ? firestoreLookup.plant : null
  const firestorePending = Boolean(db && (firestoreLookup.id !== id || !firestoreLookup.resolved))
  const fallbackPlant = LOCAL_FALLBACK_PLANTS.find((item) => plantMatchesRoute(item, id)) || null
  const plant = firestorePlant || fallbackPlant

  const name    = plant ? localizedPlantText(plant.name, language) : ''
  const categoryLabel = plant
    ? copy.categories[plant.categoryKey] || localizedPlantText(plant.category, language)
    : ''
  const isFav   = favorites.includes(plant?.id ?? '')
  const inGarden = gardenIds.includes(plant?.id ?? '')

  /* ── Add to My Garden ─────────────────────────────────────────────────── */
  const addToGarden = async () => {
    if (!plant) return
    if (inGarden) { navigate('/my-garden'); return }

    // Not logged-in hint (soft — still allow local save)
    const user = auth?.currentUser
    if (!user) {
      setToast({ message: copy.loginNeeded, type: 'warn' })
    }

    setAddState('adding')
    const now      = new Date()
    const iso      = now.toISOString()
    const dateStr  = iso.slice(0, 10)
    const localId  = plant.id || crypto.randomUUID()

    const draft = {
      id:               localId,
      name:             localizedPlantText(plant.name, language),
      scientificName:   plant.scientificName || '',
      category:         localizedPlantText(plant.category, language),
      date:             dateStr,
      wateringFrequency: 7,
      lastWatered:      dateStr,
      initialHeight:    0,
      growthStage:      language === 'ru' ? 'Росток' : language === 'en' ? 'Seedling' : 'Көчөт',
      history:          [{ id: crypto.randomUUID(), type: 'added', title: language === 'ru' ? 'Растение добавлено' : language === 'en' ? 'Plant added' : 'Өсүмдүк кошулду', date: iso, note: '' }],
      growth:           [{ id: crypto.randomUUID(), type: 'growth', height: 0, leaves: 0, stage: 'Seedling', date: iso }],
      note:             '',
      image:            plant.image || '',
      icon:             plant.image || '',
      wateredAt:        iso,
      createdAt:        iso,
    }

    // 1. Save to localStorage immediately (always)
    try {
      const existing = loadPersistent(GARDEN_KEY, []) || []
      const alreadyLocal = existing.some((p) => p.id === localId)
      if (!alreadyLocal) {
        const next = [draft, ...existing]
        savePersistent(GARDEN_KEY, next)
        setGardenIds((prev) => [...prev, localId])
      }
    } catch { /* storage full — ignore */ }

    // 2. If logged in, also persist to Firestore
    if (user && db) {
      try {
        await addDoc(collection(db, 'gardens'), {
          ...draft,
          uid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      } catch { /* offline — local copy is enough */ }
    }

    setAddState('done')
    setToast({ message: copy.added, type: 'success' })
  }

  /* ── Open AI Chat with pre-filled question ────────────────────────────── */
  const openAiChat = (topicKey) => {
    if (!plant) return
    const plantName = localizedPlantText(plant.name, language)
    const topic     = copy.topics[topicKey]
    const question  = copy.aiHint(plantName, topic)

    // Build a minimal plant context for the AI
    const plantCtx = {
      scientificName: plant.scientificName || '',
      names: { ky: localizedPlantText(plant.name, 'ky'), ru: localizedPlantText(plant.name, 'ru'), en: localizedPlantText(plant.name, 'en') },
    }

    navigate('/ai-chat', {
      state: {
        plantChatHandoff: {
          id:       `${plant.id}-${topicKey}-${Date.now()}`,
          question,
          plant:    plantCtx,
        },
      },
    })
  }

  /* ── Loading / not-found states ── */
  if (!plant && firestorePending)
    return (
      <main className="page-section">
        <div className="container empty-state" aria-live="polite">
          <Leaf size={38} />
          <p>{language === 'ru' ? 'Загрузка…' : language === 'en' ? 'Loading…' : 'Жүктөлүүдө…'}</p>
        </div>
      </main>
    )

  if (!plant)
    return (
      <main className="page-section">
        <div className="container empty-state">
          <Leaf size={38} />
          <h2>{copy.empty}</h2>
          <Link className="button primary" to="/plants">{copy.back}</Link>
        </div>
      </main>
    )

  /* ── Render ─────────────────────────────────────────────────────────────*/
  const addLabel = addState === 'done' || inGarden ? copy.added : copy.garden

  return (
    <main className="page-section plant-detail-page">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <style>{`
        @keyframes toastIn { from { opacity:0; transform:translateX(-50%) translateY(12px) } to { opacity:1; transform:translateX(-50%) translateY(0) } }
      `}</style>

      <div className="container">
        <Link className="back-link" to="/plants">
          <ArrowLeft size={18} />{copy.back}
        </Link>

        {/* ── Hero layout ── */}
        <div className="detail-layout">
          <div className="detail-image">
            <img src={plant.image} alt={name} />
            <span className="detail-category">
              {categoryLabel}
            </span>
          </div>

          <div className="detail-copy">
            <div className="detail-title-row">
              <div>
                <span className="kicker">{categoryLabel}</span>
                <h1>{name}</h1>
                <em className="scientific">{plant.scientificName}</em>
              </div>
              <button
                type="button"
                className={`detail-favorite${isFav ? ' active' : ''}`}
                onClick={() => toggleFavorite(plant.id)}
                aria-label={isFav ? copy.removeFavorite : copy.favorite}
              >
                <Heart size={21} fill={isFav ? 'currentColor' : 'none'} />
              </button>
            </div>

            <p className="detail-description">
              {localizedPlantText(plant.description, language)}
            </p>

            {/* ── Care grid ── */}
            <div className="detail-care-grid">
              <article>
                <Droplets />
                <span>
                  <small>{copy.watering}</small>
                  <strong>{localizedPlantText(plant.water, language)}</strong>
                </span>
              </article>
              <article>
                <Sun />
                <span>
                  <small>{copy.light}</small>
                  <strong>{localizedPlantText(plant.light, language)}</strong>
                </span>
              </article>
              <article>
                <Thermometer />
                <span>
                  <small>{copy.temperature}</small>
                  <strong>{plant.temperature}</strong>
                </span>
              </article>
              <article>
                <Cloud />
                <span>
                  <small>{copy.humidity}</small>
                  <strong>{plant.humidity}</strong>
                </span>
              </article>
            </div>

            {/* ── Add to garden button ── */}
            <button
              type="button"
              className={`button primary detail-add${addState === 'done' || inGarden ? ' detail-add--done' : ''}`}
              onClick={addToGarden}
              disabled={addState === 'adding'}
            >
              {addState === 'adding'
                ? <><Sprout size={19} style={{ animation: 'spin 1s linear infinite' }} />{language === 'ru' ? 'Добавляется…' : language === 'en' ? 'Adding…' : 'Кошулууда…'}</>
                : addState === 'done' || inGarden
                  ? <><Check size={19} />{addLabel}</>
                  : <><Sprout size={19} />{copy.garden}</>}
            </button>
          </div>
        </div>

        {/* ── Info cards — clickable → AI chat ── */}
        <div className="plant-info-cards">
          {[
            { key: 'soil',     icon: Leaf,       label: copy.soil,     text: plant.soil },
            { key: 'care',     icon: Sparkles,   label: copy.care,     text: plant.care },
            { key: 'benefits', icon: ShieldCheck, label: copy.benefits, text: plant.benefits },
            { key: 'diseases', icon: Bug,         label: copy.diseases, text: plant.diseases },
          ].map(({ key, icon: Icon, label, text }) => (
            <button
              key={key}
              type="button"
              className="plant-info-card"
              onClick={() => openAiChat(key)}
              aria-label={`${label} — ${t('plants.aiAsk')}`}
            >
              <div className="plant-info-icon"><Icon /></div>
              <div className="plant-info-content">
                <h2>{label}</h2>
                <p>{localizedPlantText(text, language)}</p>
                <span className="plant-info-ask">
                  {t('plants.aiAsk')}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </main>
  )
}
