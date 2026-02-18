import { Link, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import { useAuth } from '../context/AuthContext'

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component={Link} to="/" sx={{ flexGrow: 1, textDecoration: 'none', color: 'inherit' }}>
            APP SOMA
          </Typography>
          {user && (
            <>
              <Button color="inherit" component={Link} to="/profile">Perfil</Button>
              <Button color="inherit" component={Link} to="/companies">Empresas</Button>
              <Button color="inherit" component={Link} to="/documents">Documentos</Button>
              <Button color="inherit" onClick={handleLogout}>Salir</Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ p: 3 }}>{children}</Box>
    </Box>
  )
}
