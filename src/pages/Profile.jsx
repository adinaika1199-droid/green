import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Mail, LogOut, Leaf, Heart, Sprout, KeyRound, MailCheck,
  X, ArrowLeft, Loader2, Eye, EyeOff, Settings, Shield,
  RefreshCw, CheckCircle2, AlertCircle, Lock,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth, db, isFirebaseConfigured } from '../services/firebase'
import { doc, serverTimestamp, setDoc, Timestamp, collection, getCountFromServer } from 'firebase/firestore'
import { subscribeToTreeCount } from '../services/treeStats'
import { loadPersistent } from '../utils/persistence'
import './Profile.css'

/* ─────────────────────────────────────────────────────────────────────────
   Storage keys & constants
───────────────────────────────────────────────────────────────────────── */
const RESEND_COOLDOWN = 60    // seconds — password-reset modal
const LINK_COOLDOWN   = 45    // seconds — login-link / verify resend
const AUTO_POLL_MS    = 3000  // ms — background poll while waiting for link click
const EMAIL_FOR_SIGNIN = 'emailForSignIn'          // localStorage
const TFA_PENDING      = 'greengram_2fa_pending'   // sessionStorage — waiting for link
const TFA_VERIFIED     = 'greengram_2fa_verified'  // sessionStorage — confirmed this session
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const GARDEN_KEY    = 'green-world-garden'
const FAVORITES_KEY = 'green-world-favorites'

async function syncUserDirectoryProfile(user) {
  if (!db || !user?.uid || !user.email) return
  const createdAt = user.metadata?.creationTime
    ? Timestamp.fromDate(new Date(user.metadata.creationTime))
    : serverTimestamp()
  await setDoc(doc(db, 'users', user.uid), {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName || user.email.split('@')[0],
    emailVerified: Boolean(user.emailVerified),
    createdAt,
    lastSeenAt: serverTimestamp(),
  }, { merge: true })
}

/* ─────────────────────────────────────────────────────────────────────────
   actionCodeSettings factory
  - For sign-in links  : handleCodeInApp: true  → signInWithEmailLink()
  - For verify links   : handleCodeInApp: false → standard email verify
───────────────────────────────────────────────────────────────────────── */
function loginLinkSettings() {
  return {
    url: `${window.location.origin}/profile?loginConfirm=1`,
    handleCodeInApp: true,
  }
}

function verifyLinkSettings() {
  return {
    url: `${window.location.origin}/profile?verified=1`,
    handleCodeInApp: false,
  }
}

/* ─────────────────────────────────────────────────────────────────────────
   sendLoginLink  — отправка ссылки подтверждения входа
───────────────────────────────────────────────────────────────────────── */
async function sendLoginLink(email) {
  const settings = loginLinkSettings()
  try {
    await sendSignInLinkToEmail(auth, email, settings)
  } catch (err) {
    if (
      err?.code === 'auth/unauthorized-continue-uri' ||
      err?.code === 'auth/invalid-continue-uri'
    ) {
      // Domain not in Firebase authorized list — try without continue URL
      await sendSignInLinkToEmail(auth, email, { ...settings, url: `${window.location.origin}/profile` })
    } else {
      throw err
    }
  }
  window.localStorage.setItem(EMAIL_FOR_SIGNIN, email)
}

/* ─────────────────────────────────────────────────────────────────────────
   sendVerificationLink — первичная верификация email при регистрации
───────────────────────────────────────────────────────────────────────── */
async function sendVerificationLink(user) {
  const settings = verifyLinkSettings()
  try {
    await sendEmailVerification(user, settings)
  } catch (err) {
    if (
      err?.code === 'auth/unauthorized-continue-uri' ||
      err?.code === 'auth/invalid-continue-uri'
    ) {
      await sendEmailVerification(user)
    } else {
      throw err
    }
  }
}

