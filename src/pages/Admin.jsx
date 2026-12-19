import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { collection, deleteDoc, doc, getDocs, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { Activity, CalendarDays, ChartNoAxesCombined, Check, ChevronDown, ChevronRight, CircleHelp, Flower2, ImagePlus, LayoutDashboard, Leaf, LogOut, Menu, Moon, Pencil, Plus, Search, Settings2, ShieldCheck, Sun, Trash2, UserCheck, Users, X } from 'lucide-react'
import { auth, db } from '../services/firebase'
import { useTranslation } from 'react-i18next'
import { useApp } from '../context/useApp'
import { isAdmin } from '../utils/adminAccess'

const initialForm = { name: '', type: 'Үй өсүмдүгү', scientificName: '', description: '', date: '' }
const navigation = [
  { id: 'dashboard', label: 'Башкы бет', icon: LayoutDashboard },
  { id: 'plants', label: 'Өсүмдүктөр', icon: Leaf },
  { id: 'events', label: 'Иш-чаралар', icon: CalendarDays },
  { id: 'users', label: 'Колдонуучулар', icon: Users },
]

const adminCopy = {
  ky:{menu:'МЕНЮ',panel:'Админ панель',dashboard:'Башкы бет',plants:'Өсүмдүктөр',events:'Иш-чаралар',users:'Колдонуучулар',logout:'Чыгуу',help:'Жардам керекпи?',helpText:'Платформаны башкаруу боюнча кеңештер.',getHelp:'Жардам алуу',administrator:'Администратор',active:'Система активдүү',hello:'Кайырлуу күн! 👋',welcome:'Жашыл дүйнөнү бирге өстүрөбүз',welcomeText:'Платформаңыздын бүгүнкү абалы жана акыркы жаңылыктары.',usersLabel:'Колдонуучулар',plantsLabel:'Өсүмдүктөр',eventsLabel:'Иш-чаралар',statusLabel:'Платформа статусу',statusValue:'Активдүү',statusTrend:'Баары жакшы иштеп жатат',userTrend:'Катталган аккаунттар',catalog:'КАТАЛОГ',community:'КООМЧУЛУК',catalogManagement:'КАТАЛОГДУ БАШКАРУУ',registeredAccounts:'Платформада катталган чыныгы аккаунттар',latest:'Акыркы өсүмдүктөр',latestText:'Жакында кошулган өсүмдүктөрдүн тизмеси',viewAll:'Баарын көрүү',addPlant:'Өсүмдүк кошуу',search:'Өсүмдүктүн атын издөө...',searchUsers:'Email же аты боюнча издөө...',joined:'Катталган күнү',verified:'Ырасталган',pending:'Ырастала элек',total:'жалпы',noUsers:'Колдонуучулар азырынча жок',noUsersText:'Аккаунт түзгөн колдонуучулар бул жерде көрүнөт.',noMatches:'Издөөгө ылайык колдонуучу табылган жок.',usersError:'Колдонуучуларды жүктөө мүмкүн болгон жок. Firestore эрежелерин администраторго окууга уруксат бергидей жаңыртыңыз.',loadingUsers:'Колдонуучулар жүктөлүүдө…',name:'Аты',save:'Сактоо',cancel:'Жокко чыгаруу',edit:'Өзгөртүү',delete:'Өчүрүү',photo:'Сүрөт жүктөө',inCatalog:'Каталогдо',onPlatform:'Платформада',addEvent:'Иш-чара кошуу',noDescription:'Сүрөттөмө жок',plantsInFirestore:'өсүмдүк Firestore базасында',eventsInFirestore:'иш-чара Firestore базасында',fixPhotos:'Сүрөттөрдү оңдоо',catalogSection:'КАТАЛОГДУ БАШКАРУУ',newEvent:'ЖАҢЫ ИШ-ЧАРА',plantCatalog:'ӨСҮМДҮК КАТАЛОГУ',editEntry:'Маалыматты өзгөртүү',addEventTitle:'Иш-чара кошуу',addPlantTitle:'Өсүмдүк кошуу',formIntro:'Маалыматты толтуруп, сүрөт жүктөңүз.',eventName:'Иш-чаранын аталышы',plantName:'Өсүмдүктүн аталышы',eventExample:'Мисалы: Жазгы фестиваль',plantExample:'Мисалы: Монстера',type:'Түрү',houseplant:'Үй өсүмдүгү',outdoor:'Ачык аба',succulent:'Суккулент',gardenTree:'Бак дарагы',scientificName:'Илимий аталышы',eventType:'Иш-чаранын түрү',eventDate:'Өтүү күнү',description:'Кыскача сүрөттөмө',shortInfo:'Кыскача маалымат…',preview:'Алдын ала көрүү',uploadPhoto:'Сүрөт жүктөө',imageFormat:'JPG же PNG, 10 МБга чейин',changePhoto:'Алмаштыруу',choosePhoto:'Тандоо',saving:'Сакталууда…',securityStatus:'Коопсуздук абалы',securityText:'Firebase менен корголгон администратордук сессия.',protected:'Корголгон',expandCatalog:'Өсүмдүк каталогун байытыңыз',expandCatalogText:'Жаңы өсүмдүктөрдү кошуп, колдонуучуларга кам көрүү боюнча көбүрөөк маалымат бериңиз.'},
  ru:{menu:'МЕНЮ',panel:'Админ-панель',dashboard:'Главная',plants:'Растения',events:'События',users:'Пользователи',logout:'Выйти',help:'Нужна помощь?',helpText:'Советы по управлению платформой.',getHelp:'Получить помощь',administrator:'Администратор',active:'Система активна',hello:'Добрый день! 👋',welcome:'Вместе сделаем мир зелёнее',welcomeText:'Текущее состояние и последние обновления платформы.',usersLabel:'Пользователи',plantsLabel:'Растения',eventsLabel:'События',statusLabel:'Статус платформы',statusValue:'Активна',statusTrend:'Все работает нормально',userTrend:'Зарегистрированные аккаунты',catalog:'КАТАЛОГ',community:'СООБЩЕСТВО',catalogManagement:'УПРАВЛЕНИЕ КАТАЛОГОМ',registeredAccounts:'Реальные аккаунты, зарегистрированные на платформе',latest:'Последние растения',latestText:'Недавно добавленные растения',viewAll:'Посмотреть все',addPlant:'Добавить растение',search:'Поиск растений...',searchUsers:'Поиск по имени или email...',joined:'Дата регистрации',verified:'Подтверждён',pending:'Не подтверждён',total:'всего',noUsers:'Пользователей пока нет',noUsersText:'Здесь появятся реальные зарегистрированные аккаунты.',noMatches:'По запросу пользователи не найдены.',usersError:'Не удалось загрузить пользователей. Обновите правила Firestore, чтобы разрешить администратору чтение.',loadingUsers:'Загрузка пользователей…',name:'Название',save:'Сохранить',cancel:'Отмена',edit:'Изменить',delete:'Удалить',photo:'Загрузить фото',inCatalog:'В каталоге',onPlatform:'На платформе',addEvent:'Добавить событие',noDescription:'Описание не добавлено',plantsInFirestore:'растений в Firestore',eventsInFirestore:'мероприятий в Firestore',fixPhotos:'Исправить фото',catalogSection:'УПРАВЛЕНИЕ КАТАЛОГОМ',newEvent:'НОВОЕ МЕРОПРИЯТИЕ',plantCatalog:'КАТАЛОГ РАСТЕНИЙ',editEntry:'Редактировать',addEventTitle:'Добавить событие',addPlantTitle:'Добавить растение',formIntro:'Заполните поля и при необходимости загрузите фото.',eventName:'Название мероприятия',plantName:'Название растения',eventExample:'Напр. Весенний фестиваль',plantExample:'Напр. Монстера',type:'Тип',houseplant:'Комнатное растение',outdoor:'Открытый воздух',succulent:'Кактус/Суккулент',gardenTree:'Садовое дерево',scientificName:'Научное название',eventType:'Тип мероприятия',eventDate:'Дата проведения',description:'Краткое описание',shortInfo:'Краткая информация о растении…',preview:'Предпросмотр',uploadPhoto:'Загрузить фото',imageFormat:'JPG или PNG, до 10 МБ',changePhoto:'Изменить',choosePhoto:'Выбрать',saving:'Сохранение…',securityStatus:'Состояние безопасности',securityText:'Администраторская сессия защищена Firebase.',protected:'Защищено',expandCatalog:'Расширьте каталог растений',expandCatalogText:'Добавляйте новые растения и делитесь полезной информацией с пользователями.'},
  en:{menu:'MENU',panel:'Admin Panel',dashboard:'Dashboard',plants:'Plants',events:'Events',users:'Users',logout:'Logout',help:'Need help?',helpText:'Platform management tips and guidance.',getHelp:'Get help',administrator:'Administrator',active:'System active',hello:'Good day! 👋',welcome:'Let us grow a greener world together',welcomeText:'Current platform status and recent updates.',usersLabel:'Users',plantsLabel:'Plants',eventsLabel:'Events',statusLabel:'Platform status',statusValue:'Active',statusTrend:'Everything is running normally',userTrend:'Registered accounts',catalog:'CATALOG',community:'COMMUNITY',catalogManagement:'CATALOG MANAGEMENT',registeredAccounts:'Real accounts registered on the platform',latest:'Latest plants',latestText:'Recently added plants',viewAll:'View all',addPlant:'Add plant',search:'Search plants...',searchUsers:'Search by name or email...',joined:'Joined',verified:'Verified',pending:'Email not verified',total:'total',noUsers:'No users yet',noUsersText:'Real registered accounts will appear here.',noMatches:'No users match your search.',usersError:'Could not load users. Update Firestore rules to allow admin read access.',loadingUsers:'Loading users…',name:'Name',save:'Save',cancel:'Cancel',edit:'Edit',delete:'Delete',photo:'Upload photo',inCatalog:'In catalog',onPlatform:'On platform',addEvent:'Add event',noDescription:'No description added',plantsInFirestore:'plants in Firestore',eventsInFirestore:'events in Firestore',fixPhotos:'Fix photos',catalogSection:'CATALOG MANAGEMENT',newEvent:'NEW EVENT',plantCatalog:'PLANT CATALOG',editEntry:'Edit entry',addEventTitle:'Add event',addPlantTitle:'Add plant',formIntro:'Fill in the fields and optionally upload a photo.',eventName:'Event name',plantName:'Plant name',eventExample:'e.g. Spring festival',plantExample:'e.g. Monstera',type:'Type',houseplant:'Houseplant',outdoor:'Outdoor plant',succulent:'Cactus/Succulent',gardenTree:'Garden tree',scientificName:'Scientific name',eventType:'Event type',eventDate:'Event date',description:'Short description',shortInfo:'Brief information…',preview:'Preview',uploadPhoto:'Upload photo',imageFormat:'JPG or PNG, up to 10 MB',changePhoto:'Change',choosePhoto:'Choose',saving:'Saving…',securityStatus:'Security status',securityText:'The administrator session is protected by Firebase.',protected:'Protected',expandCatalog:'Expand the plant catalog',expandCatalogText:'Add new plants and provide users with useful care information.'},
}

const HELP_GUIDE = {
  ky: {
    title: 'Админ панелине жардам',
    intro: 'Керектүү бөлүмдү тандаңыз — тиешелүү бетке түз өтөсүз.',
    note: 'Колдонуучулар тизмеси Firestore эрежелерин жарыялагандан кийин көрүнөт.',
    close: 'Жабуу',
    steps: [
      { page: 'plants', title: 'Өсүмдүктөрдү башкаруу', text: 'Өсүмдүк кошуп, сүрөтүн жана маалыматтарын өзгөртүңүз же каталогдон алып салыңыз.', action: 'Өсүмдүктөргө өтүү' },
      { page: 'events', title: 'Иш-чараларды башкаруу', text: 'Жамаат үчүн жаңы иш-чара кошуп, датасын жана сүрөттөмөсүн түзөтүңүз.', action: 'Иш-чараларга өтүү' },
      { page: 'users', title: 'Колдонуучуларды көрүү', text: 'Катталган аккаунттарды, email ырастоосун жана катталган күнүн текшериңиз.', action: 'Колдонуучуларга өтүү' },
    ],
  },
  ru: {
    title: 'Помощь по админ-панели',
    intro: 'Выберите нужный раздел — панель сразу откроет соответствующую страницу.',
    note: 'Список пользователей появится после публикации правил Firestore.',
    close: 'Закрыть',
    steps: [
      { page: 'plants', title: 'Управление растениями', text: 'Добавляйте растения, меняйте фото и сведения или удаляйте записи из каталога.', action: 'Открыть растения' },
      { page: 'events', title: 'Управление событиями', text: 'Создавайте события для сообщества и редактируйте даты и описания.', action: 'Открыть события' },
      { page: 'users', title: 'Просмотр пользователей', text: 'Проверяйте зарегистрированные аккаунты, подтверждение email и дату регистрации.', action: 'Открыть пользователей' },
    ],
  },
  en: {
    title: 'Admin panel help',
    intro: 'Choose a section to jump directly to its management page.',
    note: 'The user directory appears after the Firestore rules are published.',
    close: 'Close',
    steps: [
      { page: 'plants', title: 'Manage plants', text: 'Add plants, update their photos and details, or remove catalog entries.', action: 'Open plants' },
      { page: 'events', title: 'Manage events', text: 'Create community events and edit their dates and descriptions.', action: 'Open events' },
      { page: 'users', title: 'View users', text: 'Check registered accounts, email verification, and registration dates.', action: 'Open users' },
    ],
  },
}

function formatDate(value, lang = 'ky') {
  const date = value?.toDate ? value.toDate() : value ? new Date(value) : null
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'ky-KG'
  const fallback = lang === 'ru' ? 'Недавно добавлено' : lang === 'en' ? 'Recently added' : 'Жаңы кошулган'
  return date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat(locale, { day:'numeric', month:'short', year:'numeric' }).format(date)
    : fallback
}

function localizedValue(value, lang = 'ky') {
  if (typeof value === 'string') return value
  if (!value || typeof value !== 'object') return ''
  return value[lang] || value.ky || value.ru || value.en || ''
}

function compressImageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Сүрөттү окуу мүмкүн болгон жок.'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('Сүрөттүн форматы туура эмес.'))
      image.onload = () => {
        const maxDimension = 512
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        const context = canvas.getContext('2d')
        if (!context) { reject(new Error('Сүрөттү иштетүү мүмкүн болгон жок.')); return }
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.65))
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

