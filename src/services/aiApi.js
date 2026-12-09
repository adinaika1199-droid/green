const RETRYABLE_STATUSES = new Set([408, 502, 503, 504])
const MAX_ATTEMPTS = 2

function apiError(message, { status = 0, code = 'API_ERROR' } = {}) {
  return Object.assign(new Error(message), { status, code })
}

/** Same-origin AI API client. Vercel proxies /api/* to the existing Render service. */
export async function requestAiJson(path, options = {}, { timeoutMs = 180_000 } = {}) {
  let lastError

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const timeoutController = new AbortController()
    const timeoutId = window.setTimeout(() => timeoutController.abort(), timeoutMs)
    const signal = options.signal
      ? AbortSignal.any([options.signal, timeoutController.signal])
      : timeoutController.signal

    try {
      const response = await fetch(path, { ...options, signal, cache: 'no-store' })
      const contentType = response.headers.get('content-type') || ''
      if (!contentType.toLowerCase().includes('application/json')) {
        throw apiError(
          'The AI API route did not return JSON. Check that the deployment proxies /api/* to the backend.',
          { status: response.status, code: 'API_BAD_RESPONSE' },
        )
      }

      const data = await response.json().catch(() => null)
      if (!data || typeof data !== 'object') {
        throw apiError('The AI server returned an invalid JSON response.', { status: response.status, code: 'API_BAD_RESPONSE' })
      }
      if (!response.ok) {
        throw apiError(data.error || `The AI server returned HTTP ${response.status}.`, {
          status: response.status,
          code: data.code || `HTTP_${response.status}`,
        })
      }
      return data
    } catch (caught) {
      lastError = caught instanceof TypeError
        ? apiError('Could not reach the AI backend. Check the backend deployment and network connection.', { status: 503, code: 'API_UNREACHABLE' })
        : caught?.name === 'AbortError' && !options.signal?.aborted
          ? apiError('The AI server took too long to respond.', { status: 504, code: 'API_TIMEOUT' })
          : caught

      const permanentProviderError = ['AI_NOT_CONFIGURED', 'AI_AUTH', 'AI_RATE_LIMIT', 'AI_BAD_IMAGE'].includes(lastError.code)
      const transient = !permanentProviderError && (lastError.code === 'API_UNREACHABLE' || lastError.code === 'API_TIMEOUT' || RETRYABLE_STATUSES.has(lastError.status))
      if (!transient || attempt === MAX_ATTEMPTS || options.signal?.aborted) throw lastError
    } finally {
      window.clearTimeout(timeoutId)
    }

    await new Promise((resolve) => window.setTimeout(resolve, 650 * attempt))
  }

  throw lastError || apiError('The AI request failed.', { code: 'API_ERROR' })
}

export function getAiErrorKind(error) {
  if (['AI_NOT_CONFIGURED', 'AI_AUTH', 'AI_RATE_LIMIT', 'AI_PROVIDER'].includes(error?.code)) return error.code
  if (error?.code === 'API_TIMEOUT') return 'API_TIMEOUT'
  if (['API_UNREACHABLE', 'API_BAD_RESPONSE', 'API_ERROR'].includes(error?.code)) return 'API_UNAVAILABLE'
  if (error?.status === 401 || error?.status === 403) return 'AI_AUTH'
  if (error?.status === 429) return 'AI_RATE_LIMIT'
  if (error?.status === 503) return 'AI_PROVIDER'
  return 'API_UNAVAILABLE'
}
