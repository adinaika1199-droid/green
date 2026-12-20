import { Link } from 'react-router-dom'
import { ArrowRight, Camera, Leaf, Droplets, Sprout, Brain,
         HeartHandshake, Scan, TreePine, CalendarDays,
         Users, BarChart3 } from 'lucide-react'
import { LOCAL_FALLBACK_PLANTS, localizedPlantText } from '../data/plants'
import { useApp } from '../context/useApp'
import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, getCountFromServer, onSnapshot, limit, query } from 'firebase/firestore'
import { auth, db } from '../services/firebase'
import { subscribeToTreeCount } from '../services/treeStats'
import { displayProjectStat, PROJECT_STATS } from '../data/projectStats'

/* ── Localized copy ───────────────────────────────────────────── */
const L = {
  ky: {
    badge:   'AI Технология · Жаратылыш',
    h1a:     'Жашыл',
    h1b:     'Дүйнө',
    sub:     'Өсүмдүктөрдү таанып-билиңиз, бакчаңызды башкарыңыз жана жаратылышка кам көрүңүз.',
    more:    'Кеңири окуу',
    start:   'Баштоо',
    badge2:  'Келечек үчүн жаратылыш',
    trustL:  'Катталган колдонуучулар',
    innov:   'Инновациялык жаратылыш',
    innovT:  'Планетаны сактоого арналган.',
    howSub:  'Үч кадам',
    how:     'Кантип иштейт?',
    popular: 'Популярдуу өсімдүктөр',
    popSub:  'Каталогдон тандалган',
    viewAll: 'Баарын көрүү',
    statT:   'Биздин статистика',
    statS:   'Платформа маалыматтары',
    watering:'Сугаруу маалымдамасы',
    waterS:  'Өсімдүктөрүңүз сугарылышы керекпи?',
    waterT:  'Бүгүн сугаруу керек:',
    waterN:  'өсүмдүк',
    waterBtn:'Бакчаны ачуу',
    s1l: 'Өсүмдүктөр каталогдо',
    s2l: 'Колдонуучулар',
    s3l: 'Дарактар',
    statsNote: 'Базадагы так сан жүктөлгөндө жаңыртылат; азыр долбоордогу баштапкы көрсөткүчтөр көрсөтүлүүдө.',
    steps: [
      { icon: Camera,         t: 'Сүрөткө тартыңыз',          d: 'Өсүмдүктүн сүрөтүн жүктөңүз.' },
      { icon: Brain,          t: 'AI анализ жасайт',           d: 'Түрүн жана абалын аныктайт.' },
      { icon: HeartHandshake, t: 'Кам көрүү кеңеши',           d: 'Жекече план аласыз.' },
    ],
  },
  ru: {
    badge:   'AI Технология · Природа',
    h1a:     'Зелёный',
    h1b:     'Мир',
    sub:     'Определяйте растения, управляйте садом и заботьтесь о природе.',
    more:    'Узнать больше',
    start:   'Начать',
    badge2:  'Природа для будущего',
    trustL:  'Зарегистрированные пользователи',
    innov:   'Инновационная природа',
    innovT:  'Посвящаем себя сохранению планеты.',
    howSub:  'Три шага',
    how:     'Как это работает?',
    popular: 'Популярные растения',
    popSub:  'Из каталога',
    viewAll: 'Смотреть все',
    statT:   'Наша статистика',
    statS:   'Данные платформы',
    watering:'Информация о поливе',
    waterS:  'Нужно ли поливать ваши растения?',
    waterT:  'Сегодня нужен полив:',
    waterN:  'растений',
    waterBtn:'Открыть сад',
    s1l: 'Растений в каталоге',
    s2l: 'Пользователи',
    s3l: 'Деревья',
    statsNote: 'Когда база вернёт точные числа, они обновятся; пока показаны исходные значения проекта.',
    steps: [
      { icon: Camera,         t: 'Сфотографируйте',    d: 'Загрузите фото растения.' },
      { icon: Brain,          t: 'AI анализирует',     d: 'Определяет вид и состояние.' },
      { icon: HeartHandshake, t: 'Советы по уходе',    d: 'Получите персональный план.' },
    ],
  },
  en: {
    badge:   'AI Technology · Nature',
    h1a:     'Green',
    h1b:     'World',
    sub:     'Identify plants, manage your garden and care for nature.',
    more:    'Read More',
    start:   'Get Started',
    badge2:  'Nature for a sustainable future',
    trustL:  'Registered users',
    innov:   'Innovative nature',
    innovT:  'Dedicated to preserving the planet.',
    howSub:  'Three steps',
    how:     'How it works?',
    popular: 'Popular plants',
    popSub:  'From catalog',
    viewAll: 'View all',
    statT:   'Our statistics',
    statS:   'Platform data',
    watering:'Watering reminder',
    waterS:  'Do your plants need watering today?',
    waterT:  'Need watering today:',
    waterN:  'plants',
    waterBtn:'Open Garden',
    s1l: 'Plants in catalog',
    s2l: 'Users',
    s3l: 'Trees',
    statsNote: 'Live database totals replace these project defaults when available.',
    steps: [
      { icon: Camera,         t: 'Take a photo',      d: 'Upload a plant photo.' },
      { icon: Brain,          t: 'AI analyses',       d: 'Identifies species & health.' },
      { icon: HeartHandshake, t: 'Get care advice',   d: 'Receive a personal plan.' },
    ],
  },
}

