import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Heart, ImagePlus, Leaf, MessageCircle, Search, Trash2, X, Droplets, Sun, Sprout, ShieldCheck, Lightbulb } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { loadPersistent, savePersistent, onPersistentChange } from '../utils/persistence'
import './Gallery.css'

const GALLERY_KEY = 'green-world-gallery'
const plantImage = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
const STARTER_IMAGES = [
  { src: plantImage('/plants/rose.jpg'), name: 'Роза', category: 'myFlowers', height: 300, likes: 25, comments: 4 },
  { src: plantImage('/plants/cactus.jpg'), name: 'Кактус', category: 'indoor', height: 220, likes: 18, comments: 3 },
  { src: plantImage('/plants/ficus-lyrata.jpg'), name: 'Фикус Бенджамина', category: 'indoor', height: 270, likes: 32, comments: 7 },
  { src: plantImage('/plants/echeveria.jpg'), name: 'Эхеверия', category: 'myFlowers', height: 210, likes: 14, comments: 2 },
  { src: plantImage('/plants/aloe.jpg'), name: 'Алоэ', category: 'treatment', height: 250, likes: 21, comments: 5 },
  { src: plantImage('/plants/impatiens.jpg'), name: 'Импатиенс', category: 'disease', height: 310, likes: 28, comments: 6 },
  { src: plantImage('/plants/kalanchoe.jpg'), name: 'Каланхоэ', category: 'tips', height: 230, likes: 16, comments: 3 },
  { src: plantImage('/plants/calathea.jpg'), name: 'Калатея', category: 'indoor', height: 290, likes: 24, comments: 4 },
]

const CATEGORIES = ['all', 'myFlowers', 'indoor', 'disease', 'tips', 'treatment']

const CARE_ADVICE = {
  ru: {
    heading: 'Советы по уходу за растениями',
    intro: 'Условия ухода зависят от вида растения. Начните с этих основных рекомендаций и учитывайте требования конкретного цветка.',
    tips: [
      { icon: Lightbulb, title: 'Учитывайте особенности вида', text: 'Узнайте, сколько света, воды и тепла нужно именно вашему растению. Одинаковый уход подходит не всем.' },
      { icon: Droplets, title: 'Поливайте по состоянию почвы', text: 'Проверьте верхний слой земли перед поливом. Не оставляйте воду в поддоне и используйте горшок с дренажными отверстиями.' },
      { icon: Sun, title: 'Подберите правильное освещение', text: 'Поставьте растение в место с подходящим ему светом. К прямому солнцу приучайте постепенно, чтобы не обжечь листья.' },
      { icon: Sprout, title: 'Проверьте почву и горшок', text: 'Выбирайте рыхлый грунт и горшок с отверстиями. Пересаживайте, когда корням становится тесно или почва долго не просыхает.' },
      { icon: Leaf, title: 'Подкармливайте осторожно', text: 'Вносите удобрение только в период роста и строго по инструкции. Не подкармливайте пересушенное или заболевшее растение.' },
      { icon: ShieldCheck, title: 'Регулярно осматривайте листья', text: 'Проверяйте обе стороны листьев на пятна и вредителей. Новое растение подержите отдельно, пока не убедитесь, что оно здорово.' },
    ],
  },
  ky: {
    heading: 'Өсүмдүктөрдү багуу боюнча кеңештер',
    intro: 'Ар бир өсүмдүктүн талабын эске алыңыз. Төмөнкү кеңештер жалпы багыт берет, ал эми сугаруу жана жарык түрүнө жараша өзгөрөт.',
    tips: [
      { icon: Lightbulb, title: 'Өсүмдүктүн түрүн эске алыңыз', text: 'Өсүмдүгүңүзгө канча жарык, суу жана жылуулук керек экенин билип алыңыз. Баарына бирдей кам көрүү туура эмес.' },
      { icon: Droplets, title: 'Топуракты текшерип сугарыңыз', text: 'Сугарардан мурун топурактын үстүн кармап көрүңүз. Табакчада суу калтырбаңыз жана дренаж тешиги бар идиш колдонуңуз.' },
      { icon: Sun, title: 'Жарыгын туура тандаңыз', text: 'Өсүмдүккө ылайыктуу жарык түшкөн жерге коюңуз. Түз күнгө дароо чыгарбай, акырын көндүрүңүз.' },
      { icon: Sprout, title: 'Топурак менен идишти караңыз', text: 'Бош, аба өткөргөн топурак жана тешиги бар идиш тандаңыз. Тамырына орун жетпей калганда көчүрүңүз.' },
      { icon: Leaf, title: 'Жер семирткичти этият колдонуңуз', text: 'Өсүү мезгилинде гана нускамадагы өлчөмдө бериңиз. Куураган же оорулуу өсүмдүктү азыктандырбаңыз.' },
      { icon: ShieldCheck, title: 'Жалбырактарын байкап туруңуз', text: 'Жалбырактын эки бетин тактарга жана зыянкечтерге текшериңиз. Жаңы өсүмдүктү башкалардан убактылуу бөлүп коюңуз.' },
    ],
  },
  en: {
    heading: 'Plant care tips',
    intro: 'Care varies by species. Use these basics as a starting point and check the needs of each individual plant.',
    tips: [
      { icon: Lightbulb, title: 'Know your plant', text: 'Check how much light, water, and warmth your species needs. One routine does not fit every plant.' },
      { icon: Droplets, title: 'Check the soil before watering', text: 'Feel the top layer of soil first. Do not leave water standing in the saucer, and use a pot with drainage holes.' },
      { icon: Sun, title: 'Choose suitable light', text: 'Place the plant where its light needs are met. Introduce direct sun gradually to avoid leaf scorch.' },
      { icon: Sprout, title: 'Use suitable soil and a pot', text: 'Choose an airy mix and a pot with drainage. Repot when roots become crowded or the soil stays wet too long.' },
      { icon: Leaf, title: 'Feed carefully', text: 'Fertilize during active growth and follow the label. Do not feed a very dry or unhealthy plant.' },
      { icon: ShieldCheck, title: 'Inspect leaves regularly', text: 'Check both sides of leaves for spots or pests. Keep new plants separate until you know they are healthy.' },
    ],
  },
}

