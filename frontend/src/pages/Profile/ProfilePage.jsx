import { useState, useEffect } from 'react'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import Alert from '@mui/material/Alert'
import Stack from '@mui/material/Stack'
import MenuItem from '@mui/material/MenuItem'
import { useAuth } from '../../context/AuthContext'
import { getMe, updateMe } from '../../api/users'

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    getMe().then((u) => {
      setUser?.(u)
      setForm({
        firstName: u.firstName ?? '',
        lastName: u.lastName ?? '',
        phone: u.phone ?? '',
        documentType: u.documentType ?? 'DNI',
        documentNumber: u.documentNumber ?? '',
        address: u.address ?? '',
        preferences: u.preferences ? JSON.stringify(u.preferences, null, 2) : '{}',
      })
    }).catch(() => setForm({}))
  }, [setUser])

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form) return
    setSaving(true)
    setMessage(null)
    try {
      const payload = { ...form }
      if (payload.preferences) {
        try {
          payload.preferences = JSON.parse(payload.preferences)
        } catch {
          delete payload.preferences
        }
      }
      const updated = await updateMe(payload)
      setUser?.(updated)
      setMessage({ type: 'success', text: 'Perfil actualizado' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message ?? 'Error al guardar' })
    } finally {
      setSaving(false)
    }
  }

  if (form === null) return <Typography>Cargando...</Typography>

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>Mi perfil</Typography>
      <Paper sx={{ p: 3 }}>
        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            {message && <Alert severity={message.type}>{message.text}</Alert>}
            <TextField label="Nombre" name="firstName" value={form.firstName ?? ''} onChange={handleChange} fullWidth />
            <TextField label="Apellido" name="lastName" value={form.lastName ?? ''} onChange={handleChange} fullWidth />
            <TextField label="Email" value={user?.email} disabled fullWidth />
            <TextField label="Teléfono" name="phone" value={form.phone ?? ''} onChange={handleChange} fullWidth />
            <TextField select label="Tipo documento" name="documentType" value={form.documentType ?? 'DNI'} onChange={handleChange} fullWidth>
              <MenuItem value="DNI">DNI</MenuItem>
              <MenuItem value="CE">CE</MenuItem>
              <MenuItem value="PASSPORT">Pasaporte</MenuItem>
            </TextField>
            <TextField label="Número documento" name="documentNumber" value={form.documentNumber ?? ''} onChange={handleChange} fullWidth />
            <TextField label="Dirección" name="address" value={form.address ?? ''} onChange={handleChange} fullWidth multiline />
            <TextField label="Preferencias (JSON)" name="preferences" value={form.preferences ?? '{}'} onChange={handleChange} fullWidth multiline minRows={2} />
            <Button type="submit" variant="contained" disabled={saving}>Guardar</Button>
          </Stack>
        </form>
      </Paper>
    </Box>
  )
}
