import assert from 'node:assert/strict'
import test from 'node:test'
import axios, { AxiosError, AxiosHeaders } from 'axios'
import api from '../src/api/axios.js'

function makeResponse(config, status, data) {
  return {
    config,
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: new AxiosHeaders(),
    request: {},
  }
}

function rejectStatus(config, status, message) {
  const response = makeResponse(config, status, { message })
  return Promise.reject(new AxiosError(message, AxiosError.ERR_BAD_REQUEST, config, null, response))
}

test('API client shares refresh for concurrent 401s, preserves 403s, and sends multipart bodies', async () => {
  const originalApiAdapter = api.defaults.adapter
  const originalAxiosAdapter = axios.defaults.adapter
  const attempts = new Map()
  let refreshCount = 0
  let uploadHeaders

  const adapter = async (config) => {
    const url = config.url || ''
    if (url.endsWith('/auth/refresh')) {
      refreshCount += 1
      await new Promise((resolve) => setTimeout(resolve, 10))
      return makeResponse(config, 200, { success: true })
    }

    if (url === '/auth/login') return rejectStatus(config, 401, 'Invalid credentials')
    if (url === '/forbidden') return rejectStatus(config, 403, 'Forbidden')

    if (url === '/upload') {
      uploadHeaders = config.headers
      assert.equal(config.withCredentials, true)
      assert.ok(config.data instanceof FormData)
      return makeResponse(config, 201, { success: true })
    }

    const attempt = attempts.get(url) || 0
    attempts.set(url, attempt + 1)
    assert.equal(config.withCredentials, true)
    assert.equal(config.headers.get('Authorization'), undefined)
    if (attempt === 0) return rejectStatus(config, 401, 'Expired')
    return makeResponse(config, 200, { success: true, url })
  }

  api.defaults.adapter = adapter
  axios.defaults.adapter = adapter
  try {
    const [first, second] = await Promise.all([
      api.get('/protected/one'),
      api.get('/protected/two'),
    ])
    assert.equal(first.success, true)
    assert.equal(second.success, true)
    assert.equal(refreshCount, 1)
    assert.equal(attempts.get('/protected/one'), 2)
    assert.equal(attempts.get('/protected/two'), 2)

    await assert.rejects(api.get('/forbidden'), (error) => error.status === 403)
    assert.equal(refreshCount, 1)
    await assert.rejects(api.post('/auth/login', {}), (error) => error.status === 401)
    assert.equal(refreshCount, 1)

    const body = new FormData()
    body.append('proof', new Blob(['image bytes'], { type: 'image/png' }), 'proof.png')
    const uploadResult = await api.post('/upload', body)
    assert.equal(uploadResult.success, true)
    assert.notEqual(uploadHeaders.get('Content-Type'), 'application/json')
  } finally {
    api.defaults.adapter = originalApiAdapter
    axios.defaults.adapter = originalAxiosAdapter
  }
})