const TREATMENT_GUIDES = {
  ru: {
    heading: 'Что делать, если растение заболело',
    intro: 'Похожие признаки могут иметь разные причины. Сначала проверьте почву, освещение и листья, изолируйте растение и не применяйте препараты без точного определения проблемы.',
    photoLabel: 'Фото-пример растения',
    guides: [
      { image: 'aloe.jpg', alt: 'Алоэ — пример комнатного растения', title: 'Переувлажнение и риск гнили', signs: 'Почва долго остаётся мокрой, листья желтеют или становятся мягкими.', steps: 'Временно прекратите полив, слейте воду из поддона и проверьте, свободно ли выходит вода через отверстия. Если основание растения темнеет или размягчается, осмотрите корни и удалите только явно сгнившие части чистым инструментом.', caution: 'Не пересаживайте в мокрый плотный грунт и не поливайте по расписанию, пока почва не просохла.' },
      { image: 'calathea.jpg', alt: 'Калатея — пример комнатного растения', title: 'Подозрение на вредителей', signs: 'Мелкие точки, липкость, тонкая паутина или насекомые на нижней стороне листьев.', steps: 'Отставьте растение отдельно. Осмотрите обе стороны листьев и стебли, аккуратно смойте вредителей тёплой водой и повторно проверьте растение через несколько дней.', caution: 'Не распыляйте случайные химикаты. Если вредители сохраняются, определите их вид и строго следуйте инструкции средства.' },
      { image: 'ficus-lyrata.jpg', alt: 'Фикус — пример комнатного растения', title: 'Пятна или пожелтение листьев', signs: 'На листьях появляются пятна, края желтеют или листопад усиливается.', steps: 'Проверьте влажность почвы и дренаж, уберите опавшие листья, обеспечьте проветривание без холодного сквозняка. Осмотрите растение на вредителей и отметьте, затронуты ли новые листья.', caution: 'Не удаляйте все листья и не используйте фунгицид до выяснения причины: похожие признаки бывают от перелива, холода и ожога.' },
      { image: 'echeveria.jpg', alt: 'Эхеверия — пример суккулента', title: 'Сухие края или ожог', signs: 'Появились сухие коричневые участки после перестановки на солнце или рядом с батареей.', steps: 'Переставьте растение в яркий рассеянный свет, вдали от горячего воздуха. Меняйте освещение постепенно и поливайте только с учётом потребностей этого вида.', caution: 'Повреждённые участки обычно не зеленеют снова; наблюдайте за новым ростом, а не срезайте здоровую часть листа.' },
    ],
  },
  ky: {
    heading: 'Өсүмдүк ооруса эмне кылуу керек',
    intro: 'Окшош белгилердин себеби ар башка болушу мүмкүн. Адегенде топурагын, жарыгын жана жалбырактарын текшерип, өсүмдүктү бөлүп коюңуз. Көйгөйдү тактабай дары колдонбоңуз.',
    photoLabel: 'Өсүмдүктүн мисал сүрөтү',
    guides: [
      { image: 'aloe.jpg', alt: 'Алоэ — бөлмө өсүмдүгүнүн мисалы', title: 'Ашыкча суу жана тамырдын чирүү коркунучу', signs: 'Топурак көпкө чейин ным бойдон калат, жалбырактар саргарып же жумшарып кетет.', steps: 'Убактылуу сугарбай туруңуз, табакчадагы сууну төгүп, идиштин тешиктерин текшериңиз. Өсүмдүктүн түбү карарып же жумшарса, тамырын карап, чириген бөлүктөрүн гана таза шайман менен алыңыз.', caution: 'Нымдуу, тыгыз топуракка көчүрбөңүз жана топурак кургай электе график боюнча сугарбаңыз.' },
      { image: 'calathea.jpg', alt: 'Калатея — бөлмө өсүмдүгүнүн мисалы', title: 'Зыянкечтер болушу мүмкүн', signs: 'Майда тактар, жабышкак бет, жука желе же жалбырактын астында курт-кумурскалар көрүнөт.', steps: 'Өсүмдүктү башкалардан бөлүңүз. Жалбырактын эки бетин жана сабагын карап, зыянкечтерди жылуу суу менен акырын жууп, бир нече күндөн кийин кайра текшериңиз.', caution: 'Белгисиз химиялык каражатты чачпаңыз. Зыянкечтер калса, түрүн аныктап, каражаттын нускамасын так аткарыңыз.' },
      { image: 'ficus-lyrata.jpg', alt: 'Фикус — бөлмө өсүмдүгүнүн мисалы', title: 'Жалбырактын тактары же саргайышы', signs: 'Жалбыракта тактар пайда болот, четтери саргаят же жалбырактар көбүрөөк түшөт.', steps: 'Топурактын нымдуулугун жана суунун агышын текшериңиз, түшкөн жалбырактарды алыңыз. Муздак шамал тийбеген, абасы алмашкан жерге коюп, зыянкечтерди караңыз.', caution: 'Себебин билбей туруп бардык жалбырактарды үзбөңүз жана фунгицид колдонбоңуз: белгилер ашыкча суудан, сууктан же күнгө күйүүдөн болушу мүмкүн.' },
      { image: 'echeveria.jpg', alt: 'Эхеверия — суккуленттин мисалы', title: 'Кургак четтер же күнгө күйүү', signs: 'Өсүмдүк күнгө же батареянын жанына коюлгандан кийин кургак күрөң жерлер пайда болот.', steps: 'Өсүмдүктү чачыранды жарык түшкөн, ысык аба урбаган жерге коюңуз. Жарыкка акырын көндүрүп, сугарууну ушул түрдүн талабына жараша жасаңыз.', caution: 'Бузулган жер кайра жашылданбайт. Жалбырактын дени сак бөлүгүн кеспей, жаңы өсүшүн байкаңыз.' },
    ],
  },
  en: {
    heading: 'What to do when a plant looks unwell',
    intro: 'Similar symptoms can have different causes. Check the soil, light, and leaves first, isolate the plant, and avoid treatments until the problem is identified.',
    photoLabel: 'Example plant photo',
    guides: [
      { image: 'aloe.jpg', alt: 'Aloe — example houseplant', title: 'Overwatering and possible rot', signs: 'Soil stays wet for a long time and leaves turn yellow or feel soft.', steps: 'Pause watering, empty the saucer, and check that drainage holes are clear. If the base darkens or softens, inspect the roots and remove only clearly rotten parts with a clean tool.', caution: 'Do not repot into wet, compact soil or water by schedule before the soil has dried.' },
      { image: 'calathea.jpg', alt: 'Calathea — example houseplant', title: 'Possible pests', signs: 'Tiny specks, sticky residue, fine webbing, or insects under the leaves.', steps: 'Move the plant away from others. Inspect both leaf surfaces and stems, gently rinse pests with lukewarm water, and check again after a few days.', caution: 'Avoid random chemicals. If pests remain, identify them and follow the product label exactly.' },
      { image: 'ficus-lyrata.jpg', alt: 'Ficus — example houseplant', title: 'Leaf spots or yellowing', signs: 'Spots appear, leaf edges turn yellow, or leaf drop increases.', steps: 'Check soil moisture and drainage, remove fallen leaves, and provide airflow without a cold draft. Look for pests and note whether new leaves are affected.', caution: 'Do not remove all leaves or use fungicide before identifying the cause; overwatering, cold, and sun scorch can look similar.' },
      { image: 'echeveria.jpg', alt: 'Echeveria — example succulent', title: 'Dry edges or sun scorch', signs: 'Dry brown patches appear after moving the plant into strong sun or near a heater.', steps: 'Move it to bright, indirect light away from hot air. Adjust light gradually and water according to the species’ needs.', caution: 'Damaged patches usually do not turn green again; watch new growth rather than cutting healthy leaf tissue.' },
    ],
  },
}

