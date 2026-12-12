const RETRYABLE_STATUSES = new Set([408, 502, 503, 504])
const MAX_ATTEMPTS = 2

function apiError(message, { status = 0, code = 'API_ERROR' } = {}) {
  return Object.assign(new Error(message), { status, code })
}

/** Polyfill for AbortSignal.any — not available in all environments */
function anySignal(signals) {
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(signals)
  const ctrl = new AbortController()
  for (const sig of signals) {
    if (sig.aborted) { ctrl.abort(sig.reason); break }
    sig.addEventListener('abort', () => ctrl.abort(sig.reason), { once: true })
  }
  return ctrl.signal
}

/**
 * Same-origin AI API client.
 * Vercel proxies /api/* to the Render backend service.
 * On production the Render free tier may be asleep — first request can take
 * up to 60 s to wake up. We allow 90 s per attempt and retry once on
 * transient errors.
 */
export async function requestAiJson(path, options = {}, { timeoutMs = 90_000 } = {}) {
  let lastError

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const timeoutController = new AbortController()
    const timeoutId = window.setTimeout(() => timeoutController.abort(), timeoutMs)

    // Build the signal: combine caller's signal with our timeout
    let signal
    try {
      signal = options.signal
        ? anySignal([options.signal, timeoutController.signal])
        : timeoutController.signal
    } catch {
      signal = timeoutController.signal
    }

    try {
      const response = await fetch(path, { ...options, signal, cache: 'no-store' })

      const contentType = response.headers.get('content-type') || ''
      if (!contentType.toLowerCase().includes('application/json')) {
        throw apiError(
          'The AI API route did not return JSON. ' +
          'Check that the deployment proxies /api/* to the backend.',
          { status: response.status, code: 'API_BAD_RESPONSE' },
        )
      }

      const data = await response.json().catch(() => null)
      if (!data || typeof data !== 'object') {
        throw apiError(
          'The AI server returned an invalid JSON response.',
          { status: response.status, code: 'API_BAD_RESPONSE' },
        )
      }
      if (!response.ok) {
        throw apiError(
          data.error || `The AI server returned HTTP ${response.status}.`,
          { status: response.status, code: data.code || `HTTP_${response.status}` },
        )
      }
      return data

    } catch (caught) {
      // Classify the error
      if (caught?.name === 'AbortError' && !options.signal?.aborted) {
        // Our own timeout fired
        lastError = apiError(
          'The AI server took too long to respond. ' +
          'The backend may be waking up — please try again in a few seconds.',
          { status: 504, code: 'API_TIMEOUT' },
        )
      } else if (caught instanceof TypeError) {
        // Network-level failure (no connection, DNS, etc.)
        lastError = apiError(
          'Could not reach the AI backend. ' +
          'Check the backend deployment and your network connection.',
          { status: 503, code: 'API_UNREACHABLE' },
        )
      } else {
        lastError = caught
      }

      const permanentProviderError = [
        'AI_NOT_CONFIGURED', 'AI_AUTH', 'AI_RATE_LIMIT', 'AI_BAD_IMAGE',
      ].includes(lastError.code)

      const transient = !permanentProviderError && (
        lastError.code === 'API_UNREACHABLE' ||
        lastError.code === 'API_TIMEOUT' ||
        RETRYABLE_STATUSES.has(lastError.status)
      )

      if (!transient || attempt === MAX_ATTEMPTS || options.signal?.aborted) {
        throw lastError
      }

      // Don't retry if the caller already aborted
      if (options.signal?.aborted) throw lastError

    } finally {
      window.clearTimeout(timeoutId)
    }

    // Brief back-off before the second attempt
    await new Promise((resolve) => window.setTimeout(resolve, 1500))
  }

  throw lastError || apiError('The AI request failed.', { code: 'API_ERROR' })
}

export function getAiErrorKind(error) {
  if (['AI_NOT_CONFIGURED', 'AI_AUTH', 'AI_RATE_LIMIT', 'AI_PROVIDER'].includes(error?.code)) {
    return error.code
  }
  if (error?.code === 'API_TIMEOUT')   return 'API_TIMEOUT'
  if (error?.code === 'API_UNREACHABLE' || error?.code === 'API_BAD_RESPONSE' || error?.code === 'API_ERROR') {
    return 'API_UNAVAILABLE'
  }
  if (error?.status === 401 || error?.status === 403) return 'AI_AUTH'
  if (error?.status === 429) return 'AI_RATE_LIMIT'
  if (error?.status === 503) return 'AI_PROVIDER'
  return 'API_UNAVAILABLE'
}
