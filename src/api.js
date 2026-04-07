/**
 * 백엔드: app.use('/todos', todoRouter)
 * .env 의 VITE_API_BASE (예: Heroku 전체 URL) 또는 기본 /todos (Vite 프록시)
 */
const BASE = (import.meta.env.VITE_API_BASE || '').trim() || '/todos'

async function parseResponse(res) {
  if (res.status === 204) return null
  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { message: text }
    }
  }
  if (!res.ok) {
    throw new Error(data?.message ?? `요청 실패 (${res.status})`)
  }
  return data
}

export function fetchTodos() {
  return fetch(BASE).then(parseResponse)
}

export function createTodo(body) {
  return fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(parseResponse)
}

export function updateTodo(id, body) {
  return fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(parseResponse)
}

export function removeTodo(id) {
  return fetch(`${BASE}/${id}`, { method: 'DELETE' }).then(parseResponse)
}
