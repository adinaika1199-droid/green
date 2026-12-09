import { useState, useRef, useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Leaf, Menu, X, UserRound, Sun, Moon, ChevronDown, MessageCircle, ScanLine } from 'lucide-react'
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
    const handler = (event) => { if (ref.current && !ref.current.contains(event.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div className="lang-dropdown" ref={ref}>
      <button type="button" className="lang-trigger" onClick={() => setOpen((value) => !value)} aria-haspopup="listbox" aria-expanded={open}>
        <span className="lang-flag">{active.flag}</span><span className="lang-label">{active.label}</span><ChevronDown size={13} className={`lang-chevron${open ? ' open' : ''}`} />
      </button>
      {open && <ul className="lang-menu" role="listbox">
        {LANGS.map((lang) => <li key={lang.code} role="option" aria-selected={lang.code === current} className={lang.code === current ? 'active' : ''} onClick={() => { onChange(lang.code); setOpen(false) }}>
          <span className="lang-flag">{lang.flag}</span><span className="lang-label">{lang.label}</span>
        </li>)}
      </ul>}
    </div>
  )
}

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef(null)
  const { t, i18n } = useTranslation()
  const { setLanguage, theme, toggleTheme } = useApp()
  const lang = i18n.resolvedLanguage
  const copy = {
    ky: { gallery: 'Галерея', community: 'Коомчулук', calendar: 'Календарь', more: 'Көбүрөөк', brandBefore: 'Менин', brandAccent: 'бакчам', aiChat: 'AI ЧАТ', theme: 'Теманы өзгөртүү' },
    ru: { gallery: 'Галерея', community: 'Сообщество', calendar: 'Календарь', more: 'Ещё', brandBefore: 'Мой', brandAccent: 'сад', aiChat: 'AI ЧАТ', theme: 'Сменить тему' },
    en: { gallery: 'Gallery', community: 'Community', calendar: 'Calendar', more: 'More', brandBefore: 'My', brandAccent: 'Garden', aiChat: 'AI CHAT', theme: 'Change theme' },
  }[lang] || { gallery: 'Галерея', community: 'Сообщество', calendar: 'Календарь', more: 'Ещё', brandBefore: 'Мой', brandAccent: 'сад', aiChat: 'AI ЧАТ', theme: 'Сменить тему' }

  const primaryLinks = [['/', t('nav.home')], ['/plants', t('nav.plants')], ['/my-garden', t('nav.garden')], ['/calendar', copy.calendar]]
  const secondaryLinks = [['/gallery', copy.gallery], ['/community', copy.community]]
  const aiLinks = [
    ['/ai-scan', 'AI Plant Scan', <ScanLine size={16} key="scan" />],
    ['/ai-chat', copy.aiChat, <MessageCircle size={16} key="chat" />],
  ]
  const handleNavigationClick = () => {
    setOpen(false)
    setMoreOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const linkClass = (extra = '') => ({ isActive }) => `${isActive ? 'active' : ''} ${extra}`.trim()
  const renderLink = ([to, label], extra = '') => <NavLink key={to} to={to} end={to === '/'} onClick={handleNavigationClick} className={linkClass(extra)}>{label}</NavLink>
  const renderAiLink = ([to, label, icon]) => <NavLink key={to} to={to} onClick={handleNavigationClick} className={linkClass(`nav-ai-link ${to === '/ai-chat' ? 'nav-ai-chat' : 'nav-ai-scan'}`)}>{icon}<span>{label}</span></NavLink>

  useEffect(() => {
    const handler = (event) => { if (moreRef.current && !moreRef.current.contains(event.target)) setMoreOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <header className="navbar">
      <div className="nav-inner container">
        <Link className="brand" to="/" onClick={handleNavigationClick}>
          <span className="brand-mark"><Leaf size={22} /></span>
          <span>{copy.brandBefore} <b>{copy.brandAccent}</b></span>
        </Link>

        <nav className="nav-links desktop-nav" aria-label="Main navigation">
          {primaryLinks.map((link) => renderLink(link))}
          <div className="nav-more" ref={moreRef}>
            <button type="button" className={`nav-more-trigger${moreOpen ? ' active' : ''}`} onClick={() => setMoreOpen((value) => !value)} aria-expanded={moreOpen}>
              {copy.more}<ChevronDown size={14} className={moreOpen ? 'open' : ''} />
            </button>
            {moreOpen && <div className="nav-more-menu">{secondaryLinks.map((link) => renderLink(link))}</div>}
          </div>
        </nav>

        <div className="nav-actions desktop-actions">
          <div className="nav-ai-actions">{aiLinks.map(renderAiLink)}</div>
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={copy.theme} title={copy.theme}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
          <LangDropdown current={lang} onChange={setLanguage} />
          <Link className="profile-button" to="/profile" aria-label={t('common.profile')} onClick={handleNavigationClick}><UserRound size={20} /></Link>
        </div>

        <button className="menu-button" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={t('common.menu')}>
          {open ? <X /> : <Menu />}
        </button>

        <nav className={`nav-links mobile-nav${open ? ' open' : ''}`} aria-label="Mobile navigation" aria-hidden={!open}>
          {[...primaryLinks, ...secondaryLinks].map((link) => renderLink(link))}
          {aiLinks.map(renderAiLink)}
          <div className="mobile-nav-actions">
            <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={copy.theme} title={copy.theme}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
            <LangDropdown current={lang} onChange={setLanguage} />
            <Link className="profile-button" to="/profile" aria-label={t('common.profile')} onClick={handleNavigationClick}><UserRound size={20} /></Link>
          </div>
        </nav>
      </div>
    </header>
  )
}
