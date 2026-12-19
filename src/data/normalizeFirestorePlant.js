export function normalizeFirestorePlant(data) {
  const localized = (value) => typeof value === 'object' && value !== null
    ? value
    : { ky: value || '', ru: value || '', en: value || '' }
  const name = localized(data.name)
  const category = localized(data.category || data.type || 'Indoor')
  const categoryText = [data.category, data.type]
    .flatMap((value) => typeof value === 'object' && value !== null ? Object.values(value) : [value || ''])
    .join(' ')
    .toLocaleLowerCase()
  const categoryKey = categoryText.includes('outdoor') || categoryText.includes('наруж') || categoryText.includes('ачык') || categoryText.includes('бакча') || categoryText.includes('садов') || categoryText.includes('garden tree') || categoryText.includes('бак дарагы') ? 'garden'
    : categoryText.includes('cactus') || categoryText.includes('кактус') || categoryText.includes('succulent') ? 'succulent'
      : categoryText.includes('flower') || categoryText.includes('цвет') || categoryText.includes('гүл') ? 'flower'
        : 'indoor'

  const image = data.image
    || data.imageUrl
    || data.photoUrl
    || data.photo
    || data.url
    || '/plants/aloe.jpg'

  return {
    ...data,
    name,
    category,
    categoryKey,
    scientificName: data.scientificName || '',
    light: localized(data.light),
    water: localized(data.water),
    description: localized(data.description),
    soil: localized(data.soil),
    leaves: localized(data.leaves),
    roots: localized(data.roots),
    flowering: localized(data.flowering),
    care: localized(data.care),
    image,
    temperature: data.temperature || '',
    humidity: data.humidity || '',
    _fromFirestore: true,
  }
}
