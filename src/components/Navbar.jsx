import { useState, useRef, useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Leaf, Menu, X, UserRound, Sun, Moon, ChevronDown } from 'lucide-react'
import { useApp } from '../context/useApp'

const LANGS = [
  { code: 'ky', flag: '🇰🇬', label: 'KY' },
  { code: 'ru', flag: '🇷🇺', label: 'RU' },
  { code: 'en', flag: '🇬🇧', label: 'EN' },
]

function LangDropdown({ current, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const active = LANGS.find((l) => l.code === current) || LANGS[0]

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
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

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { t, i18n } = useTranslation()
  const { setLanguage, theme, toggleTheme } = useApp()

  const handleNavigationClick = () => {
    setOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const navCopy = {
    ky: { gallery: 'Галерея', community: 'Коомчулук', calendar: 'Календарь', brandBefore: 'Менин', brandAccent: 'бакчам' },
    ru: { gallery: 'Галерея', community: 'Сообщество', calendar: 'Календарь', brandBefore: 'Мой', brandAccent: 'сад' },
    en: { gallery: 'Gallery', community: 'Community', calendar: 'Calendar', brandBefore: 'My', brandAccent: 'Garden' },
  }[i18n.resolvedLanguage] || { gallery: 'Галерея', community: 'Коомчулук', calendar: 'Календарь', brandBefore: 'Менин', brandAccent: 'бакчам' }

  const links = [
    ['/', t('nav.home')],
    ['/gallery', navCopy.gallery],
    ['/community', navCopy.community],
    ['/my-garden', t('nav.garden')],
    ['/calendar', navCopy.calendar],
    ['/ai-scan', t('nav.aiScan')],
    ['/plants', t('nav.plants')],
  ]

  return (
    <header className="navbar">
      <div className="nav-inner container">
        <Link className="brand" to="/" onClick={handleNavigationClick}>
          <span className="brand-mark"><Leaf size={22} /></span>
          <span>{navCopy.brandBefore} <b>{navCopy.brandAccent}</b></span>
        </Link>

        <nav className={open ? 'nav-links open' : 'nav-links'}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} onClick={handleNavigationClick}>{label}</NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          {/* Theme toggle */}
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Жарык тема' : 'Күңүрт тема'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Custom language dropdown */}
          <LangDropdown current={i18n.resolvedLanguage} onChange={setLanguage} />

          <Link className="profile-button" to="/profile" aria-label={t('common.profile')}>
            <UserRound size={20} />
          </Link>

          <button
            className="menu-button"
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={t('common.menu')}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
