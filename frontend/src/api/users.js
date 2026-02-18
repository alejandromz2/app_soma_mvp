import client from './client'

export async function getMe() {
  const { data } = await client.get('/users/me')
  return data
}

export async function updateMe(payload) {
  const { data } = await client.patch('/users/me', payload)
  return data
}
