/**
 * Utility helpers for localised plant text.
 * All plant data lives in Firebase Firestore — no local fallback arrays.
 */

/** Returns the localised string from a {ky, ru, en} object or plain string. */
export function localizedPlantText(value, language) {
  if (!value) return ''
  if (typeof value !== 'object') return value

  const candidates = [value[language], value.en, value.ky, value.ru, ...Object.values(value)]
  return candidates.find((text) => typeof text === 'string' && text.trim()) || ''
}

/**
 * Builds a flat, normalised search string from all localised fields of a plant.
 * Used by the Plants page to filter against a user query without hitting the network.
 */
export function buildSearchIndex(plant) {
  const fields = [
    plant.name,
    plant.scientificName,
    plant.category,
    plant.description,
    plant.water,
    plant.light,
    plant.soil,
    plant.leaves,
    plant.roots,
    plant.flowering,
    plant.care,
    plant.tags,
    plant.temperature,
    plant.humidity,
  ]

  const tokens = fields.flatMap((field) => {
    if (!field) return []
    if (typeof field === 'string') return [field]
    if (Array.isArray(field)) {
      return field.flatMap((item) =>
        typeof item === 'string' ? [item] : Object.values(item),
      )
    }
    return Object.values(field)
  })

  return tokens
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
}
