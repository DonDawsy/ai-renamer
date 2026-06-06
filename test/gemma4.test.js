const assert = require('node:assert/strict')
const path = require('node:path')
const test = require('node:test')

const chooseModelModule = require('../src/chooseModel')
const { normalizeThinkingOption, sanitizeModelOutput } = require('../src/modelUtils')

test('chooseModel prefers gemma4:12b before llava', () => {
  const model = chooseModelModule.chooseModel({
    models: [
      { name: 'llava:13b' },
      { name: 'llama3:8b' },
      { name: 'gemma4:12b' }
    ]
  })

  assert.equal(model, 'gemma4:12b')
})

test('chooseModel falls back to other gemma4 variants before llava', () => {
  const model = chooseModelModule.chooseModel({
    models: [
      { name: 'llava:13b' },
      { name: 'gemma4:26b' }
    ]
  })

  assert.equal(model, 'gemma4:26b')
})

test('sanitizeModelOutput removes think tags', () => {
  const output = sanitizeModelOutput('<think>reasoning should be hidden</think>\nInvoice Summary')

  assert.equal(output, 'Invoice Summary')
})

test('sanitizeModelOutput removes Gemma 4 thought channel blocks', () => {
  const output = sanitizeModelOutput('<|channel>thought\nreasoning should be hidden\n<channel|>Receipt Total')

  assert.equal(output, 'Receipt Total')
})

test('normalizeThinkingOption supports booleans and effort levels', () => {
  assert.equal(normalizeThinkingOption(undefined), false)
  assert.equal(normalizeThinkingOption('true'), true)
  assert.equal(normalizeThinkingOption('false'), false)
  assert.equal(normalizeThinkingOption('high'), 'high')
})

test('getModelResponse sends thinking flag for Gemma 4 chat requests', async (t) => {
  const axiosPath = require.resolve('axios')
  const getModelResponsePath = path.resolve(__dirname, '../src/getModelResponse.js')
  const originalAxios = require.cache[axiosPath]
  const calls = []

  delete require.cache[getModelResponsePath]
  require.cache[axiosPath] = {
    id: axiosPath,
    filename: axiosPath,
    loaded: true,
    exports: async options => {
      calls.push(options)
      return { data: { message: { content: 'Final Answer' } } }
    }
  }

  t.after(() => {
    delete require.cache[getModelResponsePath]
    if (originalAxios) {
      require.cache[axiosPath] = originalAxios
    } else {
      delete require.cache[axiosPath]
    }
  })

  const getModelResponse = require(getModelResponsePath)
  const result = await getModelResponse({
    provider: 'ollama',
    model: 'gemma4:12b',
    prompt: 'Name this file',
    baseURL: 'http://127.0.0.1:11434',
    thinking: true
  })

  assert.equal(result, 'Final Answer')
  assert.equal(calls[0].url, 'http://127.0.0.1:11434/api/chat')
  assert.equal(calls[0].data.model, 'gemma4:12b')
  assert.equal(calls[0].data.think, true)
})

test('getNewName sanitizes thinking output before filename processing', async (t) => {
  const responsePath = path.resolve(__dirname, '../src/getModelResponse.js')
  const getNewNamePath = path.resolve(__dirname, '../src/getNewName.js')

  delete require.cache[responsePath]
  delete require.cache[getNewNamePath]

  require.cache[responsePath] = {
    id: responsePath,
    filename: responsePath,
    loaded: true,
    exports: async () => '<think>hidden reasoning with extra trailing words</think>\nInvoice Summary'
  }

  t.after(() => {
    delete require.cache[responsePath]
    delete require.cache[getNewNamePath]
  })

  const getNewName = require(getNewNamePath)
  const result = await getNewName({
    _case: 'kebabCase',
    chars: 30,
    language: 'English'
  })

  assert.equal(result, 'invoice-summary')
})