/* ─────────────────────────────────────────────────────────────────────────
   i18n copy
───────────────────────────────────────────────────────────────────────── */
const COPY = {
  ky: {
    welcomeBack: 'Кош келиңиз', createAccount: 'Аккаунт түзүү',
    signInSub: 'Улантуу үчүн кириңиз', signUpSub: 'Коомчулукка кошулуңуз',
    loginTab: 'Кирүү', signupTab: 'Катталуу',
    emailLabel: 'Email', passwordLabel: 'Сыр сөз',
    forgotPassword: 'Сыр сөздү унуттуңузбу?',
    loginBtn: 'Кирүү', signupBtn: 'Катталуу',
    loggingIn: 'Текшерилүүдө…', signingUp: 'Катталууда…',
    myProfile: 'Менин профилим', account: 'Аккаунт',
    plants: 'Өсүмдүктөр', favorites: 'Сүйүктүүлөр', garden: 'Бакча',
    logoutBtn: 'Чыгуу', loggingOut: 'Чыгуу…',
    joinedLabel: 'Катталган',
    statsPlants: 'Каталог', statsUsers: 'Колдонуучулар', statsTrees: 'Бактар',
    statsSignIn: 'Кириңиз',
    statsTreesNote: 'Колдонуучулардын саны киргенден кийин көрүнөт; дарактардын жалпы саны сервердик эсептегич күйгөндө чыгат.',
    features: ['AI өсүмдүк таануу', 'Жеке бакча', 'Өсүмдүктчүлөр коомчулугу'],
    heroTitle: 'Жашыл дүйнө — келечек кепили',
    heroText: 'Өсүмдүктөрдү таанып, бакчаңды жакшырт жана коомчулук менен бөлүш.',
    // auth errors
    invalidEmail: 'Туура email жазыңыз',
    emailInUse: 'Бул email ээленген',
    weakPassword: 'Сыр сөз өтө жөнөкөй (мин. 6 символ)',
    invalidCredentials: 'Email же сыр сөз туура эмес',
    tooManyAttempts: 'Өтө көп аракет. Бир аздан кийин кайталаңыз',
    networkError: 'Интернет байланышын текшериңиз',
    authError: 'Ката кетти. Кайра аракет кылыңыз',
    firebaseOff: 'Firebase конфигурацияланган жок',
    showPassword: 'Сыр сөздү көрсөтүү', hidePassword: 'Сыр сөздү жашыруу',
    // 2FA / login-link screen
    tfaTitle: 'Кирүүнү ырастаңыз',
    tfaSub: (email) => `${email} дарегине кирүү шилтемеси жөнөтүлдү. Катыңыздагы шилтемени басыңыз — сайт автоматтык түрдө профилди ачат.`,
    tfaHint: 'Катыңызды таппасаңыз, «Спам» папкасын текшериңиз.',
    tfaCheckBtn: 'Ырасталды — профилге кирүү',
    tfaResendBtn: 'Катты кайра жөнөтүү',
    tfaCooldown: (s) => `Кайра жөнөтүү ${s} сек. кийин`,
    tfaChecking: 'Текшерилүүдө…',
    tfaNotYet: 'Дагы ырасталган жок. Катыңыздагы шилтемени басыңыз.',
    tfaSent: 'Кат жөнөтүлдү. Почтаңызды текшериңиз.',
    tfaTooMany: 'Өтө көп аракет. Бир аздан кийин кайталаңыз.',
    tfaNetErr: 'Интернет байланышын текшериңиз.',
    tfaErr: 'Ката кетти. Кайра аракет кылыңыз.',
    tfaLogout: 'Башка аккаунт менен кирүү',
    tfaExpired: 'Шилтеме эскирди. Кайра жөнөтүңүз.',
    // email verification screen (signup)
    verifyTitle: 'Emailди ырастаңыз',
    verifySub: (email) => `${email} дарегине ырастоо шилтемеси жөнөтүлдү. Катыңыздагы шилтемени басыңыз — сайт автоматтык түрдө профилди ачат.`,
    verifyHint: 'Катыңызды таппасаңыз, «Спам» папкасын текшериңиз.',
    verifyCheckBtn: 'Ырасталды — профилге кирүү',
    verifyResendBtn: 'Катты кайра жөнөтүү',
    verifyCooldown: (s) => `Кайра жөнөтүү ${s} сек. кийин`,
    verifyChecking: 'Текшерилүүдө…',
    verifyNotYet: 'Email дагы ырасталган жок. Катыңыздагы шилтемени басыңыз.',
    verifySent: 'Кат жөнөтүлдү. Почтаңызды текшериңиз.',
    verifyTooMany: 'Өтө көп аракет. Бир аздан кийин кайталаңыз.',
    verifyNetErr: 'Интернет байланышын текшериңиз.',
    verifyErr: 'Ката кетти. Кайра аракет кылыңыз.',
    verifyLogout: 'Башка аккаунт менен кирүү',
  },
  ru: {
    welcomeBack: 'Добро пожаловать', createAccount: 'Создать аккаунт',
    signInSub: 'Войдите в свой аккаунт', signUpSub: 'Присоединяйтесь к сообществу',
    loginTab: 'Войти', signupTab: 'Регистрация',
    emailLabel: 'Email', passwordLabel: 'Пароль',
    forgotPassword: 'Забыли пароль?',
    loginBtn: 'Войти', signupBtn: 'Зарегистрироваться',
    loggingIn: 'Проверяем…', signingUp: 'Регистрация…',
    myProfile: 'Мой профиль', account: 'Аккаунт',
    plants: 'Растения', favorites: 'Избранное', garden: 'Сад',
    logoutBtn: 'Выйти', loggingOut: 'Выход…',
    joinedLabel: 'Зарегистрирован',
    statsPlants: 'Каталог', statsUsers: 'Пользователи', statsTrees: 'Деревья',
    statsSignIn: 'Войдите',
    statsTreesNote: 'Число пользователей появится после входа; общий счётчик деревьев требует включённой серверной функции Firebase.',
    features: ['AI распознавание растений', 'Персональный сад', 'Сообщество садоводов'],
    heroTitle: 'Зелёный мир — залог будущего',
    heroText: 'Определяйте растения, ухаживайте за садом и делитесь опытом с сообществом.',
    invalidEmail: 'Введите корректный email',
    emailInUse: 'Этот email уже используется',
    weakPassword: 'Пароль слишком простой (мин. 6 символов)',
    invalidCredentials: 'Неверный email или пароль',
    tooManyAttempts: 'Слишком много попыток. Попробуйте позже',
    networkError: 'Проверьте подключение к интернету',
    authError: 'Что-то пошло не так. Попробуйте ещё раз',
    firebaseOff: 'Firebase не настроен',
    showPassword: 'Показать пароль', hidePassword: 'Скрыть пароль',
    tfaTitle: 'Подтвердите вход',
    tfaSub: (email) => `Ссылка для подтверждения входа отправлена на ${email}. Перейдите по ссылке в письме — сайт автоматически откроет ваш профиль.`,
    tfaHint: 'Не нашли письмо? Проверьте папку «Спам».',
    tfaCheckBtn: 'Я перешёл по ссылке — открыть профиль',
    tfaResendBtn: 'Отправить письмо повторно',
    tfaCooldown: (s) => `Повторная отправка через ${s} сек.`,
    tfaChecking: 'Проверяем…',
    tfaNotYet: 'Вход ещё не подтверждён. Перейдите по ссылке в письме.',
    tfaSent: 'Письмо отправлено. Проверьте почту.',
    tfaTooMany: 'Слишком много попыток. Повторите позже.',
    tfaNetErr: 'Проверьте подключение к интернету.',
    tfaErr: 'Что-то пошло не так. Попробуйте ещё раз.',
    tfaLogout: 'Войти с другим аккаунтом',
    tfaExpired: 'Ссылка устарела. Отправьте новое письмо.',
    verifyTitle: 'Подтвердите email',
    verifySub: (email) => `Ссылка для подтверждения отправлена на ${email}. Перейдите по ссылке в письме — сайт автоматически откроет ваш профиль.`,
    verifyHint: 'Не нашли письмо? Проверьте папку «Спам».',
    verifyCheckBtn: 'Я подтвердил — открыть профиль',
    verifyResendBtn: 'Отправить письмо повторно',
    verifyCooldown: (s) => `Повторная отправка через ${s} сек.`,
    verifyChecking: 'Проверяем…',
    verifyNotYet: 'Email ещё не подтверждён. Перейдите по ссылке в письме.',
    verifySent: 'Письмо отправлено. Проверьте почту.',
    verifyTooMany: 'Слишком много попыток. Повторите позже.',
    verifyNetErr: 'Проверьте подключение к интернету.',
    verifyErr: 'Что-то пошло не так. Попробуйте ещё раз.',
    verifyLogout: 'Войти с другим аккаунтом',
  },
  en: {
    welcomeBack: 'Welcome back', createAccount: 'Create account',
    signInSub: 'Sign in to continue', signUpSub: 'Join the community',
    loginTab: 'Sign in', signupTab: 'Sign up',
    emailLabel: 'Email', passwordLabel: 'Password',
    forgotPassword: 'Forgot password?',
    loginBtn: 'Sign in', signupBtn: 'Create account',
    loggingIn: 'Checking…', signingUp: 'Creating account…',
    myProfile: 'My profile', account: 'Account',
    plants: 'Plants', favorites: 'Favorites', garden: 'Garden',
    logoutBtn: 'Sign out', loggingOut: 'Signing out…',
    joinedLabel: 'Joined',
    statsPlants: 'Catalog', statsUsers: 'Users', statsTrees: 'Trees',
    statsSignIn: 'Sign in',
    statsTreesNote: 'User total appears after sign-in; the global tree total requires the Firebase counter function to be deployed.',
    features: ['AI plant identification', 'Personal garden', 'Gardening community'],
    heroTitle: 'Green world — for the future',
    heroText: 'Identify plants, care for your garden and share with the community.',
    invalidEmail: 'Enter a valid email address',
    emailInUse: 'This email is already in use',
    weakPassword: 'Password is too weak (min. 6 characters)',
    invalidCredentials: 'Invalid email or password',
    tooManyAttempts: 'Too many attempts. Try again later',
    networkError: 'Check your internet connection',
    authError: 'Something went wrong. Please try again',
    firebaseOff: 'Firebase is not configured',
    showPassword: 'Show password', hidePassword: 'Hide password',
    tfaTitle: 'Confirm your sign-in',
    tfaSub: (email) => `A sign-in link was sent to ${email}. Click the link in the email and this page will open your profile automatically.`,
    tfaHint: "Can't find the email? Check your spam folder.",
    tfaCheckBtn: 'I clicked the link — open my profile',
    tfaResendBtn: 'Resend email',
    tfaCooldown: (s) => `Resend in ${s}s`,
    tfaChecking: 'Checking…',
    tfaNotYet: 'Sign-in not confirmed yet. Please click the link in the email.',
    tfaSent: 'Email sent. Check your inbox.',
    tfaTooMany: 'Too many attempts. Try again later.',
    tfaNetErr: 'Check your internet connection.',
    tfaErr: 'Something went wrong. Please try again.',
    tfaLogout: 'Sign in with a different account',
    tfaExpired: 'The link has expired. Please resend.',
    verifyTitle: 'Verify your email',
    verifySub: (email) => `We sent a verification link to ${email}. Click the link in the email and this page will open your profile automatically.`,
    verifyHint: "Can't find the email? Check your spam folder.",
    verifyCheckBtn: 'I verified — open my profile',
    verifyResendBtn: 'Resend verification email',
    verifyCooldown: (s) => `Resend in ${s}s`,
    verifyChecking: 'Checking…',
    verifyNotYet: 'Email not verified yet. Please click the link in the email.',
    verifySent: 'Email sent. Check your inbox.',
    verifyTooMany: 'Too many attempts. Try again later.',
    verifyNetErr: 'Check your internet connection.',
    verifyErr: 'Something went wrong. Please try again.',
    verifyLogout: 'Sign in with a different account',
  },
}

