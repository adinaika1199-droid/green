/**
 * Utility helpers for localised plant text.
 * All plant data lives in Firebase Firestore — no local fallback arrays.
 */

const LEGACY_PLANT_TEXT = {
  'бакча': { ky: 'Бакча', ru: 'Сад', en: 'Garden' },
  'үй өсүмдүгү': { ky: 'Үй өсүмдүгү', ru: 'Комнатное растение', en: 'Houseplant' },
  'үй өсүмдүктөрү': { ky: 'Үй өсүмдүктөрү', ru: 'Комнатные растения', en: 'Houseplants' },
  'ачык аба': { ky: 'Ачык аба', ru: 'На открытом воздухе', en: 'Outdoor' },
  'бак дарагы': { ky: 'Бак дарагы', ru: 'Садовое дерево', en: 'Garden tree' },
}

const translateLegacyPlantText = (text, language) => {
  if (typeof text !== 'string') return ''
  return LEGACY_PLANT_TEXT[text.trim().toLocaleLowerCase()]?.[language] || text
}

/** Returns the localised string from a {ky, ru, en} object or plain string. */
export function localizedPlantText(value, language) {
  if (!value) return ''
  if (typeof value !== 'object') return translateLegacyPlantText(value, language)

  const candidates = [value[language], value.en, value.ky, value.ru, ...Object.values(value)]
  const text = candidates.find((candidate) => typeof candidate === 'string' && candidate.trim())
  return translateLegacyPlantText(text, language)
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
