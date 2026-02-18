import client from './client'

export async function listDocuments(params = {}) {
  const { data } = await client.get('/documents', { params })
  return data
}

export async function createDocument(formData) {
  const { data } = await client.post('/documents', formData)
  return data
}


export async function updateDocument(id, payload) {
  const { data } = await client.patch(`/documents/${id}`, payload)
  return data
}

export async function deleteDocument(id) {
  await client.delete(`/documents/${id}`)
}