/* ─────────────────────────────────────────────────────────────────────────
   Password-reset modal copy
───────────────────────────────────────────────────────────────────────── */
const RESET_COPY = {
  ky: {
    title: 'Сыр сөздү калыбына келтирүү',
    text: 'Аккаунтуңуздун email дарегин жазыңыз — биз сыр сөздү жаңыртуу шилтемесин жөнөтөбүз.',
    send: 'Шилтеме жөнөтүү', sending: 'Жөнөтүлүүдө…',
    sentTitle: 'Катты текшериңиз',
    sentText: (e) => `Сыр сөздү жаңыртуу шилтемеси ${e} дарегине жөнөтүлдү. Кат келбесе, «Спам» папкасын текшериңиз.`,
    resend: 'Кайра жөнөтүү', resendIn: (s) => `Кайра жөнөтүү ${s} сек.`,
    back: 'Кирүүгө кайтуу', close: 'Жабуу',
    invalid: 'Туура email дарегин жазыңыз', notFound: 'Бул email менен аккаунт табылган жок',
    tooMany: 'Өтө көп аракет. Бир аздан кийин кайталаңыз',
    network: 'Интернет байланышын текшериңиз', generic: 'Ката кетти. Кайра аракет кылыңыз',
  },
  ru: {
    title: 'Восстановление пароля',
    text: 'Введите email вашего аккаунта — мы отправим ссылку для сброса пароля.',
    send: 'Отправить ссылку', sending: 'Отправляем…',
    sentTitle: 'Проверьте почту',
    sentText: (e) => `Ссылка для сброса пароля отправлена на ${e}. Если письма нет, проверьте «Спам».`,
    resend: 'Отправить снова', resendIn: (s) => `Отправить снова через ${s} сек.`,
    back: 'Вернуться ко входу', close: 'Закрыть',
    invalid: 'Введите корректный email', notFound: 'Аккаунт с таким email не найден',
    tooMany: 'Слишком много попыток. Попробуйте позже',
    network: 'Проверьте подключение к интернету', generic: 'Что-то пошло не так. Попробуйте ещё раз',
  },
  en: {
    title: 'Reset your password',
    text: "Enter your account email and we'll send you a password reset link.",
    send: 'Send reset link', sending: 'Sending…',
    sentTitle: 'Check your inbox',
    sentText: (e) => `We sent a password reset link to ${e}. If you don't see it, check spam.`,
    resend: 'Resend', resendIn: (s) => `Resend in ${s}s`,
    back: 'Back to sign in', close: 'Close',
    invalid: 'Enter a valid email address', notFound: 'No account found with this email',
    tooMany: 'Too many attempts. Try again later',
    network: 'Check your internet connection', generic: 'Something went wrong. Please try again',
  },
}