export default function Home() {
  const { language } = useApp()
  const lang = ['ky', 'ru', 'en'].includes(language) ? language : 'ky'
  const t = L[lang]

  const [featured, setFeatured] = useState(() => db ? [] : LOCAL_FALLBACK_PLANTS.slice(0, 6))
  const [plantsLoading, setPlantsLoading] = useState(() => Boolean(db))
  const [stats, setStats] = useState({ plants: null, users: null, trees: null })

  useEffect(() => {
    if (!db) return undefined

    let settled = false
    const timeoutId = window.setTimeout(() => {
      if (settled) return
      settled = true
      setFeatured((current) => current.length ? current : LOCAL_FALLBACK_PLANTS.slice(0, 6))
      setPlantsLoading(false)
    }, 8000)

    const q = query(collection(db, 'plants'), limit(6))
    const unsub = onSnapshot(q, (snap) => {
      settled = true
      window.clearTimeout(timeoutId)
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      setFeatured(docs.length ? docs : LOCAL_FALLBACK_PLANTS.slice(0, 6))
      setPlantsLoading(false)
    }, () => {
      settled = true
      window.clearTimeout(timeoutId)
      setFeatured(LOCAL_FALLBACK_PLANTS.slice(0, 6))
      setPlantsLoading(false)
    })
    return () => {
      window.clearTimeout(timeoutId)
      unsub()
    }
  }, [])

  useEffect(() => {
    if (!db) return

    let active = true
    const loadCount = async (field, collectionName) => {
      try {
        const snapshot = await getCountFromServer(collection(db, collectionName))
        if (active) setStats((current) => ({ ...current, [field]: snapshot.data().count }))
      } catch {
        // Keep unavailable counts as null instead of presenting a false zero.
      }
    }
    void loadCount('plants', 'plants')
    const stopAuth = auth
      ? onAuthStateChanged(auth, (user) => {
          if (user) void loadCount('users', 'users')
          else setStats((current) => ({ ...current, users: null }))
        })
      : undefined
    const stopTreeCount = subscribeToTreeCount(
      (trees) => setStats((current) => ({ ...current, trees })),
      () => setStats((current) => ({ ...current, trees: null })),
    )

    return () => {
      active = false
      stopAuth?.()
      stopTreeCount()
    }
  }, [])

  return (
    <>
      {/* ══════════════════════════════════════════════════
          HERO — Tech Nature style (1-сурот)
      ══════════════════════════════════════════════════ */}
      <section className="tn-hero">
        {/* Full-bleed dark plant background */}
        <div className="tn-bg" aria-hidden="true">
          <div className="tn-bg-gradient" />
          {/* CSS decorative glows */}
          <div className="tn-glow tn-glow-1" />
          <div className="tn-glow tn-glow-2" />
          {/* CSS leaf shapes in background */}
          <div className="tn-bg-leaf tn-bg-leaf-1" />
          <div className="tn-bg-leaf tn-bg-leaf-2" />
          <div className="tn-bg-leaf tn-bg-leaf-3" />
          <div className="tn-bg-leaf tn-bg-leaf-4" />
          <div className="tn-bg-leaf tn-bg-leaf-5" />
        </div>

        {/* ── Main content grid ── */}
        <div className="container tn-grid">

          {/* Left copy */}
          <div className="tn-copy">
            <div className="tn-badge">
              <span className="tn-badge-dot" />
              {t.badge}
            </div>

            {/* Trust pill */}
            <div className="tn-trust">
              <div>
                <strong>{displayProjectStat(stats.users, PROJECT_STATS.users, lang)}</strong>
                <small>{t.trustL}</small>
              </div>
            </div>

            <h1 className="tn-h1">
              <span>{t.h1a}</span>
              {t.h1b}
            </h1>

            {/* Innov bullet */}
            <div className="tn-innov">
              <span className="tn-innov-dot" />
              <div>
                <strong>{t.innov}</strong>
                <p>{t.innovT}</p>
              </div>
            </div>

            <p className="tn-sub">{t.sub}</p>

            <div className="tn-actions">
              <Link className="tn-btn-outline" to="/plants">{t.more}</Link>
              <Link className="tn-btn-primary" to="/scan">
                <Scan size={16} /> {t.start}
              </Link>
            </div>
          </div>

          {/* Right floating cards */}
          <div className="tn-cards-col">

            {/* Nature badge */}
            <div className="tn-card tn-card-nature">
              <span className="tn-card-nature-icon"><TreePine size={20} /></span>
              <span>{t.badge2}</span>
            </div>

            {/* Quick links */}
            <div className="tn-quick-links">
              {[
                { icon: Scan,         label: 'AI Scan', to: '/ai-scan' },
                { icon: CalendarDays, label: lang === 'ru' ? 'Календарь' : lang === 'en' ? 'Calendar' : 'Календарь', to: '/calendar' },
                { icon: Users,        label: lang === 'ru' ? 'Сообщество' : lang === 'en' ? 'Community' : 'Коомчулук', to: '/community' },
                { icon: BarChart3,    label: lang === 'ru' ? 'Статистика' : lang === 'en' ? 'Statistics' : 'Статистика', to: '/my-garden' },
              ].map(({ icon: Icon, label, to }) => (
                <Link key={to} className="tn-quick" to={to}>
                  <Icon size={15} />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom tags */}
        <div className="tn-tags">
          {(lang === 'ru'
            ? ['Пересечение технологий и природы', 'Пионеры зелёных технологий', 'Создаём чистый мир']
            : lang === 'en'
            ? ['Intersection of technology and nature', 'Pioneering green tech', 'Creating a cleaner world']
            : ['Технология менен жаратылыштын кесилишинде', 'Жашыл технологиялардын пионерлери', 'Таза дүйнө түзүүдөбүз']
          ).map((tag) => (
            <span key={tag} className="tn-tag">{tag}</span>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          WATERING REMINDER
      ══════════════════════════════════════════════════ */}
      <section className="tn-water-section">
        <div className="container tn-water-inner">
          <div className="tn-water-icon"><Droplets size={28} /></div>
          <div className="tn-water-text">
            <strong>{t.watering}</strong>
            <p>{t.waterS}</p>
          </div>
          <div className="tn-water-stat">
            <span className="tn-water-num">3</span>
            <span>{t.waterT} 3 {t.waterN}</span>
          </div>
          <Link className="tn-water-btn" to="/my-garden">
            {t.waterBtn} <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          HOW IT WORKS
      ══════════════════════════════════════════════════ */}
      <section className="section how-section">
        <div className="container">
          <div className="section-heading centered">
            <span className="kicker">{t.howSub}</span>
            <h2>{t.how}</h2>
          </div>
          <div className="how-grid">
            {t.steps.map(({ icon: Icon, t: title, d: desc }, i) => (
              <article className="how-card" key={i}>
                <div className="how-step-num">{i + 1}</div>
                <div className="how-icon-wrap"><Icon size={26} /></div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          POPULAR PLANTS
      ══════════════════════════════════════════════════ */}
      <section className="section popular-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="kicker">{t.popSub}</span>
              <h2>{t.popular}</h2>
            </div>
            <Link className="view-all-link" to="/plants">
              {t.viewAll} <ArrowRight size={17} />
            </Link>
          </div>
          <div className="plant-grid">
            {plantsLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <article className="plant-card plant-card--skeleton" key={i} aria-hidden="true">
                    <div className="plant-image plant-image--skeleton" />
                    <div className="plant-card-body plant-card-body--skeleton">
                      <div className="skeleton-line skeleton-line--title" />
                      <div className="skeleton-line skeleton-line--sub" />
                      <div className="skeleton-line skeleton-line--meta" />
                    </div>
                  </article>
                ))
              : featured.length > 0
                ? featured.map((plant, i) => (
                    <article className="plant-card" key={plant.id}>
                      <Link to={`/plants/${plant.id}`}>
                        <div className="plant-image">
                          <img
                            src={plant.image}
                            alt={localizedPlantText(plant.name, lang)}
                            loading={i < 3 ? 'eager' : 'lazy'}
                            decoding="async"
                            width="420"
                            height="210"
                          />
                          <span className="plant-category-badge">
                            {localizedPlantText(plant.category, lang)}
                          </span>
                          <span className={`plant-difficulty diff-${i >= 4 ? 0 : i % 3}`}>
                            {i >= 4 ? 'Оңой' : ['Оңой','Орточо','Татаал'][i % 3]}
                          </span>
                        </div>
                        <div className="plant-card-body">
                          <h3>{localizedPlantText(plant.name, lang)}</h3>
                          <em>{plant.scientificName}</em>
                          <div className="plant-meta">
                            <span><Droplets size={14} /> {localizedPlantText(plant.water, lang)}</span>
                            <span><Sprout size={14} /> {localizedPlantText(plant.light, lang)}</span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  ))
                : LOCAL_FALLBACK_PLANTS.map((plant, i) => (
                    <article className="plant-card" key={i}>
                      <Link to={`/plants/${plant.id}`}>
                        <div className="plant-image">
                          <img
                            src={plant.image}
                            alt={localizedPlantText(plant.name, lang)}
                            loading={i < 3 ? 'eager' : 'lazy'}
                            decoding="async"
                            width="420"
                            height="210"
                          />
                          <span className="plant-category-badge">
                            {localizedPlantText(plant.category, lang)}
                          </span>
                          <span className={`plant-difficulty diff-${i >= 4 ? 0 : i % 3}`}>
                            {i >= 4 ? 'Оңой' : ['Оңой','Орточо','Татаал'][i % 3]}
                          </span>
                        </div>
                        <div className="plant-card-body">
                          <h3>{localizedPlantText(plant.name, lang)}</h3>
                          <em>{plant.scientificName}</em>
                          <div className="plant-meta">
                            <span><Droplets size={14} /> {localizedPlantText(plant.water, lang)}</span>
                            <span><Sprout size={14} /> {localizedPlantText(plant.light, lang)}</span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  ))
            }
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          STATISTICS
      ══════════════════════════════════════════════════ */}
      <section className="tn-stats-section">
        <div className="container">
          <div className="section-heading centered" style={{ marginBottom: '40px' }}>
            <span className="kicker" style={{ color: 'var(--accent-bright)' }}>{t.statS}</span>
            <h2 style={{ color: '#e8f5e9' }}>{t.statT}</h2>
          </div>
          <div className="tn-stats-grid">
            {[
              { v: displayProjectStat(stats.plants, PROJECT_STATS.plants, lang), l: t.s1l, icon: Leaf },
              { v: displayProjectStat(stats.users, PROJECT_STATS.users, lang), l: t.s2l, icon: Users },
              { v: displayProjectStat(stats.trees, PROJECT_STATS.trees, lang), l: t.s3l, icon: TreePine },
            ].map(({ v, l, icon: Icon }) => (
              <div className="tn-stat" key={l}>
                <span className="tn-stat-icon"><Icon size={20} /></span>
                <strong className="tn-stat-val">{v}</strong>
                <span className="tn-stat-lbl">{l}</span>
              </div>
            ))}
          </div>
          <p className="tn-stats-note">{t.statsNote}</p>
        </div>
      </section>
    </>
  )
}
