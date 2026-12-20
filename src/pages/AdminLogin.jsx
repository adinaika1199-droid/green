import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { collection, getCountFromServer } from 'firebase/firestore'
import { Leaf, LockKeyhole, Mail, Shield, Sprout, Users, TreePine } from 'lucide-react'
import { auth, db, isFirebaseConfigured } from '../services/firebase'
import { isAdmin } from '../utils/adminAccess'
import { subscribeToTreeCount } from '../services/treeStats'

const messages = {
  'auth/invalid-credential':     'Неверный email или пароль.',
  'auth/user-not-found':         'Пользователь с таким email не найден.',
  'auth/wrong-password':         'Неверный пароль.',
  'auth/invalid-email':          'Проверьте формат email.',
  'auth/too-many-requests':      'Слишком много попыток. Попробуйте позже.',
  'auth/network-request-failed': 'Нет подключения к интернету.',
}

export default function AdminLogin() {
  const navigate  = useNavigate()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const [stats, setStats] = useState({ plants: null, users: null, trees: null })

  useEffect(() => {
    if (!db) return undefined
    let active = true
    const loadCount = async (field) => {
      try {
        const snapshot = await getCountFromServer(collection(db, field))
        if (active) setStats((current) => ({ ...current, [field]: snapshot.data().count }))
      } catch {
        if (active) setStats((current) => ({ ...current, [field]: null }))
      }
    }
    void loadCount('plants')
    const stopAuth = auth
      ? onAuthStateChanged(auth, (user) => {
          if (user) void loadCount('users')
          else setStats((current) => ({ ...current, users: null }))
        })
      : undefined
    const stopTrees = subscribeToTreeCount(
      (trees) => setStats((current) => ({ ...current, trees })),
      () => setStats((current) => ({ ...current, trees: null })),
    )
    return () => {
      active = false
      stopAuth?.()
      stopTrees()
    }
  }, [])
  if (isAdmin(auth?.currentUser)) return <Navigate to="/admin" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase не настроен. Проверьте переменные VITE_FIREBASE_* в .env.')
      return
    }
    setLoading(true)
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
      if (!isAdmin(cred.user)) {
        await signOut(auth)
        setError('У этой учётной записи нет доступа к панели администратора.')
        return
      }
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(messages[err.code] || 'Не удалось войти. Проверьте данные.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="adl-page">

      {/* ── Left decorative panel ── */}
      <div className="adl-left">
        {/* Background image overlay */}
        <div className="adl-bg-img" aria-hidden="true" />
        <div className="adl-bg-overlay" aria-hidden="true" />

        <div className="adl-left-inner">
          {/* Brand */}
          <div className="adl-brand">
            <span className="adl-brand-mark"><Leaf size={22} /></span>
            <span className="adl-brand-name">GREEN <b>GRAM</b></span>
          </div>

          {/* Hero text */}
          <div className="adl-hero">
            <span className="adl-eyebrow">
              <Shield size={13} /> Панель администратора
            </span>
            <h1 className="adl-title">
              Управляйте<br />зелёным миром
            </h1>
            <p className="adl-subtitle">
              Добавляйте растения, управляйте событиями и
              следите за активностью пользователей платформы.
            </p>
          </div>

          {/* Stats row */}
          <div className="adl-stats">
            {[
              { icon: Sprout, value: stats.plants, label: 'Каталог' },
              { icon: Users, value: stats.users, label: 'Пользователи' },
              { icon: TreePine, value: stats.trees, label: 'Деревья' },
            ].map(({ icon: Icon, value, label }) => (
              <div className="adl-stat" key={label}>
                <span className="adl-stat-icon"><Icon size={16} /></span>
                <strong>{value === null ? '—' : value.toLocaleString('ru-RU')}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="adl-right">
        <section className="adl-card" aria-labelledby="adl-title">

          {/* Top badge */}
          <div className="adl-secure-badge">
            <Shield size={14} />
            Защищённый вход
          </div>

          <h2 id="adl-title">Вход в панель</h2>
          <p className="adl-desc">Войдите с учётной записью администратора</p>

          <form className="adl-form" onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div className="adl-field">
              <label htmlFor="adl-email">Email</label>
              <div className="adl-input-wrap">
                <Mail size={17} />
                <input
                  id="adl-email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="adl-field">
              <label htmlFor="adl-password">Пароль</label>
              <div className="adl-input-wrap">
                <LockKeyhole size={17} />
                <input
                  id="adl-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && (
              <div className="adl-error" role="alert">{error}</div>
            )}

            <button
              type="submit"
              className="adl-submit"
              disabled={loading}
            >
              {loading
                ? <><span className="adl-spinner" />Входим…</>
                : <><Shield size={16} />Войти в панель</>
              }
            </button>
          </form>

          <a className="adl-back" href="/">
            ← Вернуться на сайт
          </a>
        </section>
      </div>
    </main>
  )
}