function loadGallery() {
  const saved = loadPersistent(GALLERY_KEY, [])
  return Array.isArray(saved) ? saved : []
}

export default function Gallery() {
  const { t, i18n } = useTranslation()
  const inputRef = useRef(null)
  const [customImages, setCustomImages] = useState(loadGallery)
  const [selected, setSelected] = useState(null)
  const [failedSources, setFailedSources] = useState(() => new Set())
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const language = ['ky', 'ru', 'en'].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'ky'
  const advice = CARE_ADVICE[language]
  const treatment = TREATMENT_GUIDES[language]

  useEffect(() => {
    savePersistent(GALLERY_KEY, customImages)
  }, [customImages])

  useEffect(() => {
    return onPersistentChange(GALLERY_KEY, (images) => {
      if (Array.isArray(images)) setCustomImages(images)
    })
  }, [])

  const addFiles = (files) => {
    Array.from(files || []).slice(0, 12).forEach((file) => {
      if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return
      const reader = new FileReader()
      reader.onload = () => setCustomImages((current) => [{
        id: crypto.randomUUID(),
        src: String(reader.result),
        name: file.name.replace(/\.[^/.]+$/, '') || t('galleryPage.newPlant'),
        category: 'myFlowers',
        height: 260,
        likes: 0,
        comments: 0,
        custom: true,
      }, ...current].slice(0, 30))
      reader.readAsDataURL(file)
    })
  }

  const removeImage = (id) => {
    setCustomImages((current) => current.filter((item) => item.id !== id))
    if (selected?.id === id) setSelected(null)
  }

  const markImageFailed = (src) => setFailedSources((current) => new Set(current).add(src))

  const images = [
    ...customImages,
    ...STARTER_IMAGES.map((item, index) => ({ ...item, id: `starter-${index}`, author: 'Айпери' })),
  ]

  const visibleImages = images.filter((image) => {
    const categoryMatches = activeCategory === 'all' || image.category === activeCategory
    const query = search.trim().toLowerCase()
    const searchMatches = !query || `${image.name} ${image.category} ${image.author || ''}`.toLowerCase().includes(query)
    return categoryMatches && searchMatches
  })
  const visibleAdvice = advice.tips.filter((tip) =>
    !search.trim() || `${tip.title} ${tip.text}`.toLocaleLowerCase(language).includes(search.trim().toLocaleLowerCase(language)),
  )
  const visibleTreatments = treatment.guides.filter((guide) =>
    !search.trim() || `${guide.title} ${guide.signs} ${guide.steps} ${guide.caution}`.toLocaleLowerCase(language).includes(search.trim().toLocaleLowerCase(language)),
  )

  return <main className="gallery-page">
    <div className="gallery-shell">
      <header className="gallery-header">
        <div className="gallery-header-left">
          <Link to="/" className="gallery-menu-button" aria-label={t('galleryPage.back')}>
            <ArrowLeft size={21}/>
          </Link>
          <h1>{t('galleryPage.title')}</h1>
        </div>
        <div className="gallery-header-actions">
          {searchOpen && <input
            className="gallery-search-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('galleryPage.search')}
            autoFocus
          />}
          <button type="button" className="gallery-icon-button" onClick={() => setSearchOpen((open) => !open)} aria-label={t('galleryPage.search')}>
            {searchOpen ? <X size={19}/> : <Search size={19}/>} 
          </button>
          <Link to="/profile" className="gallery-avatar" aria-label={t('galleryPage.profile')}>А</Link>
        </div>
      </header>

      <nav className="gallery-categories" aria-label={t('galleryPage.categories')}>
        {CATEGORIES.map((category) => <button
          type="button"
          key={category}
          className={activeCategory === category ? 'active' : ''}
          onClick={() => setActiveCategory(category)}
        >{t(`galleryPage.${category}`)}</button>)}
      </nav>

      {activeCategory === 'treatment' ? <section className="gallery-treatment" aria-live="polite">
        <header className="gallery-advice-heading">
          <span><ShieldCheck size={18}/>{t('galleryPage.treatment')}</span>
          <h2>{treatment.heading}</h2>
          <p>{treatment.intro}</p>
        </header>
        <div className="gallery-treatment-grid">
          {visibleTreatments.map((guide) => {
            const src = plantImage(`/plants/${guide.image}`)
            return <article className="gallery-treatment-card" key={guide.title}>
              <div className="gallery-treatment-photo">
                {failedSources.has(src)
                  ? <span className="gallery-image-fallback" aria-hidden="true"><Leaf size={42}/></span>
                  : <img src={src} alt={guide.alt} onError={() => markImageFailed(src)}/>}
                <span>{treatment.photoLabel}</span>
              </div>
              <div className="gallery-treatment-copy">
                <h3>{guide.title}</h3>
                <p><strong>{language === 'ru' ? 'Признаки:' : language === 'en' ? 'Signs:' : 'Белгилери:'}</strong> {guide.signs}</p>
                <p><strong>{language === 'ru' ? 'Что сделать:' : language === 'en' ? 'What to do:' : 'Эмне кылуу керек:'}</strong> {guide.steps}</p>
                <p className="gallery-treatment-caution"><strong>{language === 'ru' ? 'Важно:' : language === 'en' ? 'Important:' : 'Маанилүү:'}</strong> {guide.caution}</p>
              </div>
            </article>
          })}
          {visibleTreatments.length === 0 && <div className="gallery-empty">{t('galleryPage.notFound')}</div>}
        </div>
      </section> : activeCategory === 'tips' ? <section className="gallery-advice" aria-live="polite">
        <header className="gallery-advice-heading">
          <span><Leaf size={18}/>{t('galleryPage.tips')}</span>
          <h2>{advice.heading}</h2>
          <p>{advice.intro}</p>
        </header>
        <div className="gallery-advice-grid">
          {visibleAdvice.map(({ icon: Icon, title, text }) => <article className="gallery-advice-card" key={title}>
            <span className="gallery-advice-icon"><Icon size={22}/></span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>)}
          {visibleAdvice.length === 0 && <div className="gallery-empty">{t('galleryPage.notFound')}</div>}
        </div>
      </section> : <section className="gallery-masonry" aria-live="polite">
        {visibleImages.map((image) => <article className="gallery-card" key={image.id}>
          <button type="button" className="gallery-image-button" onClick={() => setSelected(image)} aria-label={`${image.name} ${t('galleryPage.openPhoto')}`}>
            {failedSources.has(image.src)
              ? <span className="gallery-image-fallback" aria-hidden="true"><Leaf size={42}/></span>
              : <img src={image.src} alt={image.name} onError={() => markImageFailed(image.src)} />}
            <span className="gallery-card-shade" />
            <span className="gallery-card-name">{image.name}</span>
            <span className="gallery-card-author"><span className="gallery-card-avatar">А</span>{image.author || 'Айпери'}</span>
            <span className="gallery-card-stats">
              <span><Heart size={14} fill="currentColor"/> {image.likes}</span>
              <span><MessageCircle size={14}/> {image.comments}</span>
            </span>
          </button>
          {image.custom && <button type="button" className="gallery-delete" onClick={() => removeImage(image.id)} aria-label={t('galleryPage.deletePhoto')}><Trash2 size={16}/></button>}
        </article>)}

        {visibleImages.length === 0 && <div className="gallery-empty">{t('galleryPage.notFound')}</div>}
      </section>}

      <button type="button" className="gallery-fab" onClick={() => inputRef.current?.click()} aria-label={t('galleryPage.upload')}>
        <ImagePlus size={23}/>
        <span>{t('galleryPage.upload')}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        hidden
        onChange={(event) => { addFiles(event.target.files); event.target.value = '' }}
      />

      {selected && <div className="gallery-lightbox" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}>
        <button type="button" className="gallery-lightbox-close" onClick={() => setSelected(null)} aria-label={t('galleryPage.close')}><X size={22}/></button>
        {failedSources.has(selected.src)
          ? <div className="gallery-lightbox-fallback"><Leaf size={56}/><span>{selected.name}</span></div>
          : <img src={selected.src} alt={selected.name} onError={() => markImageFailed(selected.src)}/>}
      </div>}
    </div>
  </main>
}
