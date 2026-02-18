import client from './client'

export async function register(data) {
  const { data: res } = await client.post('/auth/register', data)
  return res
}

export async function login(email, password) {
  const { data: res } = await client.post('/auth/login', { email, password })
  return res
}
