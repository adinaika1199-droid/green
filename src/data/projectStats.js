export const PROJECT_STATS = Object.freeze({
  plants: '12K+',
  users: '2.4K',
  trees: '26',
})

export function displayProjectStat(value, fallback, language = 'ru') {
  return value === null || value === undefined
    ? fallback
    : Number(value).toLocaleString(language)
}
