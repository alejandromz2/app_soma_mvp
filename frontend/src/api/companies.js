import client from './client'

export async function getMyCompanies() {
  const { data } = await client.get('/companies')
  return data
}

export async function createCompany(body) {
  const { data } = await client.post('/companies', body)
  return data
}

export async function getCompany(id) {
  const { data } = await client.get(`/companies/${id}`)
  return data
}

export async function getCompanyByRuc(ruc) {
  const { data } = await client.get(`/companies/by-ruc/${ruc}`)
  return data
}

export async function verifyCompany(id) {
  const { data } = await client.post(`/companies/${id}/verify`)
  return data
}

export async function listMembers(companyId) {
  const { data } = await client.get(`/companies/${companyId}/members`)
  return data
}

export async function inviteMember(companyId, body) {
  const { data } = await client.post(`/companies/${companyId}/invitations`, body)
  return data
}

export async function approveMember(companyId, userId) {
  const { data } = await client.post(`/companies/${companyId}/members/${userId}/approve`)
  return data
}

export async function updateMemberRoles(companyId, userId, roleIds) {
  const { data } = await client.patch(`/companies/${companyId}/members/${userId}/roles`, { roleIds })
  return data
}

export async function removeMember(companyId, userId) {
  await client.delete(`/companies/${companyId}/members/${userId}`)
}

export async function leaveCompany(companyId, userId) {
  await client.post(`/companies/${companyId}/members/${userId}/leave`)
}

export async function bulkImportMembers(companyId, file, dryRun = false) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await client.post(
    `/companies/${companyId}/members/import${dryRun ? '?dryRun=true' : ''}`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  )
  return data
}