function waitAtMost(promise, milliseconds, message) {
  let timeoutId
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timeoutId = window.setTimeout(() => reject(new Error(message)), milliseconds)
    }),
  ]).finally(() => window.clearTimeout(timeoutId))
}

const ADMIN_LANGUAGES = [
  { code: 'ky', label: 'Кыргызча', short: 'KY' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'en', label: 'English', short: 'EN' },
]

function AdminLanguagePicker({ value, onChange, language }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const selected = ADMIN_LANGUAGES.find((item) => item.code === value) || ADMIN_LANGUAGES[0]
  const ariaLabel = language === 'ru' ? 'Язык интерфейса' : language === 'en' ? 'Interface language' : 'Интерфейстин тили'

  useEffect(() => {
    if (!open) return undefined
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return <div className="admin-language-picker" ref={rootRef}>
    <button
      type="button"
      className={`admin-language-trigger${open ? ' is-open' : ''}`}
      onClick={() => setOpen((current) => !current)}
      aria-label={ariaLabel}
      aria-haspopup="listbox"
      aria-expanded={open}
    >
      <span className="admin-language-label">{selected.label}</span>
      <ChevronDown className={open ? 'admin-language-chevron is-open' : 'admin-language-chevron'} size={15}/>
    </button>
    {open && <div className="admin-language-menu" role="listbox" aria-label={ariaLabel}>
      {ADMIN_LANGUAGES.map((option) => <button
        type="button"
        role="option"
        aria-selected={value === option.code}
        className={`admin-language-option${value === option.code ? ' is-selected' : ''}`}
        key={option.code}
        onClick={() => { onChange(option.code); setOpen(false) }}
      >
        <span className="admin-language-option-short">{option.short}</span>
        <span>{option.label}</span>
        {value === option.code && <Check size={15} className="admin-language-option-check"/>}
      </button>)}
    </div>}
  </div>
}

export default function Admin() {
  const navigate = useNavigate()
  const { language, setLanguage, theme, toggleTheme } = useApp()
  const lang = ['ky','ru','en'].includes(language) ? language : 'ky'
  const t = adminCopy[lang]
  const helpGuide = HELP_GUIDE[lang]
  const [user, setUser] = useState(() => auth ? undefined : null)
  const [activePage, setActivePage] = useState('dashboard')
  const [plants, setPlants] = useState([])
  const [events, setEvents] = useState([])
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(() => Boolean(db))
  const [usersError, setUsersError] = useState('')
  const [search, setSearch] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [loadError, setLoadError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  useEffect(() => {
    if (!auth) return undefined
    return onAuthStateChanged(auth, (nextUser) => {
      if (nextUser && !isAdmin(nextUser)) {
        void signOut(auth)
        setUser(null)
        return
      }
      setUser(nextUser)
    })
  }, [])

  useEffect(() => {
    if (!helpOpen) return undefined
    const handleHelpKey = (event) => {
      if (event.key === 'Escape') setHelpOpen(false)
    }
    document.addEventListener('keydown', handleHelpKey)
    return () => document.removeEventListener('keydown', handleHelpKey)
  }, [helpOpen])

  useEffect(() => {
    if (!user || !db) return undefined
    const stopPlants = onSnapshot(collection(db, 'plants'), (snapshot) => {
      setPlants(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => {
        const aDate = a.createdAt?.toMillis?.() || 0
        const bDate = b.createdAt?.toMillis?.() || 0
        return bDate - aDate
      }))
      setLoadError('')
    }, () => setLoadError('Өсүмдүктөрдү окууга уруксат жок. Firestore эрежелерин текшериңиз.'))
    const stopEvents = onSnapshot(collection(db, 'events'), (snapshot) => setEvents(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))), () => {})
    const stopUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => {
        const aDate = a.createdAt?.toMillis?.() || 0
        const bDate = b.createdAt?.toMillis?.() || 0
        return bDate - aDate
      }))
      setUsersError('')
      setUsersLoading(false)
    }, () => {
      setUsersError(t.usersError)
      setUsersLoading(false)
    })
    return () => { stopPlants(); stopEvents(); stopUsers() }
  }, [user, t.usersError])

  const filteredUsers = useMemo(() => {
    const needle = userSearch.trim().toLocaleLowerCase()
    if (!needle) return users
    return users.filter((item) => `${item.displayName || ''} ${item.email || ''}`.toLocaleLowerCase().includes(needle))
  }, [users, userSearch])
  const displayedUsersError = usersError || (!db && user ? t.usersError : '')

  const filteredPlants = useMemo(() => plants.filter((plant) => localizedValue(plant.name, lang).toLocaleLowerCase(lang).includes(search.toLocaleLowerCase(lang))), [plants, search, lang])

  const fetchPlants = async () => {
    if (!db) return
    const snapshot = await getDocs(collection(db, 'plants'))
    setPlants(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)))
  }

  const openModal = (kind, item = null) => {
    setForm(item ? { name: localizedValue(item.name, lang), type: translateCategory(localizedValue(item.category || item.type, lang), 'ky') || 'Үй өсүмдүгү', scientificName: item.scientificName || '', description: localizedValue(item.description, lang), date: item.date || '' } : initialForm)
    setImageFile(null)
    setImagePreview(item?.image || '')
    setModal({ kind, item, newId: item ? null : doc(collection(db, kind === 'event' ? 'events' : 'plants')).id })
  }

  const handleImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      setNotice('Сүрөт 10 МБдан кичине болушу керек.')
      return
    }
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const saveItem = async (event) => {
    event.preventDefault()
    if (!db || !auth?.currentUser) { window.alert('Firebase менен байланыш жок.'); return }
    setSaving(true)
    try {
      if (!modal) throw new Error('Форма сактоого даяр эмес. Терезени кайра ачып көрүңүз.')
      if (!form.name.trim()) throw new Error('Атын толтуруңуз.')
      const isEvent = modal.kind === 'event'
      const collectionName = isEvent ? 'events' : 'plants'
      const image = imageFile
        ? await waitAtMost(compressImageToBase64(imageFile), 15_000, 'Сүрөттү иштетүү 15 секунддан ашты. Башка сүрөт тандаңыз же сүрөтсүз сактаңыз.')
        : modal.item?.image || ''
      const data = {
        name: form.name.trim(),
        ...(isEvent ? { type: form.type.trim(), description: form.description.trim(), image, date: form.date, updatedAt: serverTimestamp() }
          : { category: form.type, scientificName: form.scientificName.trim(), description: form.description.trim(), image, updatedAt: serverTimestamp() }),
      }
      const savePromise = modal.item
        ? updateDoc(doc(db, collectionName, modal.item.id), data)
        : setDoc(doc(db, collectionName, modal.newId), { ...data, createdAt: serverTimestamp(), createdBy: auth.currentUser.uid })
      await waitAtMost(savePromise, 20_000, 'Firebase 20 секунд ичинде жооп берген жок. Интернет жана Firestore эрежелерин текшериңиз; сүрөтсүз кайра аракет кылыңыз.')
      setForm(initialForm)
      setImageFile(null)
      setImagePreview('')
      setModal(null)
      void fetchPlants().catch((error) => window.alert(`Сакталды, бирок тизме жаңырган жок: ${error.message}`))
      setNotice(isEvent ? 'Иш-чара сакталды.' : 'Өсүмдүк сакталды.')
    } catch (error) {
      const message = error.code === 'permission-denied'
        ? 'Firestore уруксат бербеди. Firebase Console’до жаңырылган firestore.rules жана storage.rules эрежелерин жарыялаңыз жана авторизацияланган аккаунтта киргендигиңизди текшериңиз.'
        : error.code === 'unavailable'
          ? 'Firebase жеткиликсиз. Интернетти текшерип, кайра аракет кылыңыз.'
          : error.message || 'Сактоо ишке ашкан жок.'
      window.alert(message)
    } finally { setSaving(false) }
  }

  const removeItem = async (kind, item) => {
    const label = kind === 'event' ? 'иш-чараны' : 'өсүмдүктү'
    if (!window.confirm(`«${item.name}» ${label} өчүрөсүзбү?`)) return
    try {
      await deleteDoc(doc(db, kind === 'event' ? 'events' : 'plants', item.id))
      setNotice('Маалымат өчүрүлдү.')
    } catch (error) { setNotice(error.message || 'Өчүрүү ишке ашкан жок.') }
  }

  // Туура эмес сүрөттөрдү туура Unsplash сүрөттөрү менен алмаштыруу
  const fixBadImages = async () => {
    if (!db) return
    // name.ky → туура сүрөт URL
    const CORRECT = {
      'Гибискус':   'https://images.unsplash.com/photo-1593710023226-ced8e38e0734?auto=format&fit=crop&w=900&q=85',
      'Жалбыз':     'https://images.unsplash.com/photo-1628556270448-d31b2f2ba2fe?auto=format&fit=crop&w=900&q=85',
      'Жасмин':     'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=85',
      'Кун карама': 'https://images.unsplash.com/photo-1543788799-e3f570e5a1e0?auto=format&fit=crop&w=900&q=85',
      'Ромашка':    'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=85',
      'Рейхан':     'https://images.unsplash.com/photo-1618375569909-3c8616cf7733?auto=format&fit=crop&w=900&q=85',
      'Хавортия':   'https://images.unsplash.com/photo-1512428813834-c702c7702b78?auto=format&fit=crop&w=900&q=85',
      'Алоэ':       'https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?auto=format&fit=crop&w=900&q=85',
    }
    let count = 0
    for (const plant of plants) {
      const nameKy = typeof plant.name === 'object' ? (plant.name?.ky || '') : (plant.name || '')
      if (CORRECT[nameKy]) {
        try {
          await updateDoc(doc(db, 'plants', plant.id), { image: CORRECT[nameKy] })
          count++
        } catch { /* skip */ }
      }
    }
    setNotice(`✅ ${count} өсүмдүктүн сүрөтү алмаштырылды.`)
  }

  const logout = async () => {
    await signOut(auth)
    navigate('/admin/login', { replace: true })
  }

  if (user === undefined) return <main className="admin-loading-screen">Кирүү текшерилүүдө…</main>
  if (!user) return <Navigate to="/admin/login" replace />

  const title = t[activePage] || t.dashboard
  const themeToggleLabel = theme === 'dark'
    ? (lang === 'ru' ? 'Включить светлую тему' : lang === 'en' ? 'Switch to light theme' : 'Ачык теманы күйгүзүү')
    : (lang === 'ru' ? 'Включить тёмную тему' : lang === 'en' ? 'Switch to dark theme' : 'Караңгы теманы күйгүзүү')
  const visiblePlants = activePage === 'dashboard' ? plants.slice(0, 5) : filteredPlants

  return <main className="admin-shell">
    <aside className={`admin-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
      <a className="admin-brand" href="/"><span className="admin-brand-mark"><Leaf size={23}/></span><span>GREEN <b>WORLD</b><small>{t.panel}</small></span></a>
      <p className="admin-nav-caption">{t.menu}</p>
      <nav className="admin-nav" aria-label="Админ навигациясы">
        {navigation.map(({ id, icon: Icon }) => {
          const label = t[id] || id
          return <button key={id} type="button" className={activePage === id ? 'active' : ''} onClick={() => { setActivePage(id); setSidebarOpen(false) }}><Icon size={19}/><span>{label}</span>{activePage === id && <ChevronRight size={16}/>}</button>
        })}
      </nav>
      <div className="admin-sidebar-spacer" />
      <div className="admin-help-card"><span><CircleHelp size={18}/></span><strong>{t.help}</strong><p>{t.helpText}</p><button type="button" onClick={() => setHelpOpen(true)}>{t.getHelp}<ChevronRight size={14}/></button></div>
      <button type="button" className="admin-logout" onClick={logout}><LogOut size={18}/>{t.logout}</button>
      <div className="admin-user"><div className="admin-user-avatar">{user.email?.[0]?.toUpperCase() || 'A'}</div><span><strong>{t.administrator}</strong><small>{user.email}</small></span><Settings2 size={17}/></div>
    </aside>
    {sidebarOpen && <button type="button" className="admin-mobile-scrim" aria-label="Менюну жабуу" onClick={() => setSidebarOpen(false)} />}

    <section className="admin-main">
      <header className="admin-topbar">
        <button type="button" className="admin-menu-toggle" onClick={() => setSidebarOpen((open) => !open)} aria-label={sidebarOpen ? (lang === 'ru' ? 'Закрыть меню' : lang === 'en' ? 'Close menu' : 'Менюну жабуу') : (lang === 'ru' ? 'Открыть меню' : lang === 'en' ? 'Open menu' : 'Менюну ачуу')} aria-expanded={sidebarOpen}><Menu size={21}/></button>
        <div><span className="admin-breadcrumb">{t.panel} <ChevronRight size={14}/> <b>{title}</b></span><h1>{activePage === 'dashboard' ? t.hello : title}</h1></div>
        <div className="admin-topbar-right"><span className="admin-live"><i/> {t.active}</span><button type="button" className="admin-theme-toggle" onClick={toggleTheme} aria-label={themeToggleLabel} title={themeToggleLabel} aria-pressed={theme === 'dark'}>{theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}</button><AdminLanguagePicker value={lang} onChange={setLanguage} language={lang}/><div className="admin-top-avatar">{user.email?.[0]?.toUpperCase() || 'A'}</div></div>
      </header>

      <div className="admin-content">
        {notice && <div className="admin-toast" role="status"><Check size={17}/>{notice}<button type="button" onClick={() => setNotice('')} aria-label="Жабуу"><X size={16}/></button></div>}
        {activePage === 'dashboard' && <>
          <div className="admin-welcome"><div><span>GREEN WORLD · {t.panel}</span><h2>{t.welcome}</h2><p>{t.welcomeText}</p></div><div className="admin-welcome-art"><Leaf size={76}/><span/><i/></div></div>
          <div className="admin-stats-grid">
            <StatCard icon={Users} tone="mint" label={t.usersLabel} value={usersLoading ? '…' : users.length.toLocaleString(lang)} trend={t.userTrend} />
            <StatCard icon={Leaf} tone="blue" label={t.plantsLabel} value={plants.length} trend={t.inCatalog} />
            <StatCard icon={CalendarDays} tone="orange" label={t.eventsLabel} value={events.length} trend={t.onPlatform} />
            <StatCard icon={Activity} tone="violet" label={t.statusLabel} value={t.statusValue} trend={t.statusTrend} status />
          </div>
          <section className="admin-panel-card">
            <div className="admin-panel-heading"><div><span className="admin-section-kicker">{t.catalog}</span><h2>{t.latest}</h2><p>{t.latestText}</p></div><button className="admin-outline-button" onClick={() => setActivePage('plants')}>{t.viewAll} <ChevronRight size={16}/></button></div>
            <PlantTable items={visiblePlants} onEdit={(item) => openModal('plant', item)} onDelete={(item) => removeItem('plant', item)} error={loadError} />
          </section>
          <div className="admin-bottom-grid"><div className="admin-tip-card"><span className="admin-tip-icon"><Flower2 size={21}/></span><div><strong>{t.expandCatalog}</strong><p>{t.expandCatalogText}</p></div><button onClick={() => openModal('plant')} aria-label={t.addPlant}><Plus size={18}/></button></div><div className="admin-platform-card"><span className="admin-platform-icon"><ShieldCheck size={21}/></span><div><strong>{t.securityStatus}</strong><p>{t.securityText}</p></div><b>{t.protected}</b></div></div>
        </>}

        {activePage === 'plants' && <section className="admin-panel-card admin-page-card"><div className="admin-panel-heading"><div><span className="admin-section-kicker">{t.catalogManagement}</span><h2>{t.plants}</h2><p>{plants.length} {t.plantsInFirestore}</p></div><div style={{display:'flex',gap:'8px'}}><button className="admin-outline-button" onClick={fixBadImages} title={t.fixPhotos}>🔄 {t.fixPhotos}</button><button className="admin-primary-button" onClick={() => openModal('plant')}><Plus size={18}/> {t.addPlant}</button></div></div><label className="admin-search"><Search size={17}/><input placeholder={t.search} value={search} onChange={(event) => setSearch(event.target.value)}/></label><PlantTable items={filteredPlants} onEdit={(item) => openModal('plant', item)} onDelete={(item) => removeItem('plant', item)} error={loadError}/></section>}

        {activePage === 'events' && <section className="admin-panel-card admin-page-card"><div className="admin-panel-heading"><div><span className="admin-section-kicker">{t.community}</span><h2>{t.events}</h2><p>{events.length} {t.eventsInFirestore}</p></div><button className="admin-primary-button" onClick={() => openModal('event')}><Plus size={18}/> {t.addEvent}</button></div><div className="admin-event-list">{events.map((item)=><article className="admin-event-row" key={item.id}><div className="admin-event-icon"><CalendarDays size={20}/></div><div><strong>{item.name}</strong><span>{item.description || t.noDescription}</span></div><time>{formatDate(item.date || item.createdAt, lang)}</time><button onClick={()=>openModal('event',item)} aria-label={t.edit}><Pencil size={16}/></button><button className="danger" onClick={()=>removeItem('event',item)} aria-label={t.delete}><Trash2 size={16}/></button></article>)}</div></section>}

        {activePage === 'users' && <section className="admin-panel-card admin-page-card">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-section-kicker">{t.community}</span>
              <h2>{t.users}</h2>
              <p>{t.registeredAccounts}</p>
            </div>
            <div className="admin-users-total"><Users size={18}/><strong>{usersLoading ? '…' : users.length.toLocaleString(lang)}</strong><span>{t.total}</span></div>
          </div>
          <label className="admin-search admin-users-search"><Search size={17}/><input placeholder={t.searchUsers} value={userSearch} onChange={(event) => setUserSearch(event.target.value)}/></label>
          <div className="admin-user-list" aria-live="polite">
            {usersLoading && <div className="admin-users-message"><span className="admin-users-spinner"/>{t.loadingUsers}</div>}
            {!usersLoading && displayedUsersError && <div className="admin-users-message is-error"><CircleHelp size={20}/>{displayedUsersError}</div>}
            {!usersLoading && !displayedUsersError && filteredUsers.length === 0 && <div className="admin-users-message"><Users size={22}/><strong>{userSearch ? t.noMatches : t.noUsers}</strong><span>{userSearch ? '' : t.noUsersText}</span></div>}
            {!usersLoading && !displayedUsersError && filteredUsers.map((item) => {
              const email = item.email || ''
              const displayName = item.displayName || email.split('@')[0] || item.id
              return <article className="admin-user-row" key={item.id}>
                <span className="admin-user-row-avatar">{displayName.slice(0, 1).toLocaleUpperCase()}</span>
                <span className="admin-user-row-identity"><strong>{displayName}</strong><small>{email || item.id}</small></span>
                <span className={`admin-user-status ${item.emailVerified ? 'is-verified' : 'is-pending'}`}>
                  {item.emailVerified && <UserCheck size={14}/>} {item.emailVerified ? t.verified : t.pending}
                </span>
                <time title={t.joined} aria-label={`${t.joined}: ${formatDate(item.createdAt, lang)}`}>{formatDate(item.createdAt, lang)}</time>
              </article>
            })}
          </div>
        </section>}
      </div>
    </section>

    {modal && (
      <div
        className="admin-modal-backdrop"
        role="presentation"
        onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null) }}
      >
        <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title">

          {/* ── Header ── */}
          <header>
            <div>
              <span className="admin-section-kicker">
                {modal.kind === 'event'
                  ? t.newEvent
                  : t.plantCatalog}
              </span>
              <h2 id="admin-modal-title">
                {modal.item
                  ? t.editEntry
                  : modal.kind === 'event'
                    ? t.addEventTitle
                    : t.addPlantTitle}
              </h2>
              <p>
                {t.formIntro}
              </p>
            </div>
            <button type="button" className="admin-modal-close" onClick={() => setModal(null)} aria-label="Жабуу">
              <X size={18} />
            </button>
          </header>

          {/* ── Form ── */}
          <form onSubmit={saveItem}>
            <div className="admin-modal-body">

              {/* Photo upload — full width */}
              <label className="admin-image-upload admin-field-full">
                <input type="file" accept="image/*" onChange={handleImage} />
                {imagePreview
                  ? <img src={imagePreview} alt={lang === 'ru' ? 'Предпросмотр' : lang === 'en' ? 'Preview' : 'Алдын ала көрүү'} />
                  : (
                    <span>
                      <ImagePlus size={28} />
                      <b>{t.uploadPhoto}</b>
                      <small>{t.imageFormat}</small>
                    </span>
                  )}
                <span className="admin-image-change-btn">
                  <ImagePlus size={13} />
                  {imagePreview
                    ? t.changePhoto
                    : t.choosePhoto}
                </span>
              </label>

              {/* Name — full width */}
              <div className="admin-field admin-field-full">
                <span className="admin-field-label">
                    {modal.kind === 'event' ? t.eventName : t.plantName}
                  {' *'}
                </span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={
                    modal.kind === 'event' ? t.eventExample : t.plantExample
                  }
                />
              </div>

              {/* Plant-specific: Type + Scientific name */}
              {modal.kind === 'plant' && (<>
                <div className="admin-field">
                  <span className="admin-field-label">
                    {t.type}
                  </span>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="Үй өсүмдүгү">{t.houseplant}</option>
                    <option value="Ачык аба">{t.outdoor}</option>
                    <option value="Суккулент">{t.succulent}</option>
                    <option value="Бак дарагы">{t.gardenTree}</option>
                  </select>
                </div>

                <div className="admin-field">
                  <span className="admin-field-label">
                    {t.scientificName}
                  </span>
                  <input
                    value={form.scientificName}
                    onChange={(e) => setForm({ ...form, scientificName: e.target.value })}
                    placeholder="Monstera deliciosa"
                  />
                </div>
              </>)}

              {/* Event-specific: Type + Date */}
              {modal.kind === 'event' && (<>
                <div className="admin-field">
                  <span className="admin-field-label">
                    {t.eventType}
                  </span>
                  <input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
                </div>

                <div className="admin-field">
                  <span className="admin-field-label">
                    {t.eventDate}
                  </span>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
              </>)}

              {/* Description — full width */}
              <div className="admin-field admin-field-full">
                <span className="admin-field-label">
                  {t.description}
                </span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={t.shortInfo}
                />
              </div>
            </div>

            {/* ── Footer ── */}
            <div className="admin-modal-footer">
              <button type="button" className="admin-modal-cancel" onClick={() => setModal(null)}>
                {t.cancel}
              </button>
              <button type="submit" className="admin-modal-save" disabled={saving}>
                {saving
                  ? t.saving
                  : <><Check size={16} /> {t.save}</>}
              </button>
            </div>
          </form>

        </section>
      </div>
    )}

    {helpOpen && <div className="admin-help-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setHelpOpen(false) }}>
      <section className="admin-help-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-help-title">
        <header>
          <div><span className="admin-help-dialog-icon"><CircleHelp size={20}/></span><div><span className="admin-section-kicker">{t.panel}</span><h2 id="admin-help-title">{helpGuide.title}</h2><p>{helpGuide.intro}</p></div></div>
          <button type="button" className="admin-modal-close" onClick={() => setHelpOpen(false)} aria-label={helpGuide.close} autoFocus><X size={18}/></button>
        </header>
        <div className="admin-help-guide-list">
          {helpGuide.steps.map((step, index) => <article key={step.page}>
            <span className="admin-help-guide-number">{index + 1}</span>
            <div><h3>{step.title}</h3><p>{step.text}</p><button type="button" onClick={() => { setActivePage(step.page); setHelpOpen(false) }}>{step.action}<ChevronRight size={15}/></button></div>
          </article>)}
        </div>
        <p className="admin-help-note"><ShieldCheck size={16}/>{helpGuide.note}</p>
      </section>
    </div>}
  </main>
}

function StatCard({ icon: Icon, tone, label, value, trend, status = false }) {
  return <article className="admin-stat-card"><span className={`admin-stat-icon ${tone}`}><Icon size={21}/></span><span className="admin-stat-label">{label}</span><strong className={status ? 'admin-status-value' : ''}>{value}</strong><small className={status ? 'admin-status-trend' : ''}>{status && <i/>}{trend}</small><ChartNoAxesCombined className={`admin-stat-decoration ${tone}`} size={49}/></article>
}

// Категория которгуч: Firestore'дон кандай тилде сакталганына карабастан которулат
const CATEGORY_TRANSLATIONS = {
  // Кыргызча ачкычтар
  'Үй өсүмдүгү':   { ky: 'Үй өсүмдүгү',   ru: 'Комнатное растение', en: 'Houseplant' },
  'Ачык аба':       { ky: 'Ачык аба',       ru: 'Открытый воздух',   en: 'Outdoor plant' },
  'Суккулент':      { ky: 'Суккулент',      ru: 'Кактус/Суккулент',  en: 'Cactus/Succulent' },
  'Бак дарагы':     { ky: 'Бак дарагы',     ru: 'Садовое дерево',    en: 'Garden tree' },
  // Орусча ачкычтар (эски маалымат болсо)
  'Комнатное растение': { ky: 'Үй өсүмдүгү',   ru: 'Комнатное растение', en: 'Houseplant' },
  'Открытый воздух':    { ky: 'Ачык аба',       ru: 'Открытый воздух',   en: 'Outdoor plant' },
  'Наружное растение':  { ky: 'Ачык аба',       ru: 'Наружное растение', en: 'Outdoor plant' },
  'Кактус/Суккулент':   { ky: 'Суккулент',      ru: 'Кактус/Суккулент',  en: 'Cactus/Succulent' },
  'Садовое дерево':     { ky: 'Бак дарагы',     ru: 'Садовое дерево',    en: 'Garden tree' },
  // Англисче ачкычтар
  'Houseplant':         { ky: 'Үй өсүмдүгү',   ru: 'Комнатное растение', en: 'Houseplant' },
  'Outdoor plant':      { ky: 'Ачык аба',       ru: 'Открытый воздух',   en: 'Outdoor plant' },
  'Cactus/Succulent':   { ky: 'Суккулент',      ru: 'Кактус/Суккулент',  en: 'Cactus/Succulent' },
  'Garden tree':        { ky: 'Бак дарагы',     ru: 'Садовое дерево',    en: 'Garden tree' },
}

function translateCategory(raw, lang) {
  if (!raw) return '—'
  const entry = CATEGORY_TRANSLATIONS[raw]
  if (entry) return entry[lang] || entry.ky
  return raw
}

function PlantTable({ items, onEdit, onDelete, error }) {
  const { i18n } = useTranslation()
  const locale = ['ky','ru','en'].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'ky'
  const columns = locale === 'ru'
    ? ['РАСТЕНИЕ','ТИП','ДАТА ДОБАВЛЕНИЯ','ДЕЙСТВИЯ']
    : locale === 'en'
      ? ['PLANT','TYPE','ADDED DATE','ACTIONS']
      : ['ӨСҮМДҮК','ТҮРҮ','КОШУЛГАН КҮНҮ','АРАКЕТТЕР']
  if (error) return <div className="admin-empty admin-error-state"><CircleHelp size={25}/><strong>{locale==='ru'?'Данные не загружены':locale==='en'?'Data could not be loaded':'Маалымат жүктөлгөн жок'}</strong><span>{error}</span></div>
  if (items.length === 0) return <div className="admin-empty"><Leaf size={27}/><strong>{locale==='ru'?'Растений пока нет':locale==='en'?'No plants yet':'Азырынча өсүмдүк жок'}</strong><span>{locale==='ru'?'Добавьте первое растение':locale==='en'?'Add your first plant':'Жаңы өсүмдүктү кошкондо бул тизмеде көрүнөт.'}</span></div>
  return <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{columns[0]}</th><th>{columns[1]}</th><th>{columns[2]}</th><th>{columns[3]}</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td data-label={columns[0]}><div className="admin-plant-cell"><img src={item.image || '/plants/aloe.jpg'} alt=""/><span><strong>{localizedValue(item.name, locale) || '—'}</strong><small>{item.scientificName || '—'}</small></span></div></td><td data-label={columns[1]}><span className="admin-category-pill">{translateCategory(localizedValue(item.category || item.type, locale), locale)}</span></td><td data-label={columns[2]}>{formatDate(item.createdAt, locale)}</td><td data-label={columns[3]}><div className="admin-row-actions"><button type="button" onClick={() => onEdit(item)} aria-label={locale==='ru'?'Изменить':locale==='en'?'Edit':'Өзгөртүү'}><Pencil size={16}/></button><button type="button" className="danger" onClick={() => onDelete(item)} aria-label={locale==='ru'?'Удалить':locale==='en'?'Delete':'Өчүрүү'}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div>
}
