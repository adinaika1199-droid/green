import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Bot, Leaf, MessageCircle, Plus, Send, Sparkles, Trash2 } from 'lucide-react'
import { getAiErrorKind, requestAiJson } from '../services/aiApi'
import './AIChat.css'

const HISTORY_KEY = 'green-world-ai-chat-history'
const PLANT_CONTEXT_KEY = 'green-world-ai-chat-plant-context'
const COPY = {
  ru: {
    title: 'AI помощник по растениям', subtitle: 'Ваш личный ботаник всегда на связи', online: 'Онлайн · готов помочь',
    greeting: 'Привет! Я ваш AI помощник по растениям. Расскажите, какое у вас растение и что вас беспокоит — помогу с уходом, поливом, освещением и другими вопросами.',
    welcomeTitle: 'О чём поговорим?', welcome: 'Спросите о любом растении — от первых ростков до сложных случаев ухода.',
    placeholder: 'Напишите вопрос о растении…', send: 'Отправить', typing: 'AI печатает…', new: 'Новый диалог', clear: 'Очистить историю', home: 'На главную', error: 'Не удалось получить ответ. Проверьте подключение и попробуйте ещё раз.', configured: 'AI сейчас недоступен: серверный API-ключ не настроен.', suggestions: ['Почему желтеют листья?', 'Как понять, что пора поливать?', 'Какое освещение подойдёт монстере?'],
  },
  ky: {
    title: 'Өсүмдүктөр боюнча AI жардамчы', subtitle: 'Жеке ботанигиңиз дайыма жаныңызда', online: 'Онлайн · жардам берүүгө даяр',
    greeting: 'Саламатсызбы! Мен өсүмдүктөр боюнча AI жардамчыңызмын. Өсүмдүгүңүз жөнүндө айтып бериңиз — кам көрүү, сугаруу, жарык жана башка суроолорго жардам берем.',
    welcomeTitle: 'Эмне жөнүндө сүйлөшөбүз?', welcome: 'Каалаган өсүмдүк жөнүндө сураңыз — жаңы көчөттөн тартып кам көрүүнүн татаал учурларына чейин.',
    placeholder: 'Өсүмдүк тууралуу суроо жазыңыз…', send: 'Жөнөтүү', typing: 'AI жооп жазууда…', new: 'Жаңы маек', clear: 'Тарыхты тазалоо', home: 'Башкы бетке', error: 'Жооп алуу мүмкүн болгон жок. Байланышты текшерип, кайра аракет кылыңыз.', configured: 'AI азыр жеткиликсиз: сервердин API ачкычы жөндөлгөн эмес.', suggestions: ['Жалбырактар эмнеге саргаят?', 'Качан сугаруу керек экенин кантип билем?', 'Монстерага кандай жарык керек?'],
  },
  en: {
    title: 'AI plant care assistant', subtitle: 'Your personal botanist, always here', online: 'Online · ready to help',
    greeting: 'Hello! I’m your AI plant assistant. Tell me about your plant and what you’ve noticed — I can help with care, watering, lighting, and more.',
    welcomeTitle: 'What can I help with?', welcome: 'Ask about any plant, from new seedlings to tricky care questions.',
    placeholder: 'Ask a question about your plant…', send: 'Send', typing: 'AI is typing…', new: 'New conversation', clear: 'Clear history', home: 'Back home', error: 'I couldn’t get a response. Check your connection and try again.', configured: 'AI is unavailable because a server API key is not configured.', suggestions: ['Why are my leaves turning yellow?', 'How do I know when to water?', 'What light does a monstera need?'],
  },
}
const API_ERRORS = {
  ru: { invalidKey: 'Ключ AI API недействителен или не разрешён.', rateLimited: 'Достигнут лимит AI. Попробуйте позже.', serverUnavailable: 'Не удалось подключиться к серверу AI. Проверьте backend и соединение.' },
  ky: { invalidKey: 'AI API ачкычы жараксыз же уруксат берилген эмес.', rateLimited: 'AI суроо чеги же квотасы бүттү. Кийинчерээк аракет кылыңыз.', serverUnavailable: 'AI серверине туташуу мүмкүн эмес. Backend жана интернет байланышын текшериңиз.' },
  en: { invalidKey: 'The AI API key is invalid or not authorized.', rateLimited: 'The AI request limit was reached. Try again later.', serverUnavailable: 'Could not reach the AI server. Check the backend and network connection.' },
}

function loadHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    return Array.isArray(data) ? data.filter((item) => ['user', 'assistant'].includes(item.role) && typeof item.text === 'string') : []
  } catch { return [] }
}

function loadPlantContext() {
  try { return JSON.parse(localStorage.getItem(PLANT_CONTEXT_KEY) || 'null') } catch { return null }
}

