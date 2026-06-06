const fs = require('fs')
const axios = require('axios')
const { isGemma4Model, normalizeThinkingOption } = require('./modelUtils')

const encodeImages = async images => {
  if (!images || images.length === 0) return []

  return Promise.all(images.map(async imagePath => {
    const imageData = await fs.promises.readFile(imagePath)
    return imageData.toString('base64')
  }))
}

const ollamaGenerateApis = async ({ model, prompt, images, baseURL, thinking }) => {
  try {
    const url = `${baseURL}/api/generate`

    const data = {
      model,
      prompt,
      stream: false,
      think: normalizeThinkingOption(thinking)
    }

    if (images && images.length > 0) {
      data.images = await encodeImages(images)
    }

    const apiResult = await axios({
      url,
      data,
      method: 'post',
      headers: { 'Content-Type': 'application/json' }
    })

    return apiResult.data.response
  } catch (err) {
    throw new Error(err?.response?.data?.error?.message || err?.response?.data?.error || err.message)
  }
}

const ollamaChatApis = async ({ model, prompt, images, baseURL, thinking }) => {
  try {
    const url = `${baseURL}/api/chat`
    const message = {
      role: 'user',
      content: prompt
    }

    const encodedImages = await encodeImages(images)
    if (encodedImages.length > 0) {
      message.images = encodedImages
    }

    const data = {
      model,
      messages: [message],
      stream: false,
      think: normalizeThinkingOption(thinking)
    }

    const apiResult = await axios({
      url,
      data,
      method: 'post',
      headers: { 'Content-Type': 'application/json' }
    })

    return apiResult.data.message?.content || ''
  } catch (err) {
    throw new Error(err?.response?.data?.error?.message || err?.response?.data?.error || err.message)
  }
}

const ollamaApis = async options => {
  if (isGemma4Model(options.model)) {
    return ollamaChatApis(options)
  }

  return ollamaGenerateApis(options)
}

const openaiApis = async ({ model, prompt, images, apiKey, baseURL }) => {
  try {
    const url = `${baseURL}/v1/chat/completions`

    const data = {
      model,
      stream: false
    }

    const messages = [{
      role: 'user',
      content: [
        { type: 'text', text: prompt }
      ]
    }]

    if (images && images.length > 0) {
      for (const imagePath of images) {
        const imageData = await fs.promises.readFile(imagePath)
        messages[0].content.push({
          type: 'image_url',
          image_url: { url: `data:image/jpeg;base64,${imageData.toString('base64')}` }
        })
      }
    }

    data.messages = messages

    const apiResult = await axios({
      url,
      data,
      method: 'post',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey && { Authorization: `Bearer ${apiKey}` })
      }
    })

    return apiResult.data.choices[0].message.content
  } catch (err) {
    throw new Error(err?.response?.data?.error?.message || err?.response?.data?.error || err.message)
  }
}

module.exports = async options => {
  try {
    const { provider } = options

    if (provider === 'ollama') {
      return ollamaApis(options)
    } else if (provider === 'openai' || provider === 'lm-studio') {
      return openaiApis(options)
    } else {
      throw new Error('🔴 No supported provider found')
    }
  } catch (err) {
    throw new Error(err.message)
  }
}
