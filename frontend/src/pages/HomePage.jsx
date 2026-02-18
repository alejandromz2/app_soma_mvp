import { Link } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import { useAuth } from '../context/AuthContext'

export default function HomePage() {
  const { user } = useAuth()

  if (!user) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography variant="h4" gutterBottom>APP SOMA</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>Módulo de Gestión de Usuarios</Typography>
        <Stack direction="row" spacing={2} justifyContent="center">
          <Button variant="contained" component={Link} to="/login">Iniciar sesión</Button>
          <Button variant="outlined" component={Link} to="/register">Registrarse</Button>
        </Stack>
      </Box>
    )
  }

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>Bienvenido, {user.firstName}</Typography>
      <Paper sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Button variant="contained" component={Link} to="/profile">Mi perfil</Button>
          <Button variant="outlined" component={Link} to="/companies">Mis empresas</Button>
          <Button variant="outlined" component={Link} to="/documents">Documentos</Button>
        </Stack>
      </Paper>
    </Box>
  )
}