function resetErrText(err, copy) {
  switch (err?.code) {
    case 'auth/invalid-email':
    case 'auth/missing-email':          return copy.invalid
    case 'auth/user-not-found':         return copy.notFound
    case 'auth/too-many-requests':      return copy.tooMany
    case 'auth/network-request-failed': return copy.network
    default:                            return copy.generic
  }
}

/* ─────────────────────────────────────────────────────────────────────────
   useCooldown
───────────────────────────────────────────────────────────────────────── */
function useCooldown(initial = 0) {
  const [secs, setSecs] = useState(initial)
  useEffect(() => {
    if (secs <= 0) return undefined
    const id = setTimeout(() => setSecs((v) => v - 1), 1000)
    return () => clearTimeout(id)
  }, [secs])
  const start = useCallback((n) => setSecs(n), [])
  return [secs, start]
}

/* ─────────────────────────────────────────────────────────────────────────
   ForgotPasswordModal
───────────────────────────────────────────────────────────────────────── */
function ForgotPasswordModal({ initialEmail, lang, onClose }) {
  const copy = RESET_COPY[lang] || RESET_COPY.ky
  const [email, setEmail]         = useState(initialEmail)
  const [sending, setSending]     = useState(false)
  const [sent, setSent]           = useState(false)
  const [error, setError]         = useState('')
  const [cooldown, startCooldown] = useCooldown(0)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const send = async (event) => {
    event?.preventDefault()
    const val = email.trim()
    if (!EMAIL_RE.test(val)) { setError(copy.invalid); return }
    if (!isFirebaseConfigured) { setError(copy.generic); return }
    setError(''); setSending(true)
    try {
      auth.languageCode = lang
      try {
        await sendPasswordResetEmail(auth, val, { url: `${window.location.origin}/profile` })
      } catch (err) {
        if (err?.code !== 'auth/unauthorized-continue-uri' && err?.code !== 'auth/invalid-continue-uri') throw err
        await sendPasswordResetEmail(auth, val)
      }
      setSent(true); startCooldown(RESEND_COOLDOWN)
    } catch (err) {
      setError(resetErrText(err, copy))
    } finally { setSending(false) }
  }

  return (
    <div className="reset-backdrop" role="presentation"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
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
            <button type="button" className="reset-resend" onClick={() => send()}
              disabled={cooldown > 0 || sending}>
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
              <input ref={inputRef} type="email" autoComplete="email"
                placeholder="name@example.com" value={email}
                onChange={(e) => { setEmail(e.target.value); setError('') }}
                aria-invalid={Boolean(error)} />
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

/* ─────────────────────────────────────────────────────────────────────────
   WaitingScreen — shared UI for both "2FA login link" and "email verify"
   mode: 'tfa' | 'verify'
───────────────────────────────────────────────────────────────────────── */
function WaitingScreen({ mode, email, copy, onConfirmed, onResend, onLogout }) {
  const c = mode === 'tfa'
    ? { title: copy.tfaTitle, sub: copy.tfaSub, hint: copy.tfaHint,
        checkBtn: copy.tfaCheckBtn, resendBtn: copy.tfaResendBtn,
        cooldownFn: copy.tfaCooldown, checking: copy.tfaChecking,
        notYet: copy.tfaNotYet, sent: copy.tfaSent, tooMany: copy.tfaTooMany,
        netErr: copy.tfaNetErr, err: copy.tfaErr, logout: copy.tfaLogout,
        expired: copy.tfaExpired }
    : { title: copy.verifyTitle, sub: copy.verifySub, hint: copy.verifyHint,
        checkBtn: copy.verifyCheckBtn, resendBtn: copy.verifyResendBtn,
        cooldownFn: copy.verifyCooldown, checking: copy.verifyChecking,
        notYet: copy.verifyNotYet, sent: copy.verifySent, tooMany: copy.verifyTooMany,
        netErr: copy.verifyNetErr, err: copy.verifyErr, logout: copy.verifyLogout,
        expired: copy.tfaExpired }

  const [checking, setChecking]   = useState(false)
  const [notice, setNotice]       = useState('')      // 'ok'|'fail'|'sent'|'err'
  const [noticeMsg, setNoticeMsg] = useState('')
  const [cooldown, startCooldown] = useCooldown(LINK_COOLDOWN)
  const doneRef = useRef(false)

  /* Manual check — also called silently by polling */
  const doCheck = useCallback(async ({ silent = false } = {}) => {
    if (doneRef.current) return
    if (!silent) { setChecking(true); setNotice(''); setNoticeMsg('') }
    // For TFA mode: check sessionStorage flag set by the email-link handler
    if (mode === 'tfa') {
      const verified = sessionStorage.getItem(TFA_VERIFIED)
      const fbUser   = auth?.currentUser
      if (verified && fbUser && verified === fbUser.uid) {
        doneRef.current = true
        setNotice('ok')
        setTimeout(() => onConfirmed(fbUser), silent ? 0 : 500)
        if (!silent) setChecking(false)
        return
      }
      if (!silent) {
        setNotice('fail'); setNoticeMsg(c.notYet)
        setChecking(false)
      }
      return
    }
    // For verify mode: reload Firebase user and check emailVerified
    if (!auth?.currentUser) { if (!silent) setChecking(false); return }
    try {
      await auth.currentUser.reload()
      if (auth.currentUser.emailVerified) {
        doneRef.current = true
        setNotice('ok')
        sessionStorage.setItem(TFA_VERIFIED, auth.currentUser.uid)
        setTimeout(() => onConfirmed(auth.currentUser), silent ? 0 : 500)
      } else if (!silent) {
        setNotice('fail'); setNoticeMsg(c.notYet)
      }
    } catch (err) {
      if (!silent) {
        setNotice('err')
        setNoticeMsg(err?.code === 'auth/network-request-failed' ? c.netErr : c.err)
      }
    } finally { if (!silent) setChecking(false) }
  }, [mode, c, onConfirmed])

  /* Background polling */
  useEffect(() => {
    const id = setInterval(() => doCheck({ silent: true }), AUTO_POLL_MS)
    return () => clearInterval(id)
  }, [doCheck])

  /* Poll on focus / visibility restore */
  useEffect(() => {
    const onFocus   = () => doCheck({ silent: true })
    const onVisible = () => { if (document.visibilityState === 'visible') doCheck({ silent: true }) }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [doCheck])

  /* For TFA: also listen for localStorage change from other tab */
  useEffect(() => {
    if (mode !== 'tfa') return undefined
    const onStorage = (e) => {
      if (e.key === TFA_VERIFIED) doCheck({ silent: true })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [mode, doCheck])

  const handleResend = async () => {
    if (cooldown > 0) return
    try {
      await onResend()
      setNotice('sent'); setNoticeMsg(c.sent)
      startCooldown(LINK_COOLDOWN)
    } catch (err) {
      const msg = err?.code === 'auth/too-many-requests' ? c.tooMany
        : err?.code === 'auth/network-request-failed'    ? c.netErr
        : c.err
      setNotice('err'); setNoticeMsg(msg)
    }
  }

  return (
    <section className="auth-card">
      <div className="auth-card-inner vscreen">
        <div className="vscreen-icon">
          {notice === 'ok'
            ? <CheckCircle2 size={36} className="vscreen-icon--ok" />
            : mode === 'tfa' ? <Lock size={36} /> : <Mail size={36} />}
        </div>

        <h1 className="vscreen-title">{c.title}</h1>
        <p className="vscreen-sub">{c.sub(email)}</p>
        <p className="vscreen-hint">{c.hint}</p>

        {noticeMsg && (
          <div className={`vscreen-notice vscreen-notice--${notice}`} role="alert">
            {notice === 'ok' || notice === 'sent' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {noticeMsg}
          </div>
        )}

        <button
          type="button"
          className={`button primary full${notice === 'ok' ? ' vscreen-btn--ok' : ''}`}
          onClick={() => doCheck()}
          disabled={checking || notice === 'ok'}
        >
          {checking
            ? <><Loader2 size={17} className="reset-spin" />{c.checking}</>
            : notice === 'ok'
              ? <><CheckCircle2 size={17} />{c.checkBtn}</>
              : <><MailCheck size={17} />{c.checkBtn}</>}
        </button>

        <button type="button" className="vscreen-resend" onClick={handleResend} disabled={cooldown > 0}>
          <RefreshCw size={15} />
          {cooldown > 0 ? c.cooldownFn(cooldown) : c.resendBtn}
        </button>

        <button type="button" className="vscreen-logout" onClick={onLogout}>
          <ArrowLeft size={14} /> {c.logout}
        </button>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   LeftPanel
───────────────────────────────────────────────────────────────────────── */
function LeftPanel({ copy }) {
  const [platformStats, setPlatformStats] = useState({ plants: null, users: null, trees: null })

  useEffect(() => {
    if (!db) return undefined

    let active = true
    const loadCount = async (field) => {
      try {
        const snapshot = await getCountFromServer(collection(db, field))
        if (active) setPlatformStats((current) => ({ ...current, [field]: snapshot.data().count }))
      } catch {
        if (active) setPlatformStats((current) => ({ ...current, [field]: null }))
      }
    }
    void loadCount('plants')
    const stopAuth = auth
      ? onAuthStateChanged(auth, (user) => {
          if (user) void loadCount('users')
          else setPlatformStats((current) => ({ ...current, users: null }))
        })
      : undefined
    const stopTrees = subscribeToTreeCount(
      (trees) => setPlatformStats((current) => ({ ...current, trees })),
      () => setPlatformStats((current) => ({ ...current, trees: null })),
    )

    return () => {
      active = false
      stopAuth?.()
      stopTrees()
    }
  }, [])

  return (
    <aside className="profile-card">
      <div className="profile-card-inner">
        <div className="profile-brand">
          <span className="profile-brand-mark"><Leaf size={20} /></span>
          <span>GREENGRAM</span>
        </div>
        <div className="profile-hero-text">
          <h2>{copy.heroTitle}</h2>
          <p>{copy.heroText}</p>
          <div className="profile-features">
            {copy.features.map((f) => (
              <div className="profile-feature" key={f}>
                <span className="profile-feature-dot" />{f}
              </div>
            ))}
          </div>
        </div>
        <div className="profile-stats">
          <div><Sprout size={18} /><strong>{platformStats.plants === null ? '…' : platformStats.plants.toLocaleString()}</strong><span>{copy.statsPlants}</span></div>
          <div><Heart size={18} /><strong>{platformStats.users === null ? copy.statsSignIn : platformStats.users.toLocaleString()}</strong><span>{copy.statsUsers}</span></div>
          <div><Leaf size={18} /><strong>{platformStats.trees === null ? '—' : platformStats.trees.toLocaleString()}</strong><span>{copy.statsTrees}</span></div>
        </div>
        <p className="profile-stats-note">{copy.statsTreesNote}</p>
      </div>
    </aside>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   ProfileScreen
───────────────────────────────────────────────────────────────────────── */
function ProfileScreen({ user, lang, copy, onLogout, loggingOut }) {
  const gardenItems = loadPersistent(GARDEN_KEY, []) || []
  const favoriteIds = loadPersistent(FAVORITES_KEY, []) || []

  const joined = user.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(
        lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'ky-KG',
        { year: 'numeric', month: 'long', day: 'numeric' },
      )
    : null

  const initial = (user.displayName || user.email || '?')[0].toUpperCase()

  return (
    <section className="auth-card profile-screen">
      <div className="auth-card-inner">
        <div className="pscreen-hero">
          <div className="pscreen-avatar">{initial}</div>
          <div>
            <h1 className="pscreen-name">
              {user.displayName || user.email?.split('@')[0] || copy.myProfile}
            </h1>
            <p className="pscreen-email">{user.email}</p>
            {joined && <p className="pscreen-joined"><span>{copy.joinedLabel}:</span> {joined}</p>}
          </div>
        </div>

        <div className="pscreen-stats">
          <Link to="/my-garden" className="pscreen-stat">
            <span className="pscreen-stat-icon pscreen-stat-icon--green"><Sprout size={20} /></span>
            <strong>{gardenItems.length}</strong>
            <small>{copy.garden}</small>
          </Link>
          <Link to="/plants" className="pscreen-stat">
            <span className="pscreen-stat-icon pscreen-stat-icon--blue"><Leaf size={20} /></span>
            <strong>{favoriteIds.length}</strong>
            <small>{copy.favorites}</small>
          </Link>
          <Link to="/profile" className="pscreen-stat">
            <span className="pscreen-stat-icon pscreen-stat-icon--violet"><Shield size={20} /></span>
            <strong>✓</strong>
            <small>{copy.account}</small>
          </Link>
        </div>

        <nav className="pscreen-nav">
          <Link to="/my-garden" className="pscreen-nav-item">
            <span className="pscreen-nav-icon"><Sprout size={18} /></span><span>{copy.garden}</span>
          </Link>
          <Link to="/plants" className="pscreen-nav-item">
            <span className="pscreen-nav-icon"><Leaf size={18} /></span><span>{copy.plants}</span>
          </Link>
          <Link to="/plants" className="pscreen-nav-item">
            <span className="pscreen-nav-icon"><Heart size={18} /></span><span>{copy.favorites}</span>
          </Link>
          <button type="button" className="pscreen-nav-item pscreen-nav-item--muted" disabled>
            <span className="pscreen-nav-icon"><Settings size={18} /></span><span>{copy.account}</span>
          </button>
        </nav>

        <button type="button" className="pscreen-logout" onClick={onLogout} disabled={loggingOut}>
          {loggingOut
            ? <><Loader2 size={17} className="reset-spin" />{copy.loggingOut}</>
            : <><LogOut size={17} />{copy.logoutBtn}</>}
        </button>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   AuthScreen
───────────────────────────────────────────────────────────────────────── */
function AuthScreen({ lang, copy, onTfaPending, onVerifyPending }) {
  const [mode, setMode]           = useState('login')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [showPwd, setShowPwd]     = useState(false)
  const [submitting, setSubmit]   = useState(false)
  const [message, setMessage]     = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const closeReset = useCallback(() => setResetOpen(false), [])

  const authErrMsg = (code) => ({
    'auth/invalid-email':          copy.invalidEmail,
    'auth/email-already-in-use':   copy.emailInUse,
    'auth/weak-password':          copy.weakPassword,
    'auth/invalid-credential':     copy.invalidCredentials,
    'auth/wrong-password':         copy.invalidCredentials,
    'auth/user-not-found':         copy.invalidCredentials,
    'auth/too-many-requests':      copy.tooManyAttempts,
    'auth/network-request-failed': copy.networkError,
  })[code] || copy.authError

  const submit = async (event) => {
    event.preventDefault()
    if (!isFirebaseConfigured || !auth) { setMessage(copy.firebaseOff); return }
    setMessage(''); setSubmit(true)
    try {
      if (mode === 'login') {
        // Step 1 — verify credentials
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
        // Step 2 — immediately sign out so the session isn't active yet
        await signOut(auth)
        // Step 3 — send sign-in link (2FA step)
        await sendLoginLink(email.trim())
        // Step 4 — store pending flag and show waiting screen
        sessionStorage.setItem(TFA_PENDING, email.trim())
        onTfaPending(email.trim())
        // suppress unused-variable lint — cred used to validate credentials above
        void cred
      } else {
        // Signup: create account → send email verification → show verify screen
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
        const displayName = email.trim().split('@')[0]
        try { await updateProfile(cred.user, { displayName }) } catch { /* non-critical */ }
        try { await sendVerificationLink(cred.user) } catch { /* non-critical — user can resend */ }
        onVerifyPending(cred.user)
      }
    } catch (err) {
      setMessage(authErrMsg(err?.code))
    } finally { setSubmit(false) }
  }

  return (
    <>
      <section className="auth-card">
        <div className="auth-card-inner">
          <div className="auth-card-header">
            <h1>{mode === 'login' ? copy.welcomeBack : copy.createAccount}</h1>
            <p>{mode === 'login' ? copy.signInSub : copy.signUpSub}</p>
          </div>

          <div className="auth-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setMessage('') }}>
              {copy.loginTab}
            </button>
            <button type="button" role="tab" aria-selected={mode === 'signup'}
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => { setMode('signup'); setMessage('') }}>
              {copy.signupTab}
            </button>
          </div>

          <form onSubmit={submit}>
            <label>
              {copy.emailLabel}
              <div className="auth-input-wrap">
                <Mail size={17} />
                <input type="email" value={email} autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com" required disabled={submitting} />
              </div>
            </label>
            <label>
              {copy.passwordLabel}
              <div className="auth-input-wrap">
                <KeyRound size={17} />
                <input
                  type={showPwd ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" minLength={6} required disabled={submitting} />
                <button type="button" className="password-visibility-toggle"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? copy.hidePassword : copy.showPassword}
                  aria-pressed={showPwd} tabIndex={-1}>
                  {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {mode === 'login' && (
              <button type="button" className="forgot-password-button"
                onClick={() => setResetOpen(true)}>
                {copy.forgotPassword}
              </button>
            )}

            {message && <p className="form-message" role="alert">{message}</p>}

            <button type="submit" className="button primary full" disabled={submitting}>
              {submitting
                ? <><Loader2 size={17} className="reset-spin" />
                    {mode === 'login' ? copy.loggingIn : copy.signingUp}</>
                : mode === 'login' ? copy.loginBtn : copy.signupBtn}
            </button>
          </form>
        </div>
      </section>

      {resetOpen && <ForgotPasswordModal initialEmail={email} lang={lang} onClose={closeReset} />}
    </>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Profile — root component
───────────────────────────────────────────────────────────────────────── */
export default function Profile() {
  const { i18n } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const lang = ['ky', 'ru', 'en'].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'ky'
  const copy = COPY[lang]

  // undefined = SDK initialising | null = signed out | object = Firebase user
  const [authUser,     setAuthUser]    = useState(() => auth ? undefined : null)
  // email string = waiting for login-link confirmation (2FA)
  const [tfaEmail,     setTfaEmail]    = useState(null)
  // Firebase user object = waiting for email verification (signup)
  const [verifyUser,   setVerifyUser]  = useState(null)
  const [loggingOut,   setLoggingOut]  = useState(false)

  useEffect(() => {
    const destination = location.state?.from
    if (!authUser || !destination?.pathname || destination.pathname === '/profile') return
    navigate(`${destination.pathname}${destination.search || ''}${destination.hash || ''}`, { replace: true })
  }, [authUser, location.state, navigate])

  // Refs so onAuthStateChanged can read current values without stale closure
  const tfaEmailRef  = useRef(null)
  const verifyRef    = useRef(null)

  /* ── onAuthStateChanged — session restore & tab-sync ── */
  useEffect(() => {
    if (!auth) return undefined
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        setAuthUser(null)
        setTfaEmail(null)
        setVerifyUser(null)
        tfaEmailRef.current = null
        verifyRef.current   = null
        return
      }

      void syncUserDirectoryProfile(fbUser).catch(() => {
        // Account access must remain available if the optional directory write is denied.
      })

      // If a TFA waiting screen is active (user just entered password),
      // do NOT grant profile access — wait for email-link click.
      if (tfaEmailRef.current) return

      // If a verify waiting screen is active (user just registered),
      // do NOT grant profile access — wait for email verification click.
      if (verifyRef.current) return

      // Otherwise: existing session restored from localStorage (page refresh,
      // new tab, etc.) — show the profile immediately.
      // Also covers the case right after signInWithEmailLink sets TFA_VERIFIED.
      sessionStorage.setItem(TFA_VERIFIED, fbUser.uid)
      setAuthUser(fbUser)
    })
    return unsub
  }, [])

  /* ── Handle email-link click: ?loginConfirm=1 (TFA) or ?verified=1 ── */
  useEffect(() => {
    const params  = new URLSearchParams(window.location.search)
    const isLogin = params.has('loginConfirm')
    const isVerify = params.has('verified')
    if (!isLogin && !isVerify) return

    // Capture the full href WITH the oobCode token BEFORE stripping it from the URL
    const originalHref = window.location.href
    window.history.replaceState({}, '', '/profile')

    if (isLogin && isFirebaseConfigured) {
      // Complete the email-link sign-in
      const storedEmail = window.localStorage.getItem(EMAIL_FOR_SIGNIN) || ''

      if (!isSignInWithEmailLink(auth, originalHref)) return

      const emailToUse = storedEmail ||
        window.prompt('Please re-enter your email to confirm sign-in:') || ''
      if (!emailToUse) return

      signInWithEmailLink(auth, emailToUse, originalHref)
        .then((cred) => {
          void syncUserDirectoryProfile(cred.user).catch(() => {})
          window.localStorage.removeItem(EMAIL_FOR_SIGNIN)
          sessionStorage.removeItem(TFA_PENDING)
          sessionStorage.setItem(TFA_VERIFIED, cred.user.uid)
          // Notify other tabs via storage event
          window.localStorage.setItem(TFA_VERIFIED, `${cred.user.uid}:${Date.now()}`)
          setTfaEmail(null)
          setAuthUser(cred.user)
        })
        .catch(() => { /* invalid/expired link — user stays on waiting screen */ })
    }

    if (isVerify && auth?.currentUser) {
      auth.currentUser.reload().then(() => {
        if (auth.currentUser?.emailVerified) {
          void auth.currentUser.getIdToken(true)
            .then(() => syncUserDirectoryProfile(auth.currentUser))
            .catch(() => {})
          sessionStorage.setItem(TFA_VERIFIED, auth.currentUser.uid)
          setVerifyUser(null)
          setAuthUser(auth.currentUser)
        }
      }).catch(() => {})
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ── Callbacks from AuthScreen ── */
  const handleTfaPending = useCallback((email) => {
    tfaEmailRef.current = email
    setTfaEmail(email)
  }, [])

  const handleVerifyPending = useCallback((user) => {
    verifyRef.current = user
    setVerifyUser(user)
  }, [])

  /* ── Callbacks from WaitingScreen ── */
  const handleTfaConfirmed = useCallback((user) => {
    tfaEmailRef.current = null
    setTfaEmail(null)
    setAuthUser(user)
  }, [])

  const handleVerifyConfirmed = useCallback((user) => {
    sessionStorage.setItem(TFA_VERIFIED, user.uid)
    verifyRef.current = null
    setVerifyUser(null)
    setAuthUser(user)
  }, [])

  /* ── Logout — clear session flags ── */
  const handleLogout = async () => {
    if (!auth) return
    setLoggingOut(true)
    try {
      sessionStorage.removeItem(TFA_VERIFIED)
      sessionStorage.removeItem(TFA_PENDING)
      window.localStorage.removeItem(EMAIL_FOR_SIGNIN)
      window.localStorage.removeItem(TFA_VERIFIED)
      await signOut(auth)
    } finally {
      setLoggingOut(false)
      tfaEmailRef.current = null
      verifyRef.current   = null
      setTfaEmail(null)
      setVerifyUser(null)
    }
  }

  /* ── Render decision ── */
  const renderRight = () => {
    // 1. SDK initialising
    if (authUser === undefined && !tfaEmail && !verifyUser) {
      return (
        <section className="auth-card">
          <div className="auth-card-inner pscreen-loading">
            <Loader2 size={32} className="reset-spin" />
          </div>
        </section>
      )
    }

    // 2. Waiting for 2FA login-link (after password check + signOut)
    if (tfaEmail) {
      return (
        <WaitingScreen
          mode="tfa"
          email={tfaEmail}
          copy={copy}
          onConfirmed={handleTfaConfirmed}
          onResend={async () => {
            await sendLoginLink(tfaEmail)
            sessionStorage.setItem(TFA_PENDING, tfaEmail)
          }}
          onLogout={handleLogout}
        />
      )
    }

    // 3. Waiting for email verification (after signup)
    if (verifyUser) {
      return (
        <WaitingScreen
          mode="verify"
          email={verifyUser.email}
          copy={copy}
          onConfirmed={handleVerifyConfirmed}
          onResend={async () => sendVerificationLink(verifyUser)}
          onLogout={handleLogout}
        />
      )
    }

    // 4. Logged-in AND session-verified → profile
    if (authUser) {
      return (
        <ProfileScreen
          user={authUser}
          lang={lang}
          copy={copy}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
      )
    }

    // 5. Not signed in → auth form
    return (
      <AuthScreen
        lang={lang}
        copy={copy}
        onTfaPending={handleTfaPending}
        onVerifyPending={handleVerifyPending}
      />
    )
  }

  return (
    <main className="page-section profile-page">
      <div className="profile-layout">
        <LeftPanel copy={copy} />
        {renderRight()}
      </div>
    </main>
  )
}
