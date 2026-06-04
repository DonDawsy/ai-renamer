const isGemma4Model = model => /^gemma4(?::|$)/i.test(model || '')

const sanitizeModelOutput = output => {
  if (typeof output !== 'string') return ''

  return output
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<\|channel>thought[\s\S]*?<channel\|>/gi, '')
    .trim()
}

module.exports = {
  isGemma4Model,
  sanitizeModelOutput
}
