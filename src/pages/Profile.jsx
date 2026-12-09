import { useCallback, useEffect, useRef, useState } from 'react'
import { Mail, LogOut, Leaf, Heart, Sprout, KeyRound, MailCheck, X, ArrowLeft, Loader2, Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../services/firebase'
import './Profile.css'

const RESEND_SECONDS = 60
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const RESET_COPY = {
  ky: {
    title: 'Сыр сөздү калыбына келтирүү',
    text: 'Аккаунтуңуздун email дарегин жазыңыз — биз сыр сөздү жаңыртуу шилтемесин жөнөтөбүз.',
    send: 'Шилтеме жөнөтүү',
    sending: 'Жөнөтүлүүдө…',
    sentTitle: 'Катты текшериңиз',
    sentText: (email) => `Сыр сөздү жаңыртуу шилтемеси ${email} дарегине жөнөтүлдү. Кат келбесе, «Спам» папкасын караңыз.`,
    resend: 'Кайра жөнөтүү',
    resendIn: (s) => `Кайра жөнөтүү ${s} сек.`,
    back: 'Кирүүгө кайтуу',
    close: 'Жабуу',
    invalid: 'Туура email дарегин жазыңыз',
    notFound: 'Бул email менен аккаунт табылган жок',
    tooMany: 'Өтө көп аракет. Бир аздан кийин кайталаңыз',
    network: 'Интернет байланышын текшериңиз',
    generic: 'Ката кетти. Кайра аракет кылыңыз',
  },
  ru: {
    title: 'Восстановление пароля',
    text: 'Введите email вашего аккаунта — мы отправим ссылку для сброса пароля.',
    send: 'Отправить ссылку',
    sending: 'Отправляем…',
    sentTitle: 'Проверьте почту',
    sentText: (email) => `Ссылка для сброса пароля отправлена на ${email}. Если письма нет, проверьте папку «Спам».`,
    resend: 'Отправить снова',
    resendIn: (s) => `Отправить снова через ${s} сек.`,
    back: 'Вернуться ко входу',
    close: 'Закрыть',
    invalid: 'Введите корректный email',
    notFound: 'Аккаунт с таким email не найден',
    tooMany: 'Слишком много попыток. Попробуйте позже',
    network: 'Проверьте подключение к интернету',
    generic: 'Что-то пошло не так. Попробуйте ещё раз',
  },
  en: {
    title: 'Reset your password',
    text: "Enter your account email and we'll send you a link to reset your password.",
    send: 'Send reset link',
    sending: 'Sending…',
    sentTitle: 'Check your inbox',
    sentText: (email) => `We sent a password reset link to ${email}. If you don't see it, check your spam folder.`,
    resend: 'Resend',
    resendIn: (s) => `Resend in ${s}s`,
    back: 'Back to sign in',
    close: 'Close',
    invalid: 'Enter a valid email address',
    notFound: 'No account found with this email',
    tooMany: 'Too many attempts. Try again later',
    network: 'Check your internet connection',
    generic: 'Something went wrong. Please try again',
  },
}

function resetErrorText(error, copy) {
  switch (error?.code) {
    case 'auth/invalid-email': return copy.invalid
    case 'auth/user-not-found': return copy.notFound
    case 'auth/too-many-requests': return copy.tooMany
    case 'auth/missing-email': return copy.invalid
    case 'auth/network-request-failed': return copy.network
    default: return copy.generic
  }
}

function ForgotPasswordModal({ initialEmail, lang, onClose }) {
  const copy = RESET_COPY[lang] || RESET_COPY.ky
  const [email, setEmail] = useState(initialEmail)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const id = setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  const send = async (event) => {
    event?.preventDefault()
    const value = email.trim()
    if (!EMAIL_RE.test(value)) { setError(copy.invalid); return }
    if (!isFirebaseConfigured) { setError(copy.generic); return }
    setError('')
    setSending(true)
    try {
      // Письмо приходит на языке сайта, а после смены пароля — кнопка «Продолжить» ведёт обратно на /profile
      auth.languageCode = lang
      try {
        await sendPasswordResetEmail(auth, value, { url: `${window.location.origin}/profile` })
      } catch (err) {
        // Домен не добавлен в Authorized domains → отправляем без ссылки возврата
        if (err?.code !== 'auth/unauthorized-continue-uri' && err?.code !== 'auth/invalid-continue-uri') throw err
        await sendPasswordResetEmail(auth, value)
      }
      setSent(true)
      setCooldown(RESEND_SECONDS)
    } catch (err) {
      setError(resetErrorText(err, copy))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="reset-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="reset-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title">
        <button type="button" className="reset-close" onClick={onClose} aria-label={copy.close}><X size={18} /></button>

        {sent ? (
          <div className="reset-body reset-body--sent">
            <div className="reset-icon reset-icon--success"><MailCheck size={28} /></div>
            <h2 id="reset-title">{copy.sentTitle}</h2>
            <p>{copy.sentText(email.trim())}</p>
            <button type="button" className="button primary full" onClick={onClose}>
              <ArrowLeft size={17} /> {copy.back}
            </button>
            <button type="button" className="reset-resend" onClick={() => send()} disabled={cooldown > 0 || sending}>
              {cooldown > 0 ? copy.resendIn(cooldown) : copy.resend}
            </button>
            {error && <p className="reset-error" role="alert">{error}</p>}
          </div>
        ) : (
          <form className="reset-body" onSubmit={send} noValidate>
            <div className="reset-icon"><KeyRound size={28} /></div>
            <h2 id="reset-title">{copy.title}</h2>
            <p>{copy.text}</p>
            <label className={`reset-field ${error ? 'reset-field--error' : ''}`}>
              <Mail size={17} />
              <input
                ref={inputRef}
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => { setEmail(event.target.value); setError('') }}
                aria-invalid={Boolean(error)}
              />
            </label>
            {error && <p className="reset-error" role="alert">{error}</p>}
            <button type="submit" className="button primary full" disabled={sending}>
              {sending ? <><Loader2 size={17} className="reset-spin" /> {copy.sending}</> : copy.send}
            </button>
            <button type="button" className="reset-back" onClick={onClose}>
              <ArrowLeft size={15} /> {copy.back}
            </button>
          </form>
        )}
      </section>
    </div>
  )
}

export default function Profile() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const lang = ['ky', 'ru', 'en'].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'ky'
  const [resetOpen, setResetOpen] = useState(false)
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')

  const closeReset = useCallback(() => setResetOpen(false), [])

  const submit = async (event) => {
    event.preventDefault()
    if (!isFirebaseConfigured || !auth) {
      setMessage(t('profile.firebase'))
      return
    }
    setMessage('')
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password)
      }
      // Firebase resolves these promises only after the credential is established.
      // Its auth state is updated before navigating away from this form.
      navigate('/', { replace: true })
    } catch (error) {
      const messages = {
        'auth/invalid-email': t('profile.invalidEmail'),
        'auth/email-already-in-use': t('profile.emailInUse'),
        'auth/weak-password': t('profile.weakPassword'),
        'auth/invalid-credential': t('profile.invalidCredentials'),
        'auth/wrong-password': t('profile.invalidCredentials'),
        'auth/user-not-found': t('profile.invalidCredentials'),
        'auth/too-many-requests': t('profile.tooManyAttempts'),
        'auth/network-request-failed': t('profile.networkError'),
      }
      setMessage(messages[error?.code] || t('profile.authError'))
    }
  }

  return (
    <main className="page-section profile-page">
      <div className="container profile-layout">
        {/* ── Left decorative panel ── */}
        <aside className="profile-card">
          <div className="profile-card-inner">
            {/* Brand */}
            <div className="profile-brand">
              <span className="profile-brand-mark"><Leaf size={20} /></span>
              <span>GREENGRAM</span>
            </div>

            {/* Hero text */}
            <div className="profile-hero-text">
              <h2>
                {lang === 'ru' ? 'Зелёный мир — залог будущего' :
                 lang === 'en' ? 'Green world — for the future' :
                 'Жашыл дүйнө — келечек кепили'}
              </h2>
              <p>
                {lang === 'ru' ? 'Определяйте растения, ухаживайте за садом и делитесь опытом с сообществом.' :
                 lang === 'en' ? 'Identify plants, care for your garden and share with the community.' :
                 'Өсүмдүктөрдү таанып, бакчаңды жакшырт жана коомчулук менен бөлүш.'}
              </p>
              <div className="profile-features">
                {(lang === 'ru'
                  ? ['AI распознавание растений', 'Персональный сад', 'Сообщество садоводов']
                  : lang === 'en'
                  ? ['AI plant identification', 'Personal garden', 'Gardening community']
                  : ['AI өсүмдүк таануу', 'Жеке бакча', 'Өсүмдүкчүлөр коомчулугу']
                ).map((f) => (
                  <div className="profile-feature" key={f}>
                    <span className="profile-feature-dot" />
                    {f}
                  </div>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div className="profile-stats">
              <div><Sprout size={18} /><strong>12K+</strong><span>{t('stats.plants')}</span></div>
              <div><Heart size={18} /><strong>2.4K</strong><span>{t('stats.users')}</span></div>
              <div><Leaf size={18} /><strong>26</strong><span>{t('stats.trees')}</span></div>
            </div>
          </div>
        </aside>

        {/* ── Right auth panel ── */}
        <section className="auth-card">
          <div className="auth-card-inner">
            <div className="auth-card-header">
              <h1>
                {mode === 'login'
                  ? (lang === 'ru' ? 'Добро пожаловать' : lang === 'en' ? 'Welcome back' : 'Кош келиңиз')
                  : (lang === 'ru' ? 'Создать аккаунт' : lang === 'en' ? 'Create account' : 'Аккаунт түзүү')}
              </h1>
              <p>
                {mode === 'login'
                  ? (lang === 'ru' ? 'Войдите в свой аккаунт' : lang === 'en' ? 'Sign in to continue' : 'Улантуу үчүн кириңиз')
                  : (lang === 'ru' ? 'Присоединяйтесь к сообществу' : lang === 'en' ? 'Join the community' : 'Коомчулукка кошулуңуз')}
              </p>
            </div>

            <div className="auth-tabs" role="tablist" aria-label={t('profile.title')}>
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setMessage('') }}>
                {t('profile.login')}
              </button>
              <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setMessage('') }}>
                {t('profile.signup')}
              </button>
            </div>

            <form onSubmit={submit}>
              <label>
                {t('profile.email')}
                <div className="auth-input-wrap">
                  <Mail size={17} />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" required />
                </div>
              </label>
              <label>
                {t('profile.password')}
                <div className="auth-input-wrap">
                  <KeyRound size={17} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="********"
                    minLength={6}
                    required
                  />
                  <button type="button" className="password-visibility-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? t('profile.hidePassword') : t('profile.showPassword')} aria-pressed={showPassword}>
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
              {mode === 'login' && (
                <button type="button" className="forgot-password-button" onClick={() => setResetOpen(true)}>
                  {lang === 'ru' ? 'Забыли пароль?' : lang === 'en' ? 'Forgot password?' : 'Сыр сөздү унуттуңузбу?'}
                </button>
              )}
              {message && <p className="form-message">{message}</p>}
              <button type="submit" className="button primary full">
                {mode === 'login'
                  ? (lang === 'ru' ? 'Войти' : lang === 'en' ? 'Sign in' : 'Кирүү')
                  : (lang === 'ru' ? 'Зарегистрироваться' : lang === 'en' ? 'Create account' : 'Катталуу')}
              </button>
            </form>

            {auth?.currentUser && (
              <button type="button" className="text-button" onClick={() => signOut(auth)}>
                <LogOut size={17} /> {t('profile.logout')}
              </button>
            )}
          </div>
        </section>
      </div>
      {resetOpen && <ForgotPasswordModal initialEmail={email} lang={lang} onClose={closeReset} />}
    </main>
  )
}
