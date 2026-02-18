import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import Alert from '@mui/material/Alert'
import Stack from '@mui/material/Stack'
import MenuItem from '@mui/material/MenuItem'
import { useAuth } from '../../context/AuthContext'

export default function Register() {
  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    documentType: 'DNI',
    documentNumber: '',
  })
  const [error, setError] = useState('')
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await register(form)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error al registrarse')
    }
  }

  return (
    <Box sx={{ maxWidth: 400, mx: 'auto', mt: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>Crear cuenta</Typography>
        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Email" name="email" type="email" value={form.email} onChange={handleChange} required fullWidth />
            <TextField label="Contraseña" name="password" type="password" value={form.password} onChange={handleChange} required fullWidth />
            <TextField label="Nombre" name="firstName" value={form.firstName} onChange={handleChange} required fullWidth />
            <TextField label="Apellido" name="lastName" value={form.lastName} onChange={handleChange} required fullWidth />
            <TextField select label="Tipo documento" name="documentType" value={form.documentType} onChange={handleChange} fullWidth>
              <MenuItem value="DNI">DNI</MenuItem>
              <MenuItem value="CE">CE</MenuItem>
              <MenuItem value="PASSPORT">Pasaporte</MenuItem>
            </TextField>
            <TextField label="Número documento" name="documentNumber" value={form.documentNumber} onChange={handleChange} required fullWidth />
            <Button type="submit" variant="contained" fullWidth>Registrarse</Button>
            <Typography>
              ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
            </Typography>
          </Stack>
        </form>
      </Paper>
    </Box>
  )
}
