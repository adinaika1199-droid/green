import { useState, useRef, useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Menu, X, UserRound, Sun, Moon, ChevronDown,
  MessageCircle, ScanLine, Heart, Home, Leaf,
  Sprout, CalendarDays, MoreHorizontal,
} from 'lucide-react'
import { useApp } from '../context/useApp'
import './NavbarMobile.css'

const LANGS = [
  { code: 'ky', flag: '🇰🇬', label: 'KY' },
  { code: 'ru', flag: '🇷🇺', label: 'RU' },
  { code: 'en', flag: '🇬🇧', label: 'EN' },
]

function LangDropdown({ current, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const active = LANGS.find((lang) => lang.code === current) || LANGS[0]

  useEffect(() => {
    const outsideHandler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false)
    }
    const keyboardHandler = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', outsideHandler)
    document.addEventListener('keydown', keyboardHandler)
    return () => {
      document.removeEventListener('mousedown', outsideHandler)
      document.removeEventListener('keydown', keyboardHandler)
    }
  }, [])

  return (
    <div className="lang-dropdown" ref={ref}>
      <button
        type="button"
        className="lang-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="lang-flag">{active.flag}</span>
        <span className="lang-label">{active.label}</span>
        <ChevronDown size={13} className={`lang-chevron${open ? ' open' : ''}`} />
      </button>
      {open && (
        <ul className="lang-menu" role="listbox">
          {LANGS.map((lang) => (
            <li
              key={lang.code}
              role="option"
              aria-selected={lang.code === current}
              className={lang.code === current ? 'active' : ''}
              onClick={() => { onChange(lang.code); setOpen(false) }}
            >
              <span className="lang-flag">{lang.flag}</span>
              <span className="lang-label">{lang.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ── Bottom Navigation Bar (mobile only) ──────────────────────────────── */
function BottomNav({ copy, onNavigate }) {
  const items = [
    { to: '/',          icon: Home,        label: copy.home,    end: true },
    { to: '/plants',    icon: Leaf,        label: copy.plants         },
    { to: '/my-garden', icon: Sprout,      label: copy.garden         },
    { to: '/calendar',  icon: CalendarDays,label: copy.calendar       },
    { to: '/ai-scan',   icon: ScanLine,    label: copy.aiScan         },
  ]

  return (
    <nav className="bottom-nav" aria-label="Bottom navigation">
      {items.map(({ to, icon: Icon, label, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `bottom-nav-item${isActive ? ' bottom-nav-item--active' : ''}`
          }
          onClick={onNavigate}
          aria-label={label}
        >
          <span className="bottom-nav-icon"><Icon size={22} /></span>
          <span className="bottom-nav-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

/* ── Main Navbar ───────────────────────────────────────────────────────── */
export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef(null)
  const { t, i18n } = useTranslation()
  const { setLanguage, theme, toggleTheme } = useApp()
  const lang = ['ky', 'ru', 'en'].includes(i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : ['ky', 'ru', 'en'].includes(i18n.language)
      ? i18n.language
      : 'ky'

  const copy = {
    ky: {
      gallery: 'Галерея', community: 'Коомчулук', calendar: 'Календарь',
      more: 'Дагы', brandBefore: 'Менин', brandAccent: 'бакчам',
      aiChat: 'AI ЧАТ', aiScan: 'AI Scan', theme: 'Теманы өзгөртүү',
      favs: 'Сүйүктүүлөр', home: 'Башкы', plants: 'Өсүмдүктөр',
      garden: 'Бакча',
    },
    ru: {
      gallery: 'Галерея', community: 'Сообщество', calendar: 'Календарь',
      more: 'Ещё', brandBefore: 'Мой', brandAccent: 'сад',
      aiChat: 'AI ЧАТ', aiScan: 'AI Scan', theme: 'Сменить тему',
      favs: 'Избранное', home: 'Главная', plants: 'Растения',
      garden: 'Сад',
    },
    en: {
      gallery: 'Gallery', community: 'Community', calendar: 'Calendar',
      more: 'More', brandBefore: 'My', brandAccent: 'Garden',
      aiChat: 'AI CHAT', aiScan: 'AI Scan', theme: 'Change theme',
      favs: 'Favourites', home: 'Home', plants: 'Plants',
      garden: 'Garden',
    },
  }[lang] ?? {
    gallery: 'Галерея', community: 'Коомчулук', calendar: 'Календарь',
    more: 'Дагы', brandBefore: 'Менин', brandAccent: 'бакчам',
    aiChat: 'AI ЧАТ', aiScan: 'AI Scan', theme: 'Теманы өзгөртүү',
    favs: 'Сүйүктүүлөр', home: 'Башкы', plants: 'Өсүмдүктөр',
    garden: 'Бакча',
  }

  /* Desktop primary + secondary links */
  const primaryLinks  = [
    ['/', t('nav.home')],
    ['/plants', t('nav.plants')],
    ['/my-garden', t('nav.garden')],
    ['/calendar', copy.calendar],
  ]
  const secondaryLinks = [
    ['/gallery',   copy.gallery],
    ['/community', copy.community],
  ]
  const aiLinks = [
    ['/ai-scan', 'AI Plant Scan', <ScanLine   size={16} key="scan" />],
    ['/ai-chat', copy.aiChat,     <MessageCircle size={16} key="chat" />],
  ]

  /* Extra links shown ONLY in the mobile slide-down panel
     (gallery + community — not in the bottom bar) */
  const mobileExtraLinks = [
    ['/gallery',   copy.gallery],
    ['/community', copy.community],
    ['/ai-chat',   copy.aiChat],
    ['/favorites', copy.favs],
  ]

  const handleNavigationClick = () => {
    setOpen(false)
    setMoreOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const linkClass  = (extra = '') => ({ isActive }) =>
    `${isActive ? 'active' : ''} ${extra}`.trim()

  const renderLink = ([to, label], extra = '') => (
    <NavLink key={to} to={to} end={to === '/'} onClick={handleNavigationClick} className={linkClass(extra)}>
      {label}
    </NavLink>
  )

  const renderAiLink = ([to, label, icon]) => (
    <NavLink
      key={to} to={to} onClick={handleNavigationClick}
      className={linkClass(`nav-ai-link ${to === '/ai-chat' ? 'nav-ai-chat' : 'nav-ai-scan'}`)}
    >
      {icon}<span>{label}</span>
    </NavLink>
  )

  useEffect(() => {
    const handler = (event) => {
      if (moreRef.current && !moreRef.current.contains(event.target)) setMoreOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <>
      <header className="navbar">
        <div className="nav-inner container">
          {/* Brand */}
          <Link className="brand" to="/" onClick={handleNavigationClick}>
            <span className="brand-mark">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
                <defs>
                  <radialGradient id="bm-g" cx="40%" cy="35%" r="60%">
                    <stop offset="0%" stopColor="#2d5c40"/>
                    <stop offset="100%" stopColor="#0f2318"/>
                  </radialGradient>
                </defs>
                <circle cx="16" cy="16" r="16" fill="url(#bm-g)"/>
                <path d="M20 8C20 8 22 13 19 17C16 21 11 21 11 21C11 21 9 16 12 12C15 8 20 8 20 8Z" fill="white"/>
                <path d="M11 21C11 21 15 17 16 13" stroke="#1a3a2a" strokeWidth="1.2" strokeLinecap="round" fill="none"/>
              </svg>
            </span>
            <span>{copy.brandBefore} <b>{copy.brandAccent}</b></span>
          </Link>

          {/* Desktop nav links */}
          <nav className="nav-links desktop-nav" aria-label="Main navigation">
            {primaryLinks.map((link) => renderLink(link))}
            <div className="nav-more" ref={moreRef}>
              <button
                type="button"
                className={`nav-more-trigger${moreOpen ? ' active' : ''}`}
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
              >
                {copy.more}
                <ChevronDown size={14} className={moreOpen ? 'open' : ''} />
              </button>
              {moreOpen && (
                <div className="nav-more-menu">
                  {secondaryLinks.map((link) => renderLink(link))}
                </div>
              )}
            </div>
          </nav>

          {/* Desktop right actions */}
          <div className="nav-actions desktop-actions">
            <div className="nav-ai-actions">{aiLinks.map(renderAiLink)}</div>
            <button
              type="button" className="theme-toggle"
              onClick={toggleTheme} aria-label={copy.theme} aria-pressed={theme === 'dark'} title={copy.theme}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <LangDropdown current={lang} onChange={setLanguage} />
            <Link className="nav-favs-btn" to="/favorites" aria-label={copy.favs} title={copy.favs} onClick={handleNavigationClick}>
              <Heart size={19} />
            </Link>
            <Link className="profile-button" to="/profile" aria-label={t('common.profile')} onClick={handleNavigationClick}>
              <UserRound size={20} />
            </Link>
          </div>

          {/* Mobile: compact right controls + burger */}
          <div className="mobile-top-actions">
            <button
              type="button" className="theme-toggle"
              onClick={toggleTheme} aria-label={copy.theme} aria-pressed={theme === 'dark'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <LangDropdown current={lang} onChange={setLanguage} />
            <Link className="profile-button" to="/profile" aria-label={t('common.profile')} onClick={handleNavigationClick}>
              <UserRound size={20} />
            </Link>
            <button
              className="menu-button" type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open} aria-label={t('common.menu')}
            >
              {open ? <X size={20} /> : <MoreHorizontal size={20} />}
            </button>
          </div>

          {/* Mobile slide-down: extra links only (not duplicating bottom bar) */}
          <nav
            className={`nav-links mobile-nav${open ? ' open' : ''}`}
            aria-label="Mobile extra navigation"
            aria-hidden={!open}
          >
            {mobileExtraLinks.map(([to, label]) => renderLink([to, label]))}
          </nav>
        </div>
      </header>

      {/* Bottom navigation bar — mobile only */}
      <BottomNav copy={copy} onNavigate={handleNavigationClick} />
    </>
  )
}
