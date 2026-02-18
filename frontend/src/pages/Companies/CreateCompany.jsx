import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import Alert from '@mui/material/Alert'
import Stack from '@mui/material/Stack'
import { createCompany } from '../../api/companies'

export default function CreateCompany() {
  const [form, setForm] = useState({ ruc: '', legalName: '', tradeName: '', address: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const company = await createCompany(form)
      navigate(`/companies/${company.id}`)
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error al crear empresa')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 500, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>Crear empresa</Typography>
      <Paper sx={{ p: 3 }}>
        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="RUC (11 dígitos)" name="ruc" value={form.ruc} onChange={handleChange} required fullWidth inputProps={{ maxLength: 11 }} />
            <TextField label="Razón social" name="legalName" value={form.legalName} onChange={handleChange} required fullWidth />
            <TextField label="Nombre comercial" name="tradeName" value={form.tradeName} onChange={handleChange} fullWidth />
            <TextField label="Dirección" name="address" value={form.address} onChange={handleChange} fullWidth multiline />
            <Button type="submit" variant="contained" disabled={loading}>Crear</Button>
          </Stack>
        </form>
      </Paper>
    </Box>
  )
}
