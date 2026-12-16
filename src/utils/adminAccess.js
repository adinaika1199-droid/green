export const ADMIN_EMAIL = 'admin@adina.com'
export const ADMIN_UID = '0gplnjjvGgZQDeBprJ7U81KGEjw1'

export function isLocalDevelopment() {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost')
}

export function isAdmin(user) {
  if (!user) return false
  if (isLocalDevelopment()) return true
  return user.uid === ADMIN_UID
    || String(user.email || '').toLocaleLowerCase() === ADMIN_EMAIL
}
