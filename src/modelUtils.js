const isGemma4Model = model => /^gemma4(?::|$)/i.test(model || '')

const normalizeThinkingOption = value => {
  if (value === undefined || value === null) return false
  if (typeof value === 'boolean') return value

  const normalized = String(value).trim().toLowerCase()

  if (normalized === '') return true
  if (['true', 'yes', 'on', '1'].includes(normalized)) return true
  if (['false', 'no', 'off', '0'].includes(normalized)) return false
  if (['low', 'medium', 'high'].includes(normalized)) return normalized

  throw new Error('Thinking must be one of: true, false, low, medium, high')
}

const sanitizeModelOutput = output => {
  if (typeof output !== 'string') return ''

  return output
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<\|channel>thought[\s\S]*?<channel\|>/gi, '')
    .trim()
}

module.exports = {
  isGemma4Model,
  normalizeThinkingOption,
  sanitizeModelOutput
}