export default function AIChat() {
  const { i18n } = useTranslation()
  const location = useLocation()

  // useTranslation re-renders on language change, so i18n.resolvedLanguage is reactive here
  const lang = ['ky', 'ru', 'en'].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'ky'
  const copy = useMemo(() => ({ ...COPY[lang], ...API_ERRORS[lang] }), [lang])

  const [messages, setMessages] = useState(loadHistory)
  const [activePlant, setActivePlant] = useState(loadPlantContext)
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const handledHandoffRef = useRef('')

  // Re-read lang from i18n on every render — useTranslation subscribes to changes
  // so the component re-renders when the user switches language, keeping lang fresh.
  const langRef = useRef(lang)
  useEffect(() => { langRef.current = lang }, [lang])

  useEffect(() => {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-100))) } catch { /* Storage can be unavailable in private browsing. */ }
  }, [messages])
  useEffect(() => {
    try {
      if (activePlant) localStorage.setItem(PLANT_CONTEXT_KEY, JSON.stringify(activePlant))
      else localStorage.removeItem(PLANT_CONTEXT_KEY)
    } catch { /* Storage can be unavailable in private browsing. */ }
  }, [activePlant])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, loading])

  // Warm up the Render API server on mount — it sleeps after 15 min of inactivity
  // on the free tier, and the first request can take 30–60 s to wake it up.
  useEffect(() => {
    fetch('/api/health', { method: 'GET', signal: AbortSignal.timeout(60_000) })
      .catch(() => { /* silent — just a warm-up ping */ })
  }, [])

  const startNew = () => {
    setMessages([])
    setActivePlant(null)
    setError('')
    setQuestion('')
    inputRef.current?.focus()
  }

  const ask = useCallback(async (event, suggestedQuestion, plantOverride) => {
    event?.preventDefault()
    const prompt = (suggestedQuestion || question).trim()
    if (!prompt || loading) return
    // Always use the current language at the moment the request is sent
    const currentLang = langRef.current
    const nextMessages = [...messages, { role: 'user', text: prompt }]
    setMessages(nextMessages)
    setQuestion('')
    setError('')
    setLoading(true)
    try {
      const data = await requestAiJson('/api/plant/ask', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: prompt, language: currentLang, plant: plantOverride || activePlant || undefined, history: nextMessages.slice(-20) }),
      })
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error(copy.error)
      setMessages((current) => [...current, { role: 'assistant', text: data.answer.trim() }])
    } catch (caught) {
      const kind = getAiErrorKind(caught)
      setError(kind === 'AI_NOT_CONFIGURED' ? copy.configured : kind === 'AI_AUTH' ? copy.invalidKey : kind === 'AI_RATE_LIMIT' ? copy.rateLimited : kind === 'API_UNAVAILABLE' || kind === 'API_TIMEOUT' ? copy.serverUnavailable : copy.error)
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }, [activePlant, copy, loading, messages, question])

  const askRef = useRef(ask)
  useEffect(() => { askRef.current = ask }, [ask])
  useEffect(() => {
    const handoff = location.state?.plantChatHandoff
    if (!handoff?.id || handledHandoffRef.current === handoff.id) return
    handledHandoffRef.current = handoff.id
    if (typeof handoff.question === 'string' && handoff.question.trim()) {
      queueMicrotask(() => { void askRef.current(undefined, handoff.question.trim(), handoff.plant) })
    }
  }, [location.key, location.state])

  return <main className="gw-chat-page">
    <section className="gw-chat-shell" aria-label={copy.title}>
      <header className="gw-chat-header">
        <div className="gw-chat-brand">
          <div className="gw-chat-avatar"><Leaf size={24} /></div>
          <div><h1>{copy.title}</h1><span className="gw-chat-status"><i />{copy.online}</span></div>
        </div>
        <div className="gw-chat-actions">
          <button type="button" onClick={startNew} title={copy.new} aria-label={copy.new}><Plus size={18} /><span>{copy.new}</span></button>
          {messages.length > 0 && <button type="button" onClick={startNew} title={copy.clear} aria-label={copy.clear} className="gw-chat-clear"><Trash2 size={18} /></button>}
          <Link to="/" className="gw-chat-home"><ArrowLeft size={17} /><span>{copy.home}</span></Link>
        </div>
      </header>

      <div className="gw-chat-body" aria-live="polite">
        {messages.length === 0 ? <div className="gw-chat-welcome">
          <div className="gw-chat-welcome-icon"><Sparkles size={25} /></div>
          <h2>{copy.welcomeTitle}</h2><p>{copy.welcome}</p>
          <p className="gw-chat-welcome-greeting">{copy.greeting}</p>
          <div className="gw-chat-suggestions">{copy.suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={(event) => ask(event, suggestion)}>{suggestion}<MessageCircle size={15} /></button>)}</div>
        </div> : <div className="gw-chat-thread">
          <div className="gw-chat-greeting"><div className="gw-chat-mini-avatar"><Bot size={17} /></div><div><strong>GREEN WORLD AI</strong><p>{copy.greeting}</p></div></div>
          {messages.map((message, index) => <article className={`gw-chat-message ${message.role}`} key={`${index}-${message.role}`}>
            {message.role === 'assistant' && <div className="gw-chat-mini-avatar"><Leaf size={17} /></div>}
            <div className="gw-chat-bubble">{message.text}</div>
          </article>)}
          {loading && <div className="gw-chat-message assistant"><div className="gw-chat-mini-avatar"><Leaf size={17} /></div><div className="gw-chat-bubble gw-chat-typing"><span /><span /><span />{copy.typing}</div></div>}
          <div ref={endRef} />
        </div>}
      </div>

      {error && <div className="gw-chat-error" role="alert">{error}<button type="button" onClick={() => setError('')}>×</button></div>}
      <form className="gw-chat-composer" onSubmit={ask}>
        <textarea ref={inputRef} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={copy.placeholder} rows={1} maxLength={8000} disabled={loading} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); ask(event) } }} />
        <button type="submit" disabled={!question.trim() || loading} aria-label={copy.send} title={copy.send}><Send size={19} /></button>
      </form>
      <div className="gw-chat-subtitle"><Bot size={14} />{copy.subtitle}</div>
    </section>
  </main>
}
